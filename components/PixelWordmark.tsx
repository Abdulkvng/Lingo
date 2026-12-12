import React, { useEffect, useRef } from 'react';

// Sidebar wordmark: "lingo" drawn from loose pixels that fall into the letters when the app opens.
// Pixels near the pointer scatter away and drift back. Paper letters on the ink sidebar, with
// vermilion for pixels still in flight and a few that blink once settled.
const WORD = 'lingo';
const FONT = '800 100px "Bricolage Grotesque"';
// 100 columns across the 200px sidebar keeps every pixel exactly 2x2.
const COLS = 100;
const TRACKING = -0.045;
const PAPER = [242, 238, 230];
const SOFT = [168, 163, 152];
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

// Lay the word out in a scratch canvas and keep every pixel the letters cover. The word is drawn
// large first and its real ink box is found from the pixels, so the grid fits the letters exactly:
// measureText's boxes ignore letterSpacing, which pushed the "o" past the edge and off-center.
function letterPixels() {
  const big = document.createElement('canvas');
  big.width = 800;
  big.height = 200;
  const draw = big.getContext('2d', { willReadFrequently: true })!;
  draw.font = FONT;
  draw.letterSpacing = `${TRACKING * 100}px`;
  draw.fillText(WORD, 50, 130);
  const ink = draw.getImageData(0, 0, big.width, big.height).data;
  let left = big.width, right = 0, top = big.height, bottom = 0;
  for (let y = 0; y < big.height; y++) {
    for (let x = 0; x < big.width; x++) {
      if (ink[(y * big.width + x) * 4 + 3] === 0) continue;
      left = Math.min(left, x);
      right = Math.max(right, x);
      top = Math.min(top, y);
      bottom = Math.max(bottom, y);
    }
  }

  // Scale the ink box into the grid with one column of margin on each side.
  const width = right - left + 1;
  const height = bottom - top + 1;
  const scale = (COLS - 2) / width;
  const rows = Math.ceil(height * scale) + 2;
  const scratch = document.createElement('canvas');
  scratch.width = COLS;
  scratch.height = rows;
  const context = scratch.getContext('2d', { willReadFrequently: true })!;
  context.drawImage(big, left, top, width, height, 1, 1, COLS - 2, height * scale);
  const data = context.getImageData(0, 0, COLS, rows).data;
  const points: [number, number][] = [];
  for (let y = 0; y < rows; y++) for (let x = 0; x < COLS; x++) if (data[(y * COLS + x) * 4 + 3] > 128) points.push([x, y]);
  return { points, rows };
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
      const ASSEMBLE_MS = 1800;
      const start = performance.now();
      let progress = still ? 1 : 0;
      let pointer: { x: number; y: number } | null = null;
      let visible = false;
      let frame = 0;

      const draw = (now: number) => {
        if (!still) {
          progress = Math.min((now - start) / ASSEMBLE_MS, 1);
        }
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
              if (distance < 60) {
                const push = ((60 - distance) / 60) * 1.6 / Math.sqrt(distance + 0.01);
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
            : py % 3 === 2 ? SOFT : PAPER;
          const at = (py * COLS + px) * 4;
          pixels[at] = color[0];
          pixels[at + 1] = color[1];
          pixels[at + 2] = color[2];
          pixels[at + 3] = 255;
        }
        context.putImageData(image, 0, 0);
        if (visible && !still) frame = requestAnimationFrame(draw);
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
      canvas.addEventListener('pointermove', onMove);
      canvas.addEventListener('pointerleave', onLeave);
      draw(start);

      stop = () => {
        observer.disconnect();
        cancelAnimationFrame(frame);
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
      className={`pixelated block w-full h-auto ${className}`}
    />
  );
};

export default PixelWordmark;
