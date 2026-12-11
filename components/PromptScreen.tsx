import React, { useMemo } from 'react';
import Header, { Page, Card, Eyebrow, BUTTON, Arrow, delay } from './Header';
import LanguageSelector, { findLanguage } from './LanguageSelector';
import DitherCanvas, { ripples } from './DitherCanvas';
import { Screen, ProficiencyLevel, Recording } from '../types';
import { formatDay } from '../utils/stats';

interface PromptScreenProps {
  prompt: string;
  followUps: string[];
  onStartRecording: () => void;
  onNavigate: (screen: Screen) => void;
  error: string | null;
  targetLanguage: string;
  onLanguageChange: (lang: string) => void;
  challengeWords: string[];
  isLoadingWords: boolean;
  proficiencyLevel: ProficiencyLevel;
  userName: string;
  lastRecording?: Recording;
}

const TOPIC_COLORS: [string, string] = ['#16150F', '#3A372F'];

const PromptScreen: React.FC<PromptScreenProps> = ({
  prompt,
  followUps,
  onStartRecording,
  onNavigate,
  error,
  targetLanguage,
  onLanguageChange,
  challengeWords,
  isLoadingWords,
  proficiencyLevel,
  userName,
  lastRecording,
}) => {
  const today = new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'short', day: 'numeric' });
  const topicField = useMemo(() => ripples(0.92, 1.05, 2.2), []);

  return (
    <Page>
      <Header eyebrow={today} title={<>{findLanguage(targetLanguage).hello}, {userName}.</>} />

      <div className="grid gap-5 lg:grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] lg:gap-6">
        {/* Today's topic */}
        <section className="rise relative overflow-hidden rounded-2xl bg-ink text-paper min-h-[340px] lg:min-h-[440px] flex flex-col" style={delay(2)}>
          <DitherCanvas field={topicField} colors={TOPIC_COLORS} cell={4} fps={20} className="absolute inset-0 w-full h-full" />
          <div className="relative flex-1 flex flex-col p-6 sm:p-8 lg:p-10">
            <div className="flex items-center justify-between">
              <Eyebrow className="text-paper/55">Today's topic</Eyebrow>
              <span className="font-mono text-[11px] uppercase tracking-wider text-paper/55">{proficiencyLevel}</span>
            </div>
            <p className="mt-5 font-display text-[28px] sm:text-[36px] lg:text-[44px] leading-[1.05] font-bold tracking-[-0.03em] max-w-[18ch]">
              {prompt}
            </p>

            <ol className="mt-6 space-y-2 max-w-[46ch]">
              {followUps.map((q, i) => (
                <li key={q} className="rise flex gap-3 text-paper/75 text-[15px] sm:text-base leading-snug" style={delay(i + 3)}>
                  <span className="font-mono text-xs text-signal pt-1">{String(i + 1).padStart(2, '0')}</span>
                  {q}
                </li>
              ))}
            </ol>

            <div className="mt-auto pt-8">
              <Eyebrow className="text-signal">Work these in</Eyebrow>
              <div className="mt-3 flex flex-wrap gap-2 min-h-[34px]">
                {isLoadingWords
                  ? [64, 88, 56, 76].map((w, i) => (
                      <span key={i} className="h-[34px] rounded-full bg-paper/10 animate-pulse" style={{ width: w }} />
                    ))
                  : challengeWords.length > 0
                    ? challengeWords.map((word, i) => (
                        <span key={word} className="rise rounded-full border border-paper/20 bg-ink/60 px-3.5 py-1.5 font-mono text-sm" style={delay(i)}>
                          {word}
                        </span>
                      ))
                    : <span className="text-sm text-paper/55">Could not load words.</span>}
              </div>

              <button onClick={onStartRecording} disabled={isLoadingWords} className={`${BUTTON.signal} mt-7 w-full sm:w-auto text-base px-6 py-4`}>
                <span className="relative flex w-2.5 h-2.5">
                  <span className="record-ring absolute inset-0 rounded-full bg-ink" />
                  <span className="relative w-2.5 h-2.5 rounded-full bg-ink" />
                </span>
                Start Recording
                <Arrow />
              </button>
            </div>
          </div>
        </section>

        {/* Setup + last session */}
        <div className="flex flex-col gap-5 lg:gap-6">
          <Card className="rise p-5" style={delay(3)}>
            <Eyebrow className="mb-3">Setup</Eyebrow>
            <LanguageSelector selectedLanguage={targetLanguage} onLanguageChange={onLanguageChange} />
            <button onClick={() => onNavigate(Screen.Profile)} className="btn group mt-2 w-full flex items-center justify-between rounded-xl border border-paper-line px-4 py-3 text-left hover:border-ink">
              <span>
                <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted">Level</span>
                <span className="block font-semibold">{proficiencyLevel}</span>
              </span>
              <span className="font-mono text-xs text-muted group-hover:text-ink transition-colors">change</span>
            </button>
          </Card>

          <Card className="rise p-5 flex-1 flex flex-col" style={delay(4)}>
            <Eyebrow>Last session</Eyebrow>
            {lastRecording ? (
              <>
                <div className="mt-3 flex items-baseline gap-2">
                  <span className="font-display text-6xl font-extrabold tracking-[-0.04em]">{Math.round(lastRecording.feedback.overallScore)}</span>
                  <span className="font-mono text-sm text-muted">/ 100 · {formatDay(lastRecording.id)}</span>
                </div>
                <p className="mt-2 text-sm text-muted line-clamp-2">{lastRecording.prompt}</p>
              </>
            ) : (
              <p className="mt-3 text-sm text-muted">Your first score will show up here.</p>
            )}
            <button onClick={() => onNavigate(Screen.Dashboard)} className="btn group mt-auto pt-5 inline-flex items-center gap-2 self-start font-semibold">
              View progress <Arrow />
            </button>
          </Card>
        </div>
      </div>

      {error && (
        <div className="rise mt-5 rounded-xl border border-signal/40 bg-signal-wash px-4 py-3 text-sm" role="alert">
          <strong className="font-semibold">Error: </strong>{error}
        </div>
      )}
    </Page>
  );
};

export default PromptScreen;
