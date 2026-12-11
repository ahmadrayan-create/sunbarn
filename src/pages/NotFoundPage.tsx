import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';

export function NotFoundPage() {
  const { lang } = useLanguage();

  return (
    <div className="min-h-screen bg-milk text-ink flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md space-y-6 bg-milk-2 border border-hairline p-8 shadow-sm rounded-[2px]">
        <div className="font-mono text-xs uppercase tracking-wider text-muted">21:00 · Nightfall</div>
        <h1 className="font-display text-4xl text-ink">
          {lang === 'ur' ? 'صفحہ نہیں ملا' : 'Page not found'}
        </h1>
        <p className="text-muted text-sm leading-relaxed">
          {lang === 'ur'
            ? 'سورج غروب ہو چکا ہے اور یہ راستہ بند ہے۔ براہ کرم واپس فارم کے مرکزی صفحے پر جائیں۔'
            : 'The sun has set and this pasture is quiet. The page you are looking for does not exist on this farm.'}
        </p>
        <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
          <Link
            to="/app?demo=1"
            className="inline-flex items-center justify-center min-h-[44px] px-6 py-3 bg-ink text-milk font-mono-tabular text-sm tracking-wider uppercase rounded-[2px] hover:bg-barn-blue hover:text-milk transition-colors"
          >
            {lang === 'ur' ? 'فارم پر واپس جائیں' : 'Return to Farm'}
          </Link>
          <Link
            to="/"
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-3 border border-hairline text-ink font-mono-tabular text-sm rounded-[2px] hover:border-ink transition-colors"
          >
            {lang === 'ur' ? 'مرکزی صفحہ' : 'Home'}
          </Link>
        </div>
      </div>
    </div>
  );
}
