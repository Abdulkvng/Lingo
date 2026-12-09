import React, { useEffect, useMemo, useState } from 'react';
import DitherCanvas, { ripples } from './DitherCanvas';
import { LogoMark } from './Logo';
import { useReducedMotion } from '../hooks/motion';

const STEPS = ['Transcribing your answer', 'Checking grammar', 'Listening for pronunciation', 'Scoring fluency and clarity'];
const GLYPHS = '░▒▓█<>/\\|=+*#';
const COLORS: [string, string] = ['#16150F', '#2A2822'];

// Text that resolves left to right out of random glyphs, ASCII-terminal style.
const Scramble: React.FC<{ text: string }> = ({ text }) => {
  const reduced = useReducedMotion();
  const [shown, setShown] = useState(reduced ? text : '');
  useEffect(() => {
    if (reduced) {
      setShown(text);
      return;
    }
    let frame = 0;
    const id = setInterval(() => {
      frame++;
      const solid = Math.floor(frame / 2);
      setShown(text.split('').map((c, i) => (i < solid || c === ' ' ? c : GLYPHS[(i * 7 + frame) % GLYPHS.length])).join(''));
      if (solid >= text.length) clearInterval(id);
    }, 30);
    return () => clearInterval(id);
  }, [text, reduced]);
  return <>{shown}</>;
};

const LoadingScreen: React.FC<{ variant?: 'boot' | 'analyzing' }> = ({ variant = 'analyzing' }) => {
  const [step, setStep] = useState(0);
  const field = useMemo(() => ripples(0.5, 0.5, 1.6), []);

  useEffect(() => {
    if (variant !== 'analyzing') return;
    const id = setInterval(() => setStep(s => (s + 1) % STEPS.length), 2200);
    return () => clearInterval(id);
  }, [variant]);

  if (variant === 'boot') {
    return (
      <div className="h-dvh grid place-items-center bg-paper">
        <LogoMark className="w-8 h-8 text-signal animate-pulse" />
      </div>
    );
  }

  return (
    <div className="screen-enter relative h-dvh grid place-items-center bg-ink text-paper overflow-hidden" role="status" aria-live="polite">
      <DitherCanvas field={field} colors={COLORS} cell={4} fps={24} className="absolute inset-0 w-full h-full" />
      <div className="relative text-center px-6">
        <LogoMark className="w-10 h-10 mx-auto text-signal" />
        <p className="mt-6 font-display text-3xl sm:text-4xl font-bold tracking-[-0.03em]">Lingo is listening back</p>
        <p className="mt-4 font-mono text-sm text-paper/60 h-5">
          <Scramble key={step} text={STEPS[step]} /><span className="caret">_</span>
        </p>
      </div>
    </div>
  );
};

export default LoadingScreen;
