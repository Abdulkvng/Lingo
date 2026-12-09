import React from 'react';
import { Recording, Screen } from '../types';
import Header, { Page, Card, BUTTON, Arrow, delay } from './Header';
import FeedbackScreen from './FeedbackScreen';
import { SKILLS, formatDay } from '../utils/stats';

interface HistoryScreenProps {
  recordings: Recording[];
  selected: Recording | null;
  onSelect: (rec: Recording | null) => void;
  onNavigate: (screen: Screen) => void;
}

// Five tiny bars, one per skill, so rows can be compared at a glance.
const SkillGlyph: React.FC<{ rec: Recording }> = ({ rec }) => (
  <span className="flex items-end gap-[3px] h-6" aria-hidden="true">
    {SKILLS.map(s => {
      const score = rec.feedback[s].score;
      return <span key={s} className={`w-1.5 rounded-sm ${score < 60 ? 'bg-signal' : 'bg-ink/70'}`} style={{ height: `${Math.max(12, score)}%` }} />;
    })}
  </span>
);

const HistoryScreen: React.FC<HistoryScreenProps> = ({ recordings, selected, onSelect, onNavigate }) => {
  if (selected) {
    return (
      <FeedbackScreen
        feedback={selected.feedback}
        transcription={selected.transcription}
        prompt={selected.prompt}
        eyebrow={`${formatDay(selected.id)} · ${selected.targetLanguage} · ${selected.proficiencyLevel}`}
        onContinue={() => onSelect(null)}
        onRetry={() => onSelect(null)}
        continueLabel="Back to history"
        retryLabel="All sessions"
      />
    );
  }

  return (
    <Page>
      <Header eyebrow="History" title="Every session, kept." />
      {recordings.length === 0 ? (
        <Card className="rise p-8 max-w-xl" style={delay(2)}>
          <p className="text-muted">No recordings yet. Complete a prompt to see it here.</p>
          <button onClick={() => onNavigate(Screen.Prompt)} className={`${BUTTON.primary} mt-6`}>Start practicing <Arrow /></button>
        </Card>
      ) : (
        <Card className="rise overflow-hidden" style={delay(2)}>
          <div className="hidden md:grid grid-cols-[110px_minmax(0,1fr)_120px_56px_70px] gap-4 px-6 py-3 border-b border-paper-line font-mono text-[11px] uppercase tracking-[0.14em] text-muted">
            <span>Date</span><span>Prompt</span><span>Language</span><span>Skills</span><span className="text-right">Score</span>
          </div>
          <ul className="divide-y divide-paper-line">
            {recordings.map((rec, i) => (
              <li key={rec.id} className="rise" style={delay(Math.min(i, 8) + 3)}>
                <button
                  onClick={() => onSelect(rec)}
                  className="group w-full text-left px-5 md:px-6 py-4 grid grid-cols-[minmax(0,1fr)_auto] md:grid-cols-[110px_minmax(0,1fr)_120px_56px_70px] gap-x-4 gap-y-1 items-center transition-colors hover:bg-paper"
                >
                  <span className="font-mono text-xs text-muted md:text-sm order-2 md:order-none col-start-1">{formatDay(rec.id)}<span className="md:hidden"> · {rec.targetLanguage}</span></span>
                  <span className="font-medium truncate order-1 md:order-none col-start-1 md:col-start-auto group-hover:underline decoration-signal underline-offset-4">{rec.prompt}</span>
                  <span className="hidden md:block text-sm text-muted truncate">{rec.targetLanguage}</span>
                  <span className="hidden md:block"><SkillGlyph rec={rec} /></span>
                  <span className="row-span-2 md:row-span-1 col-start-2 md:col-start-auto row-start-1 md:row-start-auto text-right font-display text-2xl font-extrabold tracking-tight tabular-nums">
                    {Math.round(rec.feedback.overallScore)}
                  </span>
                </button>
              </li>
            ))}
          </ul>
        </Card>
      )}
    </Page>
  );
};

export default HistoryScreen;
