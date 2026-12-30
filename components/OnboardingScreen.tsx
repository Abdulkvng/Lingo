import React, { useState } from 'react';
import { LANGUAGES } from './LanguageSelector';
import Logo from './Logo';
import DitherCanvas, { dunes } from './DitherCanvas';
import { BUTTON, Arrow, Eyebrow, delay } from './Header';

interface OnboardingScreenProps {
  onComplete: (name: string, language: string) => void;
}

const HERO_COLORS: [string, string] = ['#16150F', '#FF4D1F'];

const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ onComplete }) => {
  const [step, setStep] = useState<1 | 2>(1);
  const [name, setName] = useState('');
  const [selectedLang, setSelectedLang] = useState('Spanish');
  const [error, setError] = useState('');

  const handleNameSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (name.trim().length < 2) {
      setError('Please enter a valid name.');
      return;
    }
    setStep(2);
  };

  const handleFinalSubmit = () => {
    onComplete(name.trim(), selectedLang);
  };

  return (
    <div className="h-dvh flex flex-col lg:flex-row bg-paper text-ink">
      {/* Brand panel */}
      <aside className="relative overflow-hidden bg-ink text-paper h-44 sm:h-56 lg:h-auto lg:w-[46%] flex-shrink-0 flex flex-col">
        <DitherCanvas field={dunes} colors={HERO_COLORS} cell={4} fps={20} className="absolute inset-0 w-full h-full" />
        <div className="relative p-6 lg:p-10">
          <Logo />
        </div>
        <div className="relative mt-auto p-6 lg:p-10 lg:pt-24 hidden lg:block bg-gradient-to-t from-ink via-ink/95 to-transparent">
          <p className="rise font-display text-[56px] xl:text-[68px] leading-[0.92] font-extrabold tracking-[-0.045em] max-w-[11ch]">
            Say it out loud. Get better every day.
          </p>
          <p className="rise mt-6 max-w-sm text-paper/65" style={delay(1)}>
            One prompt a day. Speak your answer, and Lingo scores your grammar, pronunciation, fluency, vocabulary and clarity.
          </p>
        </div>
      </aside>

      <main className="flex-1 min-h-0 flex flex-col overflow-y-auto">
        <div className="flex items-center gap-3 px-6 pt-6 lg:px-14 lg:pt-10">
          <span className="font-mono text-xs text-muted">0{step} / 02</span>
          <div className="flex-1 h-px bg-paper-line relative overflow-hidden">
            <div className="absolute inset-y-0 left-0 bg-ink transition-all duration-500 ease-out" style={{ width: step === 1 ? '50%' : '100%' }} />
          </div>
        </div>

        {step === 1 && (
          <form key="name" onSubmit={handleNameSubmit} className="screen-enter flex-1 flex flex-col justify-center px-6 py-10 lg:px-14 max-w-xl w-full mx-auto lg:mx-0">
            <Eyebrow className="rise">Welcome to Lingo</Eyebrow>
            <label htmlFor="name" className="rise mt-3 block font-display text-4xl lg:text-5xl font-extrabold tracking-[-0.035em]" style={delay(1)}>
              What should we call you?
            </label>
            <input
              id="name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setError('');
              }}
              placeholder="Type your name..."
              autoComplete="given-name"
              className="rise mt-8 w-full bg-transparent border-b-2 border-paper-line focus:border-ink outline-none py-3 font-display text-3xl font-bold tracking-tight placeholder:text-paper-line placeholder:font-medium transition-colors"
              style={delay(2)}
              autoFocus
            />
            <p className="mt-2 h-5 text-sm text-signal-dark" role="alert">{error}</p>
            <button type="submit" className={`${BUTTON.primary} rise mt-6 self-start`} style={delay(3)}>
              Continue <Arrow />
            </button>
            <p className="mt-10 text-sm text-muted">
              Built by <a href="https://kvng.dev/" className="underline underline-offset-2 hover:text-ink">Abdulrahman Sadiq</a>
            </p>
          </form>
        )}

        {step === 2 && (
          <div key="lang" className="screen-enter flex-1 flex flex-col px-6 py-8 lg:px-14 lg:py-10">
            <Eyebrow className="rise">Nice to meet you, {name.trim()}</Eyebrow>
            <h1 className="rise mt-3 font-display text-4xl lg:text-5xl font-extrabold tracking-[-0.035em]" style={delay(1)}>
              Which language are you learning?
            </h1>

            <div className="mt-8 grid grid-cols-2 sm:grid-cols-3 gap-2.5" role="radiogroup" aria-label="Target language">
              {LANGUAGES.map((lang, i) => {
                const selected = selectedLang === lang.name;
                return (
                  <button
                    key={lang.name}
                    role="radio"
                    aria-checked={selected}
                    onClick={() => setSelectedLang(lang.name)}
                    className={`btn rise text-left p-4 rounded-xl border ${selected ? 'border-ink bg-ink text-paper' : 'border-paper-line bg-paper-raised hover:border-ink'}`}
                    style={delay(Math.min(i, 10) + 2)}
                  >
                    <span className="text-2xl leading-none">{lang.flag}</span>
                    <span className="mt-3 block font-semibold text-sm">{lang.name}</span>
                    <span className={`block font-mono text-xs mt-0.5 ${selected ? 'text-signal' : 'text-muted'}`}>{lang.hello}</span>
                  </button>
                );
              })}
            </div>

            <div className="mt-auto pt-8 flex items-center gap-4">
              <button onClick={() => setStep(1)} className="btn font-mono text-xs uppercase tracking-wider text-muted hover:text-ink">Back</button>
              <button onClick={handleFinalSubmit} className={`${BUTTON.signal} flex-1 sm:flex-none`}>
                Start Practicing <Arrow />
              </button>
            </div>
          </div>
        )}
      </main>
    </div>
  );
};

export default OnboardingScreen;
