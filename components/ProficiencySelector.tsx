import React from 'react';
import { ProficiencyLevel } from '../types';

interface ProficiencySelectorProps {
  selectedLevel: ProficiencyLevel;
  onLevelChange: (level: ProficiencyLevel) => void;
}

const LEVELS: ProficiencyLevel[] = ['Beginner', 'Intermediate', 'Expert'];

const ProficiencySelector: React.FC<ProficiencySelectorProps> = ({ selectedLevel, onLevelChange }) => {
  const index = Math.max(0, LEVELS.indexOf(selectedLevel));
  return (
    <div className="relative grid grid-cols-3 rounded-xl bg-paper p-1 border border-paper-line" role="radiogroup" aria-label="Level">
      <span
        className="absolute top-1 bottom-1 left-1 w-[calc((100%-8px)/3)] rounded-lg bg-ink transition-transform duration-300 ease-[cubic-bezier(.2,.7,.2,1)]"
        style={{ transform: `translateX(${index * 100}%)` }}
        aria-hidden="true"
      />
      {LEVELS.map((level) => (
        <button
          key={level}
          role="radio"
          aria-checked={selectedLevel === level}
          onClick={() => onLevelChange(level)}
          className={`relative py-2.5 text-sm font-semibold transition-colors ${selectedLevel === level ? 'text-paper' : 'text-muted hover:text-ink'}`}
        >
          {level}
        </button>
      ))}
    </div>
  );
};

export default ProficiencySelector;
