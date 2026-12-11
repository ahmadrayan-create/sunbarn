import { useLanguage } from '../context/LanguageContext';

interface LanguageToggleProps {
  nightMode?: boolean;
  onAfterChange?: (next: 'en' | 'ur') => void;
}

export function LanguageToggle({ nightMode = false, onAfterChange }: LanguageToggleProps) {
  const { lang, setLang } = useLanguage();

  const handleSelect = (next: 'en' | 'ur') => {
    setLang(next);
    onAfterChange?.(next);
  };

  const borderClass = nightMode ? 'border-milk-2' : 'border-hairline';
  const activeClass = nightMode
    ? 'bg-milk text-night'
    : 'bg-ink text-milk';
  const idleClass = nightMode
    ? 'text-milk-2 hover:text-milk'
    : 'text-muted hover:text-ink';

  return (
    <div
      className={`inline-flex items-center border ${borderClass} rounded-[2px] shrink-0`}
      role="group"
      aria-label="Language switch"
    >
      <button
        type="button"
        aria-pressed={lang === 'en'}
        onClick={() => handleSelect('en')}
        className={`px-3 min-h-[44px] text-xs font-mono-tabular whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
          lang === 'en' ? activeClass : idleClass
        }`}
      >
        EN
      </button>
      <button
        type="button"
        aria-pressed={lang === 'ur'}
        onClick={() => handleSelect('ur')}
        className={`px-3 min-h-[44px] text-xs whitespace-nowrap shrink-0 transition-colors duration-200 cursor-pointer ${
          lang === 'ur' ? activeClass : idleClass
        }`}
        style={{ fontFamily: 'var(--font-urdu)', lineHeight: 1.5 }}
      >
        اردو
      </button>
    </div>
  );
}
