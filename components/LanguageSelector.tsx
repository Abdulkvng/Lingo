import React, { useEffect, useState } from 'react';

interface LanguageSelectorProps {
  selectedLanguage: string;
  onLanguageChange: (language: string) => void;
}

export const LANGUAGES = [
  { name: "English", flag: "🇺🇸", hello: "Hello" },
  { name: "Spanish", flag: "🇪🇸", hello: "Hola" },
  { name: "French", flag: "🇫🇷", hello: "Bonjour" },
  { name: "German", flag: "🇩🇪", hello: "Hallo" },
  { name: "Italian", flag: "🇮🇹", hello: "Ciao" },
  { name: "Japanese", flag: "🇯🇵", hello: "こんにちは" },
  { name: "Mandarin Chinese", flag: "🇨🇳", hello: "你好" },
  { name: "Portuguese", flag: "🇧🇷", hello: "Olá" },
  { name: "Russian", flag: "🇷🇺", hello: "Привет" },
  { name: "Hindi", flag: "🇮🇳", hello: "नमस्ते" },
  { name: "Arabic", flag: "🇸🇦", hello: "مرحبا" },
  { name: "Yoruba", flag: "🇳🇬", hello: "Ẹ n lẹ" },
];

export const findLanguage = (name: string) => LANGUAGES.find(l => l.name === name) || LANGUAGES[0];

const LanguageSelector: React.FC<LanguageSelectorProps> = ({ selectedLanguage, onLanguageChange }) => {
  const [isOpen, setIsOpen] = useState(false);
  const currentLang = findLanguage(selectedLanguage);

  useEffect(() => {
    if (!isOpen) return;
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && setIsOpen(false);
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [isOpen]);

  const handleSelect = (langName: string) => {
    onLanguageChange(langName);
    setIsOpen(false);
  };

  return (
    <>
      <button
        onClick={() => setIsOpen(true)}
        className="btn group w-full flex items-center gap-3 rounded-xl border border-paper-line bg-paper px-4 py-3 text-left hover:border-ink"
        aria-haspopup="dialog"
      >
        <span className="text-2xl leading-none">{currentLang.flag}</span>
        <span className="min-w-0">
          <span className="block font-mono text-[10px] uppercase tracking-[0.14em] text-muted">I'm practicing</span>
          <span className="block font-semibold truncate">{currentLang.name}</span>
        </span>
        <span className="ml-auto font-mono text-xs text-muted group-hover:text-ink transition-colors">change</span>
      </button>

      {isOpen && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-ink/50 animate-[fade_.2s_ease-out]" onClick={() => setIsOpen(false)}>
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Select language"
            onClick={e => e.stopPropagation()}
            className="bg-paper-raised w-full sm:max-w-lg max-h-[80vh] rounded-t-2xl sm:rounded-2xl flex flex-col shadow-2xl animate-[rise_.3s_cubic-bezier(.2,.7,.2,1)]"
          >
            <div className="flex items-center justify-between px-5 py-4 border-b border-paper-line">
              <h3 className="font-display text-xl font-bold tracking-tight">Pick a language</h3>
              <button onClick={() => setIsOpen(false)} className="btn w-9 h-9 grid place-items-center rounded-full hover:bg-paper-line" aria-label="Close">
                <svg viewBox="0 0 24 24" className="w-5 h-5" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true"><path d="M18 6 6 18M6 6l12 12" /></svg>
              </button>
            </div>
            <div className="overflow-y-auto scrollbar-thin p-3 grid grid-cols-1 sm:grid-cols-2 gap-1.5">
              {LANGUAGES.map((lang) => {
                const selected = selectedLanguage === lang.name;
                return (
                  <button
                    key={lang.name}
                    onClick={() => handleSelect(lang.name)}
                    className={`btn flex items-center gap-3 p-3 rounded-xl border text-left ${selected ? 'border-ink bg-paper' : 'border-transparent hover:bg-paper'}`}
                  >
                    <span className="text-2xl leading-none">{lang.flag}</span>
                    <span className="font-semibold">{lang.name}</span>
                    <span className={`ml-auto font-mono text-xs ${selected ? 'text-signal' : 'text-muted'}`}>{selected ? '●' : lang.hello}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </>
  );
};

export default LanguageSelector;
