import React from 'react';
import Header, { Page, Card, Eyebrow, delay } from './Header';
import ProficiencySelector from './ProficiencySelector';
import LanguageSelector from './LanguageSelector';
import { ProficiencyLevel, Recording } from '../types';
import { clearAllRecordingsFromDB } from '../services/db';
import { dailyStreak, totalXp } from '../utils/stats';

interface ProfileScreenProps {
  proficiency: ProficiencyLevel;
  setProficiency: (level: ProficiencyLevel) => void;
  targetLanguage: string;
  onLanguageChange: (lang: string) => void;
  recordings: Recording[];
  setRecordings: (recordings: Recording[]) => void;
  userName: string;
}

const ProfileScreen: React.FC<ProfileScreenProps> = ({ proficiency, setProficiency, targetLanguage, onLanguageChange, recordings, setRecordings, userName }) => {
  const stats = [
    ['Day streak', dailyStreak(recordings)],
    ['Total xp', totalXp(recordings)],
    ['Sessions', recordings.length],
  ] as const;

  const handleClearHistory = async () => {
    if (window.confirm("Are you sure you want to delete all your practice history? This action cannot be undone.")) {
      await clearAllRecordingsFromDB();
      setRecordings([]);
    }
  };

  return (
    <Page>
      <Header eyebrow="Profile" title={userName} />

      <div className="grid gap-5 lg:gap-6 lg:grid-cols-2 items-start">
        <Card className="rise p-5 sm:p-6" style={delay(2)}>
          <Eyebrow className="mb-3">Language</Eyebrow>
          <LanguageSelector selectedLanguage={targetLanguage} onLanguageChange={onLanguageChange} />
          <Eyebrow className="mt-6 mb-3">Level</Eyebrow>
          <ProficiencySelector selectedLevel={proficiency} onLevelChange={setProficiency} />
          <p className="mt-3 text-sm text-muted">Challenge words and scoring adjust to the level you pick.</p>
        </Card>

        <div className="flex flex-col gap-5 lg:gap-6">
          <dl className="rise grid grid-cols-3 gap-px overflow-hidden rounded-2xl border border-paper-line bg-paper-line" style={delay(3)}>
            {stats.map(([label, value]) => (
              <div key={label} className="bg-paper-raised p-5">
                <dt className="font-mono text-[11px] uppercase tracking-[0.14em] text-muted">{label}</dt>
                <dd className="mt-1 font-display text-3xl sm:text-4xl font-extrabold tracking-[-0.03em] tabular-nums">{value}</dd>
              </div>
            ))}
          </dl>

          <Card className="rise p-5 sm:p-6" style={delay(4)}>
            <Eyebrow className="mb-3">Data</Eyebrow>
            <p className="text-sm text-muted">Your practice history is saved in this browser.</p>
            <button
              onClick={handleClearHistory}
              className="btn mt-4 rounded-xl border border-signal/40 px-4 py-3 font-semibold text-signal-dark hover:bg-signal-wash"
            >
              Clear practice history
            </button>
          </Card>
        </div>
      </div>
    </Page>
  );
};

export default ProfileScreen;
