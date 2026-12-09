import React from 'react';
import { AIFeedback } from '../types';
import Header, { Page, Card, Eyebrow, BUTTON, Arrow, delay } from './Header';
import ScoreCard from './ScoreCard';
import ChallengeWordsCard from './ChallengeWordsCard';
import RadarChart from './RadarChart';
import { useCountUp } from '../hooks/motion';

interface FeedbackScreenProps {
  feedback: AIFeedback;
  transcription: string;
  onContinue: () => void;
  onRetry: () => void;
  prompt?: string;
  eyebrow?: string;
  continueLabel?: string;
  retryLabel?: string;
}

const verdict = (score: number) =>
  score >= 85 ? 'Excellent' : score >= 70 ? 'Strong' : score >= 55 ? 'Getting there' : 'Keep practicing';

const SKILL_ROWS = [
  ['Grammar', 'grammar'],
  ['Pronunciation', 'pronunciation'],
  ['Fluency', 'fluency'],
  ['Vocabulary', 'vocabulary'],
  ['Clarity', 'clarity'],
] as const;

const FeedbackScreen: React.FC<FeedbackScreenProps> = ({
  feedback,
  transcription,
  onContinue,
  onRetry,
  prompt,
  eyebrow = 'Your feedback',
  continueLabel = 'Continue',
  retryLabel = 'Try again',
}) => {
  const overall = Math.round(feedback.overallScore);
  const shown = useCountUp(overall, 1400, 150);

  return (
    <Page>
      <Header
        eyebrow={eyebrow}
        title={prompt ?? 'How you did'}
        onBack={onRetry}
        backLabel={retryLabel}
        actions={
          <button onClick={onContinue} className={`${BUTTON.primary} hidden lg:inline-flex`}>{continueLabel} <Arrow /></button>
        }
      />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,380px)_minmax(0,1fr)] lg:gap-6 items-start">
        {/* Score + radar */}
        <section className="rise rounded-2xl bg-ink text-paper p-6 sm:p-7 lg:sticky lg:top-6" style={delay(2)}>
          <Eyebrow className="text-paper/55">Overall</Eyebrow>
          <div className="mt-2 flex items-end gap-3">
            <span className="font-display text-[96px] leading-[0.85] font-extrabold tracking-[-0.05em] tabular-nums">{shown}</span>
            <span className="pb-2 font-mono text-sm text-paper/55">/ 100</span>
          </div>
          <p className="mt-3 inline-flex items-center gap-2 font-mono text-xs uppercase tracking-wider text-signal">
            <span className="w-1.5 h-1.5 rounded-full bg-signal" />{verdict(overall)}
          </p>
          <div className="mt-4 h-64 sm:h-72 -mx-2">
            <RadarChart feedback={feedback} />
          </div>
        </section>

        <div className="flex flex-col gap-5 lg:gap-6 min-w-0">
          <Card className="rise p-5 sm:p-6" style={delay(3)}>
            <Eyebrow>What you said</Eyebrow>
            <blockquote className="mt-3 font-display text-xl sm:text-2xl leading-snug tracking-[-0.015em]">
              “{transcription}”
            </blockquote>
          </Card>

          <Card className="rise p-5 sm:p-6" style={delay(4)}>
            <Eyebrow className="mb-5">Breakdown</Eyebrow>
            <div className="divide-y divide-paper-line">
              {SKILL_ROWS.map(([title, key], i) => (
                <ScoreCard key={key} title={title} score={feedback[key].score} feedback={feedback[key].feedback} index={i} />
              ))}
            </div>
          </Card>

          <ChallengeWordsCard words={feedback.challengeWordsUsed} />
        </div>
      </div>

      {/* Phone/tablet: pinned action */}
      <div className="lg:hidden sticky bottom-0 -mx-5 sm:-mx-8 -mb-7 px-5 sm:px-8 pb-4 pt-8 bg-gradient-to-t from-paper via-paper/95 to-transparent pointer-events-none">
        <button onClick={onContinue} className={`${BUTTON.primary} w-full pointer-events-auto`}>{continueLabel} <Arrow /></button>
      </div>
    </Page>
  );
};

export default FeedbackScreen;
