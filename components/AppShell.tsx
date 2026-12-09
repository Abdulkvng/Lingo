import React from 'react';
import { Screen, Recording, ProficiencyLevel } from '../types';
import { dailyStreak, totalXp } from '../utils/stats';
import Logo from './Logo';
import DitherCanvas, { dunes } from './DitherCanvas';
import PixelWordmark from './PixelWordmark';

const NAV = [
  { label: 'Practice', screen: Screen.Prompt, icon: 'M12 3a3 3 0 0 0-3 3v6a3 3 0 0 0 6 0V6a3 3 0 0 0-3-3Z M19 11a7 7 0 0 1-14 0 M12 18v3' },
  { label: 'Progress', screen: Screen.Dashboard, icon: 'M3 20h18 M6 16l4-5 4 3 5-7' },
  { label: 'History', screen: Screen.History, icon: 'M12 7v5l3 2 M3.5 12a8.5 8.5 0 1 0 2.5-6 M3 4v4h4' },
  { label: 'Profile', screen: Screen.Profile, icon: 'M20 21a8 8 0 0 0-16 0 M12 13a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z' },
];

// Feedback and the completion screen belong to the practice flow.
const navIndex = (screen: Screen) => {
  if (screen === Screen.Feedback || screen === Screen.Complete) return 0;
  return NAV.findIndex(n => n.screen === screen);
};

const Icon: React.FC<{ d: string; className?: string }> = ({ d, className = 'w-[18px] h-[18px]' }) => (
  <svg viewBox="0 0 24 24" className={className} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={d} />
  </svg>
);

const SIDEBAR_COLORS: [string, string] = ['#16150F', '#FF4D1F'];

interface AppShellProps {
  screen: Screen;
  onNavigate: (screen: Screen) => void;
  userName: string;
  targetLanguage: string;
  proficiency: ProficiencyLevel;
  recordings: Recording[];
  children: React.ReactNode;
}

const AppShell: React.FC<AppShellProps> = ({ screen, onNavigate, userName, targetLanguage, proficiency, recordings, children }) => {
  const active = navIndex(screen);
  const streak = dailyStreak(recordings);
  const xp = totalXp(recordings);

  return (
    <div className="h-dvh flex bg-paper text-ink">
      {/* Desktop sidebar */}
      <aside className="hidden lg:flex w-[248px] flex-shrink-0 flex-col bg-ink text-paper relative overflow-hidden">
        <div className="px-6 pt-7 pb-8">
          <Logo />
        </div>

        <nav className="relative px-3" aria-label="Main">
          {active >= 0 && (
            <span
              className="absolute left-3 right-3 h-11 rounded-lg bg-ink-soft transition-transform duration-300 ease-[cubic-bezier(.2,.7,.2,1)]"
              style={{ transform: `translateY(${active * 44}px)` }}
              aria-hidden="true"
            />
          )}
          {NAV.map((item, i) => (
            <button
              key={item.label}
              onClick={() => onNavigate(item.screen)}
              aria-current={i === active ? 'page' : undefined}
              className={`group relative w-full h-11 flex items-center gap-3 px-3 rounded-lg text-[15px] font-medium transition-colors ${i === active ? 'text-paper' : 'text-paper/55 hover:text-paper'}`}
            >
              <Icon d={item.icon} />
              <span>{item.label}</span>
              <span aria-hidden="true" className={`ml-auto font-mono text-[11px] transition-colors ${i === active ? 'text-signal' : 'text-paper/25 group-hover:text-paper/50'}`}>
                0{i + 1}
              </span>
            </button>
          ))}
        </nav>

        <div className="mt-auto relative">
          <PixelWordmark className="px-6 pb-3" />
          <DitherCanvas field={dunes} colors={SIDEBAR_COLORS} cell={3} fps={18} className="w-full h-40" />
          <div className="px-6 pb-6 pt-1">
            <div className="flex gap-6 font-mono text-[11px] uppercase tracking-wider text-paper/50">
              <div><span className="block font-display text-2xl text-paper normal-case tracking-tight">{streak}</span>day streak</div>
              <div><span className="block font-display text-2xl text-paper normal-case tracking-tight">{xp}</span>total xp</div>
            </div>
            <div className="mt-5 pt-4 border-t border-ink-line flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-signal text-ink grid place-items-center font-display font-bold">
                {userName.charAt(0).toUpperCase()}
              </div>
              <div className="min-w-0">
                <p className="text-sm font-semibold truncate">{userName}</p>
                <p className="text-xs text-paper/50 truncate">{targetLanguage} · {proficiency}</p>
              </div>
            </div>
          </div>
        </div>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        {/* Phone/tablet top bar */}
        <header className="lg:hidden flex items-center justify-between px-5 h-14 border-b border-paper-line flex-shrink-0">
          <Logo />
          <span className="font-mono text-[11px] uppercase tracking-wider text-muted">{targetLanguage} · {proficiency}</span>
        </header>

        <main key={screen} className="screen-enter flex-1 min-h-0 overflow-y-auto scrollbar-thin">
          {children}
        </main>

        {/* Phone/tablet tab bar */}
        <nav className="lg:hidden flex-shrink-0 grid grid-cols-4 border-t border-paper-line bg-paper-raised pb-[env(safe-area-inset-bottom)]" aria-label="Main">
          {NAV.map((item, i) => (
            <button
              key={item.label}
              onClick={() => onNavigate(item.screen)}
              aria-current={i === active ? 'page' : undefined}
              className={`relative flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold transition-colors ${i === active ? 'text-ink' : 'text-muted'}`}
            >
              <span className={`absolute top-0 h-0.5 w-8 bg-signal transition-transform duration-300 ${i === active ? 'scale-x-100' : 'scale-x-0'}`} aria-hidden="true" />
              <Icon d={item.icon} className="w-5 h-5" />
              {item.label}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
};

export default AppShell;
