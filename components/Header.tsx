import React from 'react';

export const delay = (i: number) => ({ '--i': i } as React.CSSProperties);

interface HeaderProps {
  eyebrow?: string;
  title: React.ReactNode;
  onBack?: () => void;
  backLabel?: string;
  actions?: React.ReactNode;
}

/** Page heading used inside the app shell: mono eyebrow, big display title, optional back link and actions. */
const Header: React.FC<HeaderProps> = ({ eyebrow, title, onBack, backLabel = 'Back', actions }) => (
  <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-8 lg:mb-10">
    <div className="min-w-0">
      {onBack && (
        <button onClick={onBack} className="btn group mb-4 inline-flex items-center gap-1.5 font-mono text-xs uppercase tracking-wider text-muted hover:text-ink">
          <svg viewBox="0 0 24 24" className="w-4 h-4 transition-transform group-hover:-translate-x-0.5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m15 18-6-6 6-6" /></svg>
          {backLabel}
        </button>
      )}
      {eyebrow && <p className="rise font-mono text-xs uppercase tracking-[0.14em] text-muted">{eyebrow}</p>}
      <h1 className="rise font-display text-[34px] lg:text-[44px] leading-[1.02] font-extrabold tracking-[-0.035em] mt-2" style={delay(1)}>
        {title}
      </h1>
    </div>
    {actions && <div className="rise flex gap-3 flex-shrink-0" style={delay(2)}>{actions}</div>}
  </div>
);

export default Header;

export const Page: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <div className={`max-w-6xl mx-auto px-5 py-7 sm:px-8 lg:px-12 lg:py-12 ${className}`}>{children}</div>
);

export const Eyebrow: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className = '' }) => (
  <p className={`font-mono text-[11px] uppercase tracking-[0.14em] text-muted ${className}`}>{children}</p>
);

export const Card: React.FC<{ children: React.ReactNode; className?: string; style?: React.CSSProperties }> = ({ children, className = '', style }) => (
  <div className={`bg-paper-raised border border-paper-line rounded-2xl ${className}`} style={style}>{children}</div>
);

export const BUTTON = {
  primary: 'btn inline-flex items-center justify-center gap-2 rounded-xl bg-ink text-paper font-semibold px-5 py-3.5 hover:bg-black disabled:opacity-40 disabled:cursor-not-allowed',
  signal: 'btn inline-flex items-center justify-center gap-2 rounded-xl bg-signal text-ink font-semibold px-5 py-3.5 hover:bg-[#FF6236] shadow-[0_8px_24px_-10px_rgba(255,77,31,.8)] disabled:opacity-40 disabled:cursor-not-allowed',
  ghost: 'btn inline-flex items-center justify-center gap-2 rounded-xl border border-paper-line text-ink font-semibold px-5 py-3.5 hover:border-ink',
};

export const Arrow: React.FC = () => (
  <svg viewBox="0 0 24 24" className="arrow w-4 h-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M5 12h14 M13 6l6 6-6 6" /></svg>
);
