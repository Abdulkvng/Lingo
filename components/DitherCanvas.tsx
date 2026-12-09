import React, { useEffect, useRef } from 'react';
import { useReducedMotion } from '../hooks/motion';

// 4x4 Bayer matrix, normalised to thresholds in (0, 1).
const BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map(v => (v + 0.5) / 16);

const hex = (c: string) => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16));

/** Returns ink coverage 0..1 for a cell. u, v are 0..1 across the canvas, t is seconds. */
export type Field = (u: number, v: number, t: number) => number;

interface DitherCanvasProps {
  field: Field;
  colors: [string, string]; // [background, ink] as #rrggbb
  cell?: number; // css px per dither cell
  fps?: number;
  className?: string;
}

/**
 * Renders a field as two-colour ordered dither at low resolution, scaled up with crisp pixels.
 * Animates at a capped frame rate; draws a single still frame when the user prefers reduced motion.
 */
const DitherCanvas: React.FC<DitherCanvasProps> = ({ field, colors, cell = 4, fps = 24, className = '' }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fieldRef = useRef(field);
  fieldRef.current = field;
  const reduced = useReducedMotion();

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    const [bg, fg] = colors.map(hex);
    let image: ImageData | null = null;

    const resize = () => {
      const w = Math.max(1, Math.round(canvas.clientWidth / cell));
      const h = Math.max(1, Math.round(canvas.clientHeight / cell));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        image = null;
      }
    };

    const draw = (t: number) => {
      resize();
      const { width: w, height: h } = canvas;
      if (!image) image = ctx.createImageData(w, h);
      const px = image.data;
      const f = fieldRef.current;
      for (let y = 0; y < h; y++) {
        const v = y / h;
        for (let x = 0; x < w; x++) {
          const on = f(x / w, v, t) > BAYER[(y & 3) * 4 + (x & 3)];
          const c = on ? fg : bg;
          const i = (y * w + x) * 4;
          px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = 255;
        }
      }
      ctx.putImageData(image, 0, 0);
    };

    if (reduced) {
      draw(2);
      const ro = new ResizeObserver(() => draw(2));
      ro.observe(canvas);
      return () => ro.disconnect();
    }

    let frame = 0;
    let last = 0;
    const start = performance.now();
    const loop = (now: number) => {
      frame = requestAnimationFrame(loop);
      if (now - last < 1000 / fps) return;
      last = now;
      draw((now - start) / 1000);
    };
    frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [colors[0], colors[1], cell, fps, reduced]);

  return <canvas ref={canvasRef} aria-hidden="true" className={`pixelated block ${className}`} />;
};

export default DitherCanvas;

// Rolling dunes of sound: stacked sine ridges that drift sideways, densest toward the bottom.
export const dunes: Field = (u, v, t) => {
  const ridge = Math.sin(u * 7 + t * 0.35 + Math.sin(u * 3 - t * 0.2) * 1.4) * 0.08;
  const band = Math.sin((v + ridge) * 26 - t * 0.6) * 0.5 + 0.5;
  const depth = Math.min(1, Math.max(0, (v - 0.25) * 1.5));
  return depth * (0.35 + band * 0.65);
};

// Concentric ripples spreading from a point, like a voice in still water.
export const ripples = (cx: number, cy: number, aspect = 1): Field => (u, v, t) => {
  const d = Math.hypot((u - cx) * aspect, v - cy);
  const wave = Math.sin(d * 34 - t * 2.2) * 0.5 + 0.5;
  return Math.max(0, 1 - d * 1.35) * wave;
};
