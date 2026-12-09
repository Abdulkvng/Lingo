import React from 'react';
import { useCountUp } from '../hooks/motion';
import { delay } from './Header';

interface ScoreCardProps {
  title: string;
  score: number; // 0-100
  feedback: string;
  index?: number; // position in the list, drives the stagger
}

/** One skill in the breakdown: name, counting score, growing bar, coach notes. */
const ScoreCard: React.FC<ScoreCardProps> = ({ title, score, feedback, index = 0 }) => {
  const shown = useCountUp(Math.round(score), 1000, 200 + index * 90);
  const weak = score < 60;

  return (
    <div className="rise py-5 first:pt-0 last:pb-0" style={delay(index)}>
      <div className="flex items-baseline justify-between gap-4">
        <h3 className="font-semibold text-[17px]">{title}</h3>
        <span className={`font-display text-3xl font-extrabold tracking-[-0.03em] tabular-nums ${weak ? 'text-signal' : ''}`}>{shown}</span>
      </div>
      <div className="mt-2.5 h-1.5 rounded-full bg-paper-line overflow-hidden">
        <div className={`bar-grow h-full rounded-full ${weak ? 'bg-signal' : 'bg-ink'}`} style={{ width: `${score}%`, ...delay(index) }} />
      </div>
      <p className="mt-3 text-[15px] leading-relaxed text-muted whitespace-pre-line">{feedback}</p>
    </div>
  );
};

export default ScoreCard;
