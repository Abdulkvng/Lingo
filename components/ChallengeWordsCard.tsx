import React from 'react';
import { ChallengeWordFeedback } from '../types';
import { Card, Eyebrow, delay } from './Header';

interface ChallengeWordsCardProps {
  words: ChallengeWordFeedback[];
}

const ChallengeWordsCard: React.FC<ChallengeWordsCardProps> = ({ words }) => {
  if (!words || words.length === 0) {
    return null;
  }
  const used = words.filter(w => w.used).length;

  return (
    <Card className="p-5 sm:p-6">
      <div className="flex items-center justify-between">
        <Eyebrow>Challenge words</Eyebrow>
        <span className="font-mono text-xs text-muted">{used}/{words.length} used · +{used * 5} xp</span>
      </div>
      <ul className="mt-4 grid gap-3 sm:grid-cols-2">
        {words.map(({ word, used, feedback }, i) => (
          <li key={word} className="rise flex gap-3" style={delay(i + 2)}>
            <span className={`mt-0.5 w-5 h-5 flex-shrink-0 rounded-full grid place-items-center text-[11px] font-bold ${used ? 'bg-ink text-paper' : 'border border-paper-line text-muted'}`} aria-label={used ? 'used' : 'not used'}>
              {used ? '✓' : '–'}
            </span>
            <div className="min-w-0">
              <p className={`font-mono text-sm ${used ? '' : 'text-muted line-through decoration-signal/60'}`}>{word}</p>
              <p className="text-sm text-muted mt-0.5">{feedback}</p>
            </div>
          </li>
        ))}
      </ul>
    </Card>
  );
};

export default ChallengeWordsCard;
