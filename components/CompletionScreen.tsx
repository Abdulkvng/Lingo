import React from 'react';
import { AIFeedback } from '../types';
import { Page, Eyebrow, BUTTON, Arrow, delay } from './Header';
import DitherCanvas, { dunes } from './DitherCanvas';
import { useCountUp } from '../hooks/motion';

interface CompletionScreenProps {
  feedback: AIFeedback;
  onContinue: () => void;
}

const COLORS: [string, string] = ['#16150F', '#FF4D1F'];

const CompletionScreen: React.FC<CompletionScreenProps> = ({ feedback, onContinue }) => {
  const baseScore = Math.round(feedback.overallScore);
  const bonusXp = feedback.challengeWordsUsed.filter(w => w.used).length * 5; // 5 XP per word
  const totalXp = baseScore + bonusXp;
  const shown = useCountUp(totalXp, 1500, 300);

  return (
    <Page className="max-w-3xl">
      <section className="rise relative overflow-hidden rounded-2xl bg-ink text-paper">
        <DitherCanvas field={dunes} colors={COLORS} cell={4} fps={20} className="absolute inset-x-0 bottom-0 w-full h-[55%]" />
        <div className="relative p-7 sm:p-10 pb-44 sm:pb-56">
          <Eyebrow className="text-paper/55">Session complete</Eyebrow>
          <p className="mt-4 font-display text-[40px] sm:text-[56px] leading-[0.95] font-extrabold tracking-[-0.04em]">Nice work.<br />That's one more.</p>
          <div className="mt-8 flex items-end gap-3">
            <span className="font-display text-7xl sm:text-8xl font-extrabold tracking-[-0.05em] tabular-nums text-signal">+{shown}</span>
            <span className="pb-3 font-mono text-sm text-paper/55">xp</span>
          </div>
        </div>
      </section>

      <dl className="rise mt-5 grid grid-cols-2 gap-px overflow-hidden rounded-2xl border border-paper-line bg-paper-line" style={delay(2)}>
        <div className="bg-paper-raised p-5">
          <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Base xp</dt>
          <dd className="mt-1 font-display text-3xl font-bold">{baseScore}</dd>
        </div>
        <div className="bg-paper-raised p-5">
          <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">Challenge bonus</dt>
          <dd className="mt-1 font-display text-3xl font-bold">+{bonusXp}</dd>
        </div>
      </dl>

      <button onClick={onContinue} className={`${BUTTON.primary} rise mt-5 w-full sm:w-auto`} style={delay(3)}>
        Done <Arrow />
      </button>
    </Page>
  );
};

export default CompletionScreen;
