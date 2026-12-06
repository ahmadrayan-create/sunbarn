import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { usePWAInstall } from '../hooks/usePWAInstall';

export function PWAInstallButton({ compact = false }: { compact?: boolean }) {
  const { t } = useLanguage();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showIosGuide, setShowIosGuide] = useState(false);

  if (isInstalled) return null;

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={() => void install()}
        className={`min-h-[44px] inline-flex items-center justify-center border border-ink bg-milk text-ink rounded-[2px] font-mono-tabular text-xs font-medium hover:bg-butter-sun transition-colors cursor-pointer whitespace-nowrap ${
          compact ? 'px-3 py-1.5' : 'px-4 py-2'
        }`}
      >
        {t.app.pwa.installBtn}
      </button>
    );
  }

  if (isIOS) {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowIosGuide(true)}
          className={`min-h-[44px] inline-flex items-center justify-center border border-hairline bg-milk text-ink rounded-[2px] font-mono-tabular text-xs font-medium hover:border-ink transition-colors cursor-pointer whitespace-nowrap ${
            compact ? 'px-3 py-1.5' : 'px-4 py-2'
          }`}
        >
          {t.app.pwa.installIosBtn}
        </button>
        {showIosGuide && (
          <div
            role="dialog"
            aria-modal="true"
            aria-label={t.app.pwa.iosTitle}
            className="fixed inset-0 z-50 bg-ink/40 flex items-center justify-center p-4"
          >
            <div className="w-full max-w-sm border border-ink bg-milk rounded-[2px] p-6 space-y-4">
              <h3 className="font-display text-lg font-medium text-ink">
                {t.app.pwa.iosTitle}
              </h3>
              <p className="text-sm text-muted leading-relaxed">{t.app.pwa.iosSteps}</p>
              <button
                type="button"
                onClick={() => setShowIosGuide(false)}
                className="w-full min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-sm font-medium cursor-pointer"
              >
                {t.app.qr.close}
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
}
