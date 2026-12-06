import { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DataStatusPill } from './DataStatusPill';
import { BellIcon, SunBarnMark } from './Pictograms';
import { useLanguage } from '../context/LanguageContext';
import { formatLitres, formatPKR } from '../services/calc';
import type { LiveArrivalNotice } from '../services/db';
import type { Farm } from '../types/farm';

interface PresenterQrModalProps {
  open: boolean;
  farm: Farm;
  litresToday: number;
  openAlertsCount: number;
  solarSavedMonth: number;
  recordsTodayCount: number;
  latestArrival: LiveArrivalNotice | null;
  onDismissArrival: () => void;
  onClose: () => void;
}

function PresenterCountUp({
  value,
  format,
}: {
  value: number;
  format: (n: number) => string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = value;
    if (prefersReducedMotion || startVal === value) {
      setDisplay(value);
      return;
    }

    const duration = 600;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(startVal + (value - startVal) * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefersReducedMotion]);

  return <>{format(display)}</>;
}

export function PresenterQrModal({
  open,
  farm,
  litresToday,
  openAlertsCount,
  solarSavedMonth,
  recordsTodayCount,
  latestArrival,
  onDismissArrival,
  onClose,
}: PresenterQrModalProps) {
  const { lang, t } = useLanguage();

  useEffect(() => {
    if (!open) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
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
      ? `${t.app.presenter.captionPrefix} ${displayPin} · ${t.app.presenter.captionSuffix}`
      : `${t.app.presenter.captionPrefix} ${displayPin} · ${t.app.presenter.captionSuffix}`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={t.app.presenter.title}
      className="fixed inset-0 z-50 bg-night text-milk flex flex-col justify-between p-4 sm:p-8 lg:p-10 overflow-y-auto"
    >
      {/* Top Bar */}
      <div className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-muted">
        <div className="flex items-center gap-3 min-w-0">
          <SunBarnMark className="w-7 h-7 shrink-0" />
          <div className="min-w-0">
            <p className="font-mono-tabular text-xs text-butter-sun">
              {farm.code} · {t.app.presenter.title}
            </p>
            <h2 className="font-display text-2xl sm:text-3xl font-medium text-milk truncate">
              {farm.name}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <DataStatusPill />
          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 border border-milk text-milk rounded-[2px] text-sm font-medium hover:bg-milk hover:text-night transition-colors cursor-pointer shrink-0 whitespace-nowrap"
          >
            {t.app.presenter.close}
          </button>
        </div>
      </div>

      {/* Arrival Slip Plays Right On Top */}
      <AnimatePresence>
        {latestArrival && (
          <motion.div
            key={latestArrival.id}
            initial={{ opacity: 0, y: -14 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.25 }}
            role="status"
            className="max-w-5xl w-full mx-auto mt-4 border-2 border-butter-sun bg-milk text-ink rounded-[2px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
          >
            <div className="flex items-center gap-2.5 text-sm">
              <BellIcon className="w-4 h-4 text-barn-blue shrink-0" />
              <span>
                <strong className="font-medium">
                  {latestArrival.sourceLabel === 'owner'
                    ? t.app.arrival.prefixOwner
                    : t.app.arrival.prefixMunshi}
                </strong>{' '}
                <span className="font-mono-tabular text-xs text-muted">
                  · {latestArrival.time} ·
                </span>{' '}
                <span>{latestArrival.summary}</span>
              </span>
            </div>
            <button
              type="button"
              onClick={onDismissArrival}
              className="min-h-[36px] px-3 py-1 border border-hairline bg-milk-2 rounded-[2px] text-xs font-mono-tabular text-ink cursor-pointer"
            >
              {t.app.arrival.dismiss}
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Presenter Grid: Large QR + 4 Live Counters */}
      <div className="max-w-5xl w-full mx-auto my-auto py-8 grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-center">
        <div className="lg:col-span-5 flex flex-col items-center text-center space-y-5">
          <div className="p-4 sm:p-5 bg-milk border border-hairline rounded-[2px]">
            <QRCodeSVG
              value={munshiUrl}
              size={250}
              bgColor="#F7F4EC"
              fgColor="#1F2A24"
              level="M"
            />
          </div>

          <div className="space-y-2">
            <p className="font-display text-xl sm:text-2xl font-medium text-milk leading-snug">
              {captionText}
            </p>
            <a
              href={munshiUrl}
              className="inline-block font-mono-tabular text-xs sm:text-sm text-butter-sun underline underline-offset-4 break-all"
            >
              {munshiUrl}
            </a>
          </div>
        </div>

        <div className="lg:col-span-7 space-y-6">
          <div className="grid grid-cols-2 border border-muted rounded-[2px] divide-x divide-y divide-muted bg-ink">
            <div className="p-5 sm:p-6">
              <p className="font-mono-tabular text-xs text-milk-2 mb-2">
                {t.app.presenter.litresToday}
              </p>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-semibold text-milk">
                <PresenterCountUp value={litresToday} format={formatLitres} />
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <p className="font-mono-tabular text-xs text-milk-2 mb-2">
                {t.app.presenter.openAlerts}
              </p>
              <p
                className={`font-mono-tabular text-3xl sm:text-4xl font-semibold ${
                  openAlertsCount > 0 ? 'text-butter-sun' : 'text-milk'
                }`}
              >
                <PresenterCountUp
                  value={openAlertsCount}
                  format={(n) => String(Math.round(n))}
                />
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <p className="font-mono-tabular text-xs text-milk-2 mb-2">
                {t.app.presenter.solarSavedMonth}
              </p>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-semibold text-butter-sun">
                <PresenterCountUp
                  value={solarSavedMonth}
                  format={(n) => formatPKR(Math.round(n))}
                />
              </p>
            </div>

            <div className="p-5 sm:p-6">
              <p className="font-mono-tabular text-xs text-milk-2 mb-2">
                {t.app.presenter.recordsToday}
              </p>
              <p className="font-mono-tabular text-3xl sm:text-4xl font-semibold text-milk">
                <PresenterCountUp
                  value={recordsTodayCount}
                  format={(n) => String(Math.round(n))}
                />
              </p>
            </div>
          </div>

          <p className="font-mono-tabular text-xs text-milk-2">
            {t.app.presenter.waitingNote}
          </p>
        </div>
      </div>

      {/* Footer */}
      <div className="max-w-5xl w-full mx-auto pt-4 border-t border-muted flex items-center justify-between text-xs font-mono-tabular text-milk-2">
        <span>{t.brand}</span>
        <span>{farm.district}</span>
      </div>
    </div>
  );
}
