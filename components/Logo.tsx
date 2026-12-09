import React from 'react';

// Pixel speech bubble with three voice bars knocked out (even-odd fill keeps the bars hollow).
const RECTS = [
  [1, 0, 7, 1], [0, 1, 9, 5], [1, 6, 7, 1], [1, 7, 2, 1], [1, 8, 1, 1], // bubble + tail
  [2, 3, 1, 2], [4, 2, 1, 4], [6, 3, 1, 2], // bars
];
const PATH = RECTS.map(([x, y, w, h]) => `M${x} ${y}h${w}v${h}h${-w}z`).join('');

export const LogoMark: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg viewBox="0 0 9 9" className={className} shapeRendering="crispEdges" aria-hidden="true">
    <path d={PATH} fill="currentColor" fillRule="evenodd" />
  </svg>
);

const Logo: React.FC<{ className?: string }> = ({ className = '' }) => (
  <div className={`flex items-center gap-2.5 ${className}`}>
    <LogoMark className="w-6 h-6 text-signal" />
    <span className="font-display text-[22px] font-extrabold tracking-[-0.03em] leading-none">lingo</span>
  </div>
);

export default Logo;
