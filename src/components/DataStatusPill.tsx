import { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { useDataStatus } from '../services/dataSource';

export function DataStatusPill() {
  const { t } = useLanguage();
  const status = useDataStatus();
  const [open, setOpen] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleOutside = (e: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setOpen(false);
      }
    };
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('mousedown', handleOutside);
    window.addEventListener('keydown', handleKey);
    return () => {
      window.removeEventListener('mousedown', handleOutside);
      window.removeEventListener('keydown', handleKey);
    };
  }, [open]);

  let dotClass = 'bg-grass';
  let label = t.dataStatus.live;
  let explanation = t.dataStatus.explainLive;

  if (status.kind === 'demo') {
    dotClass = 'bg-butter-sun';
    label = t.dataStatus.demo;
    explanation = t.dataStatus.explainDemo;
  } else if (status.kind === 'offline_outbox') {
    dotClass = 'bg-alert-red';
    label = `${t.dataStatus.offlineWaitingPrefix} ${status.outboxCount} ${t.dataStatus.offlineWaitingSuffix}`;
    explanation = t.dataStatus.explainOfflineOutbox;
  } else if (status.kind === 'offline_cached') {
    dotClass = 'bg-alert-red';
    label = t.dataStatus.offlineCached;
    explanation = t.dataStatus.explainOfflineCached;
  } else if (status.kind === 'synced') {
    dotClass = 'bg-grass';
    label = t.dataStatus.synced;
    explanation = t.dataStatus.explainSynced;
  }

  return (
    <div ref={containerRef} className="relative inline-block">
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        className="min-h-[44px] inline-flex items-center gap-2 px-3 py-1.5 border border-hairline bg-milk text-ink rounded-[2px] font-mono-tabular text-xs hover:border-ink transition-colors cursor-pointer whitespace-nowrap"
      >
        <span
          aria-hidden="true"
          className={`w-2 h-2 rounded-[2px] shrink-0 ${dotClass}`}
        />
        <span>{label}</span>
      </button>

      {open && (
        <div
          role="status"
          className="absolute end-0 mt-1.5 z-50 w-72 border border-ink bg-milk rounded-[2px] p-3 text-xs text-ink leading-relaxed"
        >
          {explanation}
        </div>
      )}
    </div>
  );
}
