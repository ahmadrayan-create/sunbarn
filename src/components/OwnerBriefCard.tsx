import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { RegisterSkeleton } from './RegisterSkeleton';
import { useLanguage } from '../context/LanguageContext';
import { generateFarmBrief, type FarmBriefStats } from '../services/ai';
import { toLocalDateKey } from '../services/calc';
import { updateFarm } from '../services/db';
import type { CachedBrief, Farm } from '../types/farm';
import { buildBriefWhatsAppText, buildWhatsAppUrl } from '../utils/whatsapp';

interface OwnerBriefCardProps {
  farm: Farm;
  stats: FarmBriefStats;
  onFarmUpdated: (updated: Farm) => void;
}

export function OwnerBriefCard({ farm, stats, onFarmUpdated }: OwnerBriefCardProps) {
  const { lang, t } = useLanguage();
  const todayKey = toLocalDateKey(new Date());

  const cachedForToday =
    farm.schedule?.brief &&
    farm.schedule.brief.date === todayKey &&
    farm.schedule.brief.language === lang
      ? farm.schedule.brief
      : null;

  const [brief, setBrief] = useState<CachedBrief | null>(cachedForToday);
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const autoRunKeyRef = useRef<string>('');
  const farmRef = useRef(farm);
  farmRef.current = farm;
  const statsRef = useRef(stats);
  statsRef.current = stats;

  const runAndCacheBrief = useCallback(
    async (targetLang: 'en' | 'ur', forceSave = true) => {
      setLoading(true);
      setErrorMsg(null);
      try {
        const result = await generateFarmBrief(targetLang, statsRef.current);
        const nextBrief: CachedBrief = {
          date: toLocalDateKey(new Date()),
          language: targetLang,
          sentences: result.sentences,
          actions: result.actions,
          generated_at: new Date().toISOString(),
          is_fallback: result.isFallback,
        };
        setBrief(nextBrief);

        if (forceSave) {
          const currentFarm = farmRef.current;
          const nextSchedule = {
            ...(currentFarm.schedule ?? {}),
            brief: nextBrief,
          };
          try {
            const updated = await updateFarm(currentFarm.id, { schedule: nextSchedule });
            onFarmUpdated(updated);
          } catch {
            // Keep brief visible in UI even if cache write fails
          }
        }
      } catch (err) {
        setErrorMsg(err instanceof Error ? err.message : t.auth.errors.generic);
      } finally {
        setLoading(false);
      }
    },
    [onFarmUpdated, t.auth.errors.generic],
  );

  useEffect(() => {
    const existing = farm.schedule?.brief;
    if (existing && existing.date === todayKey && existing.language === lang) {
      setBrief(existing);
      autoRunKeyRef.current = `${farm.id}:${lang}:${todayKey}`;
      return;
    }

    const runKey = `${farm.id}:${lang}:${todayKey}`;
    if (autoRunKeyRef.current === runKey) return;
    autoRunKeyRef.current = runKey;
    void runAndCacheBrief(lang, true);
  }, [farm.id, farm.schedule?.brief, lang, todayKey, runAndCacheBrief]);

  const dateLabel = useMemo(() => {
    return new Date().toLocaleDateString(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', {
      day: '2-digit',
      month: 'short',
    });
  }, [lang]);

  const whatsappHref = useMemo(() => {
    if (!brief) return null;
    const message = buildBriefWhatsAppText(
      farm.name,
      dateLabel,
      brief.sentences,
      brief.actions,
    );
    return buildWhatsAppUrl(message);
  }, [brief, dateLabel, farm.name]);

  return (
    <section
      aria-label={t.app.brief.title}
      className="bg-ink text-milk border border-ink rounded-[2px] p-5 sm:p-7 space-y-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-3 pb-4 border-b border-muted">
        <div className="flex flex-wrap items-baseline gap-3">
          <span className="font-mono-tabular text-sm font-semibold text-butter-sun">
            {t.app.brief.timeMarker}
          </span>
          <span aria-hidden="true" className="text-muted">
            ·
          </span>
          <h2 className="font-display text-2xl sm:text-3xl font-medium text-milk tracking-wide">
            {t.app.brief.title}
          </h2>
        </div>

        <div className="flex items-center gap-2.5">
          {brief && (
            <span className="font-mono-tabular text-[11px] px-1.5 py-0.5 border border-muted text-butter-sun rounded-[2px]">
              {brief.is_fallback ? t.app.ai.sourceDevice : t.app.ai.sourceGemini}
            </span>
          )}
          <span className="font-mono-tabular text-xs text-milk-2">
            {farm.name} · {dateLabel}
          </span>
        </div>
      </div>

      {loading && !brief ? (
        <RegisterSkeleton rows={4} dark label={t.app.brief.loading} />
      ) : brief ? (
        <div className="space-y-5">
          <div className="space-y-2 text-base sm:text-lg leading-relaxed text-milk max-w-3xl">
            <p>{brief.sentences[0]}</p>
            <p className="text-milk-2">{brief.sentences[1]}</p>
          </div>

          <div className="pt-4 border-t border-muted space-y-2.5">
            <p className="font-mono-tabular text-xs text-butter-sun">{t.app.brief.actionsHeading}</p>
            <ol className="space-y-2">
              {brief.actions.map((action, idx) => (
                <li key={idx} className="flex items-baseline gap-3 text-sm sm:text-base text-milk">
                  <span className="font-mono-tabular text-xs font-semibold text-butter-sun shrink-0">
                    {idx + 1}.
                  </span>
                  <span>{action}</span>
                </li>
              ))}
            </ol>
          </div>

          {brief.is_fallback && (
            <p className="font-mono-tabular text-xs text-milk-2">{t.app.brief.fallbackNote}</p>
          )}
        </div>
      ) : null}

      {errorMsg && (
        <p role="alert" className="text-sm text-butter-sun">
          {errorMsg}
        </p>
      )}

      <div className="flex flex-wrap items-center gap-3 pt-1">
        {whatsappHref && (
          <a
            href={whatsappHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-butter-sun text-ink rounded-[2px] text-sm font-medium hover:bg-milk transition-colors whitespace-nowrap"
          >
            {t.app.brief.sendWhatsapp}
          </a>
        )}
        <button
          type="button"
          disabled={loading}
          onClick={() => void runAndCacheBrief(lang, true)}
          className="inline-flex items-center justify-center min-h-[44px] px-4 py-2.5 border border-milk-2 bg-transparent text-milk rounded-[2px] text-sm font-medium hover:border-milk transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
        >
          {loading
            ? t.app.brief.regenerating
            : errorMsg && !brief
              ? t.app.retry
              : t.app.brief.regenerate}
        </button>
      </div>
    </section>
  );
}
