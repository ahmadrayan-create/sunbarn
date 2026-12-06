import { useEffect } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useLanguage } from '../context/LanguageContext';
import type { Farm } from '../types/farm';

interface PresenterQrModalProps {
  open: boolean;
  farm: Farm;
  onClose: () => void;
}

export function PresenterQrModal({ open, farm, onClose }: PresenterQrModalProps) {
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [open, onClose]);

  if (!open) return null;

  const munshiUrl = `${window.location.origin}/m/${farm.code}`;
  const displayPin = farm.munshi_pin || '1234';
  const captionText =
    lang === 'ur'
      ? `${t.app.qr.captionPrefix} ${displayPin}، ${t.app.qr.captionSuffix}`
      : `${t.app.qr.captionPrefix} ${displayPin}, ${t.app.qr.captionSuffix}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.app.qr.title}
      className="fixed inset-0 z-50 bg-night text-milk flex flex-col justify-between p-5 sm:p-10 overflow-y-auto"
    >
      <div className="max-w-3xl w-full mx-auto flex items-center justify-between gap-4 pb-4 border-b border-muted">
        <div className="min-w-0">
          <p className="font-mono-tabular text-xs text-butter-sun">{farm.code}</p>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-milk truncate">
            {farm.name}
          </h2>
        </div>

        <button
          type="button"
          onClick={onClose}
          className="min-h-[44px] px-5 py-2 border border-milk text-milk rounded-[2px] text-sm font-medium hover:bg-milk hover:text-night transition-colors cursor-pointer shrink-0"
        >
          {t.app.qr.close}
        </button>
      </div>

      <div className="max-w-xl w-full mx-auto my-auto py-8 flex flex-col items-center text-center space-y-6">
        <div className="p-4 sm:p-5 bg-milk border border-hairline rounded-[2px]">
          <QRCodeSVG
            value={munshiUrl}
            size={240}
            bgColor="#F7F4EC"
            fgColor="#1F2A24"
            level="M"
          />
        </div>

        <div className="space-y-2.5">
          <p className="font-display text-2xl sm:text-3xl font-medium text-milk">
            {captionText}
          </p>
          <p className="font-mono-tabular text-xs sm:text-sm text-butter-sun break-all">
            {munshiUrl}
          </p>
        </div>

        <p className="font-mono-tabular text-xs text-milk-2 max-w-md">
          {t.app.qr.waitingNote}
        </p>
      </div>

      <div className="max-w-3xl w-full mx-auto pt-4 border-t border-muted flex items-center justify-between text-xs font-mono-tabular text-milk-2">
        <span>{t.brand}</span>
        <span>{farm.district}</span>
      </div>
    </div>
  );
}
