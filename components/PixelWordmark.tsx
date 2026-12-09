import React, { useEffect, useRef } from 'react';

// Closing wordmark: "lingo" drawn from loose pixels that fall into the letters as the reader reaches
// the bottom of the page. Pixels near the pointer scatter away and drift back. Ink letters, with
// vermilion for pixels still in flight and a few that blink once settled.
const WORD = 'lingo';
const FONT = '800 100px "Bricolage Grotesque"';
const COLS = 240;
const TRACKING = -0.045;
const INK = [22, 21, 15];
const SOFT = [42, 40, 34];
const SIGNAL = [255, 77, 31];
const SIGNAL_DARK = [217, 58, 16];

function random(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Lay the word out in a scratch canvas and keep every pixel the letters cover. Rows come from the
// measured ink box so the descender of the "g" isn't clipped.
function letterPixels() {
  const scratch = document.createElement('canvas');
  const context = scratch.getContext('2d')!;
  const setFont = (px: number) => {
    context.font = FONT.replace('100px', `${px}px`);
    context.letterSpacing = `${TRACKING * px}px`;
  };
  setFont(100);
  const box = context.measureText(WORD);
  // The trailing letter spacing is negative, so add it back to fit the last letter exactly.
  const scale = COLS / (box.width - TRACKING * 100);
  const ascent = box.actualBoundingBoxAscent * scale;
  const rows = Math.ceil(ascent + box.actualBoundingBoxDescent * scale) + 2;
  scratch.width = COLS;
  scratch.height = rows;
  setFont(100 * scale);
  context.fillText(WORD, 0, 1 + ascent);
  const data = context.getImageData(0, 0, COLS, rows).data;
  const points: [number, number][] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) if (data[(y * COLS + x) * 4 + 3] > 128) points.push([x, y]);
  return { points, rows };
}

function scrollParent(element: HTMLElement) {
  for (let node = element.parentElement; node; node = node.parentElement) {
    if (/auto|scroll/.test(getComputedStyle(node).overflowY)) return node;
  }
  return null;
}

const PixelWordmark: React.FC<{ className?: string }> = ({ className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    let stop = () => {};
    let cancelled = false;

    // The font has to be loaded first, or the letters are laid out in the fallback face.
    document.fonts.load(FONT).catch(() => {}).then(() => {
      if (cancelled) return;
      const context = canvas.getContext('2d')!;
      const { points, rows } = letterPixels();
      canvas.width = COLS;
      canvas.height = rows;
      const image = context.createImageData(COLS, rows);
      const pixels = image.data;
      const rand = random(7);
      const count = points.length;
      const tx = new Float32Array(count), ty = new Float32Array(count);
      const sx = new Float32Array(count), sy = new Float32Array(count);
      const x = new Float32Array(count), y = new Float32Array(count);
      const vx = new Float32Array(count), vy = new Float32Array(count);
      const delay = new Float32Array(count);
      const tint = new Uint8Array(count);
      points.forEach(([px, py], i) => {
        tx[i] = px;
        ty[i] = py;
        sx[i] = x[i] = px + (rand() - 0.5) * 50;
        sy[i] = y[i] = -rows * (0.3 + rand() * 1.4);
        // Letters fill left to right, like a word being spoken, with scatter so it isn't a wipe.
        delay[i] = (px / COLS) * 0.45 + rand() * 0.2;
        tint[i] = rand() < 0.03 ? 1 : rand() < 0.012 ? 2 : 0;
      });

      const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const scroller = scrollParent(canvas);
      let progress = still ? 1 : 0;
      let pointer: { x: number; y: number } | null = null;
      let visible = false;
      let frame = 0;

      const draw = (now: number) => {
        pixels.fill(0);
        const blink = Math.floor(now / 420);
        for (let i = 0; i < count; i++) {
          const t = Math.min(Math.max((progress - delay[i]) / 0.35, 0), 1);
          const ease = 1 - (1 - t) ** 3;
          const goalX = sx[i] + (tx[i] - sx[i]) * ease;
          const goalY = sy[i] + (ty[i] - sy[i]) * ease;
          if (still) {
            x[i] = goalX;
            y[i] = goalY;
          } else {
            vx[i] += (goalX - x[i]) * 0.08;
            vy[i] += (goalY - y[i]) * 0.08;
            if (pointer) {
              const dx = x[i] - pointer.x;
              const dy = y[i] - pointer.y;
              const distance = dx * dx + dy * dy;
              if (distance < 200) {
                const push = ((200 - distance) / 200) * 2.4 / Math.sqrt(distance + 0.01);
                vx[i] += dx * push;
                vy[i] += dy * push;
              }
            }
            vx[i] *= 0.72;
            vy[i] *= 0.72;
            x[i] += vx[i];
            y[i] += vy[i];
          }
          const px = Math.round(x[i]);
          const py = Math.round(y[i]);
          if (px < 0 || px >= COLS || py < 0 || py >= rows) continue;
          const settled = Math.abs(px - tx[i]) < 1 && Math.abs(py - ty[i]) < 1;
          const color = !settled ? SIGNAL
            : tint[i] === 1 && (blink + i) % 7 === 0 ? SIGNAL
            : tint[i] === 2 ? SIGNAL_DARK
            : py % 3 === 2 ? SOFT : INK;
          const at = (py * COLS + px) * 4;
          pixels[at] = color[0];
          pixels[at + 1] = color[1];
          pixels[at + 2] = color[2];
          pixels[at + 3] = 255;
        }
        context.putImageData(image, 0, 0);
        if (visible && !still) frame = requestAnimationFrame(draw);
      };

      // Fully assembled once the reader reaches the bottom of whatever scrolls, 40px under the word.
      // With reduced motion the word is drawn finished once and never moves.
      const onScroll = () => {
        if (still) return;
        const box = canvas.getBoundingClientRect();
        const bottom = Math.min(innerHeight, scroller ? scroller.getBoundingClientRect().bottom : innerHeight);
        progress = Math.min(Math.max((bottom - box.top) / (box.height + 40), 0), 1);
      };
      const observer = new IntersectionObserver(([entry]) => {
        const was = visible;
        visible = entry.isIntersecting;
        if (visible && !was && !still) frame = requestAnimationFrame(draw);
        if (!visible) cancelAnimationFrame(frame);
      });
      observer.observe(canvas);
      const onMove = (event: PointerEvent) => {
        const box = canvas.getBoundingClientRect();
        pointer = { x: ((event.clientX - box.left) / box.width) * COLS, y: ((event.clientY - box.top) / box.height) * rows };
      };
      const onLeave = () => { pointer = null; };
      // Capture catches scrolls of inner containers too; scroll events don't bubble.
      addEventListener('scroll', onScroll, { capture: true, passive: true });
      addEventListener('resize', onScroll);
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerleave', onLeave);
      onScroll();
      draw(0);

      stop = () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
        removeEventListener('scroll', onScroll, { capture: true });
        removeEventListener('resize', onScroll);
        canvas.removeEventListener('pointermove', onMove);
        canvas.removeEventListener('pointerleave', onLeave);
      };
    });

    return () => {
      cancelled = true;
      stop();
    };
  }, []);

  return (
    <canvas
      ref={canvasRef}
      role="img"
      aria-label="lingo"
      className={`pixelated block w-full h-auto touch-pan-y ${className}`}
    />
  );
};

export default PixelWordmark;
