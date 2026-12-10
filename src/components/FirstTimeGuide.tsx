import { useState, useEffect } from 'react';
import { useLanguage } from '../context/LanguageContext';

export function FirstTimeGuide() {
  const { lang } = useLanguage();
  const [dismissed, setDismissed] = useState(true);

  useEffect(() => {
    const key = 'sunbarn_first_time_guide_dismissed';
    const val = localStorage.getItem(key);
    if (!val) {
      setDismissed(false);
    }
  }, []);

  const handleDismiss = () => {
    localStorage.setItem('sunbarn_first_time_guide_dismissed', 'true');
    setDismissed(true);
  };

  if (dismissed) return null;

  return (
    <div
      role="region"
      aria-label="First time guide"
      className="no-print border border-butter-sun bg-milk-2 rounded-[2px] p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
    >
      <div className="space-y-1">
        <h3 className="text-sm font-medium text-ink">
          {lang === 'ur' ? 'بلیو بارن میں خوش آمدید — 4 آسان مراحل' : 'Welcome to Blue Barn — Quick Start Guide'}
        </h3>
        <p className="font-mono-tabular text-xs text-muted">
          1 Read tonight's brief · 2 Scan the munshi QR (Press P) · 3 Optimize the Sun page · 4 Check Milk & Money
        </p>
      </div>
      <button
        type="button"
        onClick={handleDismiss}
        className="min-h-[40px] px-4 py-2 bg-ink text-milk rounded-[2px] font-mono-tabular text-xs font-medium hover:bg-barn-blue hover:text-milk transition-colors cursor-pointer shrink-0"
      >
        {lang === 'ur' ? 'سمجھ گیا / بند کریں' : 'Got it, close guide'}
      </button>
    </div>
  );
}
