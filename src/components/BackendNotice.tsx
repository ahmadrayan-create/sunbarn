import { Link } from 'react-router-dom';
import { LanguageToggle } from './LanguageToggle';
import { SunIcon } from './Pictograms';
import { useLanguage } from '../context/LanguageContext';

export function BackendNotice() {
  const { t } = useLanguage();

  return (
    <div className="min-h-screen bg-milk text-ink flex flex-col justify-between px-4 sm:px-8 py-6">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 pb-6 border-b border-hairline">
        <Link
          to="/"
          className="font-display text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0"
        >
          {t.brand}
        </Link>
        <LanguageToggle />
      </header>

      <main className="max-w-xl w-full mx-auto my-auto py-16">
        <div className="border border-hairline bg-milk-2 rounded-[2px] p-6 sm:p-10">
          <div className="flex items-center gap-3 text-barn-blue mb-5">
            <SunIcon className="w-6 h-6 shrink-0" />
            <span className="font-mono-tabular text-xs uppercase tracking-wider text-muted">
              Supabase
            </span>
          </div>
          <h1 className="text-display-sm font-medium text-ink mb-4">
            {t.backendNotice.title}
          </h1>
          <p className="text-base text-ink/90 leading-relaxed mb-4">
            {t.backendNotice.body}
          </p>
          <p className="text-sm text-muted leading-relaxed mb-8">
            {t.backendNotice.hint}
          </p>
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors duration-200 whitespace-nowrap"
          >
            {t.backendNotice.backToStory}
          </Link>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto pt-6 border-t border-hairline text-xs text-muted font-mono-tabular">
        {t.brand} · {t.landing.kicker}
      </footer>
    </div>
  );
}
