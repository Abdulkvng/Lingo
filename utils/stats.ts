import { Recording } from '../types';

const DAY = 86400000;

export const SKILLS = ['grammar', 'pronunciation', 'fluency', 'vocabulary', 'clarity'] as const;
export type Skill = typeof SKILLS[number];

export const sessionXp = (rec: Recording) =>
  Math.round(rec.feedback.overallScore) + rec.feedback.challengeWordsUsed.filter(w => w.used).length * 5;

export const totalXp = (recordings: Recording[]) =>
  recordings.reduce((acc, rec) => acc + sessionXp(rec), 0);

const startOfDay = (d: Date) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();

// Consecutive practice days ending today, or yesterday if nothing has been recorded yet today.
export const dailyStreak = (recordings: Recording[]) => {
  const days = new Set(recordings.map(r => startOfDay(new Date(r.id))));
  let day = startOfDay(new Date());
  if (!days.has(day)) day -= DAY;
  let streak = 0;
  while (days.has(day)) {
    streak++;
    day -= DAY;
  }
  return streak;
};

export const averageScores = (recordings: Recording[]) => {
  const avg = (pick: (r: Recording) => number) =>
    recordings.length ? Math.round(recordings.reduce((a, r) => a + pick(r), 0) / recordings.length) : 0;
  return {
    overall: avg(r => r.feedback.overallScore),
    ...Object.fromEntries(SKILLS.map(s => [s, avg(r => r.feedback[s].score)])) as Record<Skill, number>,
  };
};

export const formatDay = (id: string) =>
  new Date(id).toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
