import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { CheckIcon, PlugIcon, SunIcon } from './Pictograms';
import { useOwnerContext } from './OwnerLayout';
import { useLanguage } from '../context/LanguageContext';
import { formatLitres, formatPKR, litresToday } from '../services/calc';
import { updateFarm } from '../services/db';
import {
  buildBaselinePlan,
  eveningLitresToday,
  formatHoursToTime,
  hydrateSavedSchedule,
  metrics,
  optimize,
  parseOutages,
  serializeSchedule,
  solarKwAt,
  type DayPlan,
  type ScheduledBlock,
} from '../services/energy';

const TIMELINE_START = 5;
const TIMELINE_END = 23;
const TIMELINE_SPAN = TIMELINE_END - TIMELINE_START; // 18 hours
const HOUR_TICKS = [5, 7, 9, 11, 13, 15, 17, 19, 21, 23];

function CountUpVal({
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
    if (prefersReducedMotion || Math.abs(startVal - value) < 0.001) {
      setDisplay(value);
      return;
    }

    const duration = 650;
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

function toPct(hour: number): number {
  const clamped = Math.max(TIMELINE_START, Math.min(TIMELINE_END, hour));
  return ((clamped - TIMELINE_START) / TIMELINE_SPAN) * 100;
}

export function SunDayView() {
  const { t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const { farm, loads, records, setFarmLocal } = useOwnerContext();

  const hasSavedSchedule = Boolean(
    farm?.schedule &&
      Array.isArray(farm.schedule.placements) &&
      farm.schedule.placements.length > 0,
  );

  const [viewMode, setViewMode] = useState<'baseline' | 'optimized'>(
    hasSavedSchedule ? 'optimized' : 'baseline',
  );
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  useEffect(() => {
    if (
      farm?.schedule &&
      Array.isArray(farm.schedule.placements) &&
      farm.schedule.placements.length > 0
    ) {
      setViewMode('optimized');
    }
  }, [farm?.id, farm?.schedule]);

  const today = new Date();
  const nowHour = today.getHours() + today.getMinutes() / 60;
  const totalLitres = useMemo(() => litresToday(records, today), [records]);
  const eveningLitres = useMemo(() => eveningLitresToday(records, today), [records]);

  const outages = useMemo(() => parseOutages(farm?.load_shedding), [farm?.load_shedding]);

  const baselinePlan = useMemo(() => {
    if (!farm) return null;
    return buildBaselinePlan(loads, farm.solar_kw, farm.load_shedding);
  }, [farm, loads]);

  const optimizedPlan = useMemo(() => {
    if (!farm) return null;
    if (
      farm.schedule &&
      Array.isArray(farm.schedule.placements) &&
      farm.schedule.placements.length > 0
    ) {
      return hydrateSavedSchedule(farm.schedule, loads, farm.solar_kw, farm.load_shedding);
    }
    return optimize(loads, farm.solar_kw, farm.load_shedding);
  }, [farm, loads]);

  const freshOptimizedPlan = useMemo(() => {
    if (!farm) return null;
    return optimize(loads, farm.solar_kw, farm.load_shedding);
  }, [farm, loads]);

  const activeAfterPlan = viewMode === 'optimized' ? optimizedPlan : freshOptimizedPlan;

  const summaryMetrics = useMemo(() => {
    if (!farm || !baselinePlan || !activeAfterPlan) return null;
    return metrics(
      baselinePlan,
      activeAfterPlan,
      farm.tariff_pkr,
      eveningLitres,
      totalLitres,
    );
  }, [farm, baselinePlan, activeAfterPlan, eveningLitres, totalLitres]);

  // SVG Solar Curve path across 05:00..23:00
  const solarCurve = useMemo(() => {
    const solarKw = Math.max(1, Number(farm?.solar_kw || 0));
    const width = 900;
    const height = 76;
    const baselineY = 72;
    const peakHeight = 60;

    const pts: { x: number; y: number }[] = [];
    for (let h = TIMELINE_START; h <= TIMELINE_END; h += 0.25) {
      const x = ((h - TIMELINE_START) / TIMELINE_SPAN) * width;
      const kw = solarKwAt(h, Number(farm?.solar_kw || 0));
      const y = baselineY - (kw / solarKw) * peakHeight;
      pts.push({ x, y });
    }

    const lineD = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaD = `${lineD} L ${width} ${baselineY} L 0 ${baselineY} Z`;

    const clampedNow = Math.max(TIMELINE_START, Math.min(TIMELINE_END, nowHour));
    const sunX = ((clampedNow - TIMELINE_START) / TIMELINE_SPAN) * width;
    const sunKw = solarKwAt(clampedNow, Number(farm?.solar_kw || 0));
    const sunY = baselineY - (sunKw / solarKw) * peakHeight;

    return { lineD, areaD, sunX, sunY, width, height, baselineY };
  }, [farm?.solar_kw, nowHour]);

  if (!farm || !baselinePlan || !optimizedPlan || !freshOptimizedPlan || !summaryMetrics) {
    return null;
  }

  if (farm.plan === 'free') {
    return (
      <div className="space-y-6">
        <div>
          <div className="flex items-center gap-2.5 text-barn-blue mb-1.5">
            <SunIcon className="w-5 h-5" />
            <span className="font-mono-tabular text-xs text-muted">
              {t.pricing.tiers.free.name}
            </span>
          </div>
          <h1 className="text-display-sm font-medium text-ink">{t.app.sun.heading}</h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">{t.app.sun.subheading}</p>
        </div>

        <section className="border border-hairline bg-milk-2 rounded-[2px] p-6 sm:p-8 max-w-2xl space-y-4">
          <h2 className="text-lg font-medium text-ink">{t.app.sun.lockedTitle}</h2>
          <p className="text-sm text-muted leading-relaxed">{t.app.sun.lockedBody}</p>
          <Link
            to="/app/billing"
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors whitespace-nowrap"
          >
            {t.app.sun.upgradeBtn}
          </Link>
        </section>
      </div>
    );
  }

  const displayedPlan: DayPlan = viewMode === 'optimized' ? optimizedPlan : baselinePlan;
  const precoolBlocks = displayedPlan.blocks.filter((b) => b.isPrecool);
  const machineBlocks = displayedPlan.blocks.filter((b) => !b.isPrecool);

  const handleOptimizeClick = () => {
    setSaveFeedback(null);
    setSaveError(null);
    setViewMode('optimized');
  };

  const handleSavePlan = async () => {
    setSaving(true);
    setSaveFeedback(null);
    setSaveError(null);
    try {
      const planToSave = freshOptimizedPlan;
      const payload = serializeSchedule(planToSave, farm.schedule);
      const updated = await updateFarm(farm.id, { schedule: payload });
      setFarmLocal(updated);
      setViewMode('optimized');
      setSaveFeedback(t.app.sun.savedPlanNote);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async () => {
    setSaveFeedback(null);
    setSaveError(null);
    setViewMode('baseline');
    if (farm.schedule?.placements && farm.schedule.placements.length > 0) {
      setSaving(true);
      try {
        const preserved = {
          ...(farm.schedule.brief ? { brief: farm.schedule.brief } : {}),
          ...(farm.schedule.buyers ? { buyers: farm.schedule.buyers } : {}),
          ...(farm.schedule.energy ? { energy: farm.schedule.energy } : {}),
        };
        const nextSchedule = Object.keys(preserved).length > 0 ? preserved : null;
        const updated = await updateFarm(farm.id, { schedule: nextSchedule });
        setFarmLocal(updated);
      } catch (err) {
        setSaveError(err instanceof Error ? err.message : t.auth.errors.generic);
      } finally {
        setSaving(false);
      }
    }
  };

  const renderBlock = (blk: ScheduledBlock, rowIndex: number) => {
    const startPct = toPct(blk.startHour);
    const endPct = toPct(blk.endHour);
    const widthPct = Math.max(4, endPct - startPct);

    let boxClasses = 'border-barn-blue bg-milk text-ink';
    if (blk.isPrecool) {
      boxClasses = 'border-barn-blue bg-barn-blue text-milk';
    } else if (blk.milkAtRisk) {
      boxClasses = 'border-alert-red bg-dawn text-alert-red';
    } else if (blk.protectedMilk) {
      boxClasses = 'border-grass bg-milk text-grass';
    } else if (blk.atRisk) {
      boxClasses = 'border-alert-red bg-milk text-alert-red';
    } else if (viewMode === 'optimized' && blk.flexible) {
      boxClasses = 'border-grass bg-butter-sun text-ink';
    }

    const borderStyle = blk.flexible ? 'border-dashed border-2' : 'border';

    return (
      <motion.div
        key={blk.id}
        layout={!prefersReducedMotion}
        transition={
          prefersReducedMotion
            ? { duration: 0 }
            : {
                layout: {
                  duration: 0.7,
                  delay: rowIndex * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                },
              }
        }
        style={{
          left: `${startPct}%`,
          width: `${widthPct}%`,
        }}
        className={`absolute top-1.5 bottom-1.5 rounded-[2px] px-2.5 flex items-center justify-between gap-2 overflow-hidden ${borderStyle} ${boxClasses}`}
      >
        <div className="min-w-0 flex items-center gap-1.5">
          <span className="font-mono-tabular text-xs font-medium truncate">
            {formatHoursToTime(blk.startHour)}–{formatHoursToTime(blk.endHour)}
          </span>
          {blk.flexible && (
            <span className="font-mono-tabular text-[11px] opacity-80 whitespace-nowrap hidden sm:inline">
              · {t.app.sun.canMove}
            </span>
          )}
        </div>

        <div className="shrink-0 flex items-center gap-1">
          {blk.milkAtRisk && (
            <span className="font-mono-tabular text-[11px] font-semibold whitespace-nowrap">
              {t.app.sun.milkAtRisk}
            </span>
          )}
          {blk.protectedMilk && (
            <span className="font-mono-tabular text-[11px] font-semibold whitespace-nowrap text-grass">
              {t.app.sun.protectedTag}
            </span>
          )}
          {!blk.milkAtRisk && blk.atRisk && (
            <span className="font-mono-tabular text-[11px] font-semibold whitespace-nowrap">
              {t.app.sun.atRisk}
            </span>
          )}
        </div>
      </motion.div>
    );
  };

  return (
    <div className="space-y-8">
      {/* Header + Primary Action */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-5">
        <div>
          <div className="flex items-center gap-2.5 text-barn-blue mb-1.5">
            <SunIcon className="w-5 h-5" />
            <span className="font-mono-tabular text-xs text-muted">
              {farm.solar_kw} kW · Rs {farm.tariff_pkr}/kWh
            </span>
          </div>
          <h1 className="text-display-sm font-medium text-ink">{t.app.sun.heading}</h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">{t.app.sun.subheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {viewMode === 'baseline' ? (
            <button
              type="button"
              onClick={handleOptimizeClick}
              disabled={loads.length === 0}
              className="min-h-[48px] px-6 py-3 bg-ink text-milk rounded-[2px] text-base font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
            >
              {t.app.sun.optimizeBtn}
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => void handleSavePlan()}
                disabled={saving}
                className="min-h-[48px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
              >
                {saving ? t.app.sun.savingPlan : t.app.sun.savePlanBtn}
              </button>
              <button
                type="button"
                onClick={() => setViewMode('baseline')}
                className="min-h-[44px] px-4 py-2 border border-hairline bg-milk rounded-[2px] text-sm font-medium text-ink hover:border-ink transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.app.sun.compareOriginal}
              </button>
              <button
                type="button"
                onClick={() => void handleReset()}
                disabled={saving}
                className="min-h-[44px] px-4 py-2 border border-hairline bg-milk rounded-[2px] text-sm text-muted hover:text-ink hover:border-ink transition-colors cursor-pointer whitespace-nowrap"
              >
                {t.app.sun.resetBtn}
              </button>
            </>
          )}
        </div>
      </div>

      {/* Status Banner when viewing saved or baseline */}
      {loads.length > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-mono-tabular text-muted border-y border-hairline py-2.5">
          <span>
            {viewMode === 'optimized'
              ? hasSavedSchedule
                ? t.app.sun.savedPlanActive
                : `${t.app.sun.afterLabel} · ${farm.solar_kw} kW`
              : t.app.sun.baselineActive}
          </span>
          {viewMode === 'baseline' && hasSavedSchedule && (
            <button
              type="button"
              onClick={() => setViewMode('optimized')}
              className="text-barn-blue underline underline-offset-4 cursor-pointer"
            >
              {t.app.sun.showOptimized}
            </button>
          )}
        </div>
      )}

      {saveFeedback && (
        <div
          role="status"
          className="border border-grass bg-milk-2 rounded-[2px] px-4 py-3 flex items-center gap-2 text-sm text-grass font-medium"
        >
          <CheckIcon className="w-4 h-4 shrink-0" />
          <span>{saveFeedback}</span>
        </div>
      )}

      {saveError && (
        <p role="alert" className="text-sm text-alert-red font-medium">
          {saveError}
        </p>
      )}

      {loads.length === 0 ? (
        <div className="border border-hairline bg-milk-2 rounded-[2px] p-6 space-y-4">
          <p className="text-sm text-muted">{t.app.sun.noLoads}</p>
          <Link
            to="/app/settings"
            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-sm font-medium"
          >
            {t.app.tabs.settings}
          </Link>
        </div>
      ) : (
        <>
          {/* 24-Hour Horizontal Solar & Machine Timeline (scrollable at 360px) */}
          <section className="border border-hairline bg-milk rounded-[2px] overflow-hidden">
            <div className="overflow-x-auto">
              <div dir="ltr" className="min-w-[820px]">
                {/* Solar Arc Curve Header */}
                <div className="grid grid-cols-12 border-b border-hairline bg-milk-2">
                  <div className="col-span-3 px-4 py-3 border-r border-hairline flex flex-col justify-between">
                    <span className="font-mono-tabular text-xs text-muted">
                      05:00 – 23:00
                    </span>
                    <span className="font-mono-tabular text-xs text-ink font-medium">
                      {farm.solar_kw} kW {t.app.sun.peakLabel}
                    </span>
                  </div>

                  <div className="col-span-9 relative">
                    <svg
                      viewBox={`0 0 ${solarCurve.width} ${solarCurve.height}`}
                      preserveAspectRatio="none"
                      className="w-full h-20 block"
                      aria-label="Solar generation curve 05:00 to 23:00"
                    >
                      <path d={solarCurve.areaD} fill="#E8C25A" fillOpacity="0.25" />
                      <path
                        d={solarCurve.lineD}
                        fill="none"
                        stroke="#E8C25A"
                        strokeWidth="2"
                      />
                      <line
                        x1="0"
                        y1={solarCurve.baselineY}
                        x2={solarCurve.width}
                        y2={solarCurve.baselineY}
                        stroke="#D6CFC0"
                        strokeWidth="1"
                      />
                      {/* Current time sun marker */}
                      <line
                        x1={solarCurve.sunX}
                        y1="0"
                        x2={solarCurve.sunX}
                        y2={solarCurve.baselineY}
                        stroke="#1F2A24"
                        strokeOpacity="0.35"
                        strokeDasharray="3 3"
                        strokeWidth="1"
                      />
                      <circle
                        cx={solarCurve.sunX}
                        cy={solarCurve.sunY}
                        r="5.5"
                        fill="#E8C25A"
                        stroke="#1F2A24"
                        strokeWidth="1.5"
                      />
                    </svg>

                    {/* Hour Labels */}
                    <div className="relative h-6 border-t border-hairline bg-milk">
                      {HOUR_TICKS.map((hr) => (
                        <span
                          key={hr}
                          style={{ left: `${toPct(hr)}%` }}
                          className="absolute top-1 -translate-x-1/2 font-mono-tabular text-[11px] text-muted"
                        >
                          {String(hr).padStart(2, '0')}:00
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Dedicated Outage Label Strip (when outages exist) */}
                {outages.length > 0 && (
                  <div className="grid grid-cols-12 border-b border-hairline bg-milk min-h-[26px]">
                    <div className="col-span-3 px-4 py-1 border-r border-hairline flex items-center">
                      <span className="font-mono-tabular text-[11px] text-alert-red">
                        {t.app.sun.loadSheddingLabel}
                      </span>
                    </div>
                    <div className="col-span-9 relative overflow-hidden">
                      {outages.map((out, idx) => {
                        const sPct = toPct(out.startHour);
                        const ePct = toPct(out.endHour);
                        const wPct = ePct - sPct;
                        if (wPct <= 0) return null;
                        return (
                          <div
                            key={`label-${out.startLabel}-${idx}`}
                            style={{ left: `${sPct}%` }}
                            className="absolute top-0 bottom-0 flex items-center px-1.5 bg-milk border-l border-alert-red text-[10px] font-mono-tabular text-alert-red font-medium whitespace-nowrap"
                          >
                            <PlugIcon className="w-3 h-3 shrink-0 me-1" />
                            <span>
                              {t.app.sun.loadSheddingLabel} {out.startLabel} {t.app.sun.toWord}{' '}
                              {out.endLabel}
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Machine Timeline Area with Outage Overlay Bands */}
                <div className="relative">
                  {/* Outage Overlay Bands spanning the machine track (right 9 of 12 cols) */}
                  <div className="grid grid-cols-12 absolute inset-0 pointer-events-none">
                    <div className="col-span-3" />
                    <div className="col-span-9 relative">
                      {HOUR_TICKS.map((hr) => (
                        <div
                          key={hr}
                          style={{ left: `${toPct(hr)}%` }}
                          className="absolute top-0 bottom-0 border-l border-hairline"
                        />
                      ))}

                      {outages.map((out, idx) => {
                        const sPct = toPct(out.startHour);
                        const ePct = toPct(out.endHour);
                        const wPct = ePct - sPct;
                        if (wPct <= 0) return null;
                        return (
                          <div
                            key={`${out.startLabel}-${idx}`}
                            style={{ left: `${sPct}%`, width: `${wPct}%` }}
                            className="absolute top-0 bottom-0 outage-hatch border-x border-alert-red z-10"
                          />
                        );
                      })}
                    </div>
                  </div>

                  {/* Machine Rows */}
                  <div className="divide-y divide-hairline relative z-20">
                    {machineBlocks.map((blk, rowIdx) => (
                      <div key={blk.id} className="grid grid-cols-12 min-h-[56px]">
                        <div className="col-span-3 px-4 py-2.5 border-r border-hairline bg-milk flex flex-col justify-center">
                          <span className="text-sm font-medium text-ink truncate">
                            {blk.name} · {blk.kw} kW
                          </span>
                          <span className="font-mono-tabular text-[11px] text-muted">
                            {blk.hours}h ·{' '}
                            {blk.flexible ? t.app.sun.canMove : t.app.settings.fixedOption}
                          </span>
                        </div>
                        <div className="col-span-9 relative">{renderBlock(blk, rowIdx)}</div>
                      </div>
                    ))}

                    {/* Chiller Pre-Cool Rows (drop in when optimized) */}
                    <AnimatePresence initial={false}>
                      {precoolBlocks.map((blk, pIdx) => (
                        <motion.div
                          key={blk.id}
                          initial={prefersReducedMotion ? false : { opacity: 0, y: -8 }}
                          animate={{ opacity: 1, y: 0 }}
                          exit={prefersReducedMotion ? undefined : { opacity: 0, y: -6 }}
                          transition={{
                            duration: prefersReducedMotion ? 0 : 0.4,
                            delay: prefersReducedMotion ? 0 : 0.15 + pIdx * 0.08,
                          }}
                          className="grid grid-cols-12 min-h-[52px] bg-milk-2"
                        >
                          <div className="col-span-3 px-4 py-2.5 border-r border-hairline flex flex-col justify-center">
                            <span className="text-sm font-medium text-barn-blue truncate">
                              {t.app.sun.precoolName} · {blk.kw} kW
                            </span>
                            <span className="font-mono-tabular text-[11px] text-muted">
                              {blk.hours}h
                            </span>
                          </div>
                          <div className="col-span-9 relative">
                            {renderBlock(blk, machineBlocks.length + pIdx)}
                          </div>
                        </motion.div>
                      ))}
                    </AnimatePresence>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Before -> After Count-Up Panel */}
          <section className="border border-hairline bg-milk-2 rounded-[2px] p-5 sm:p-6">
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-6">
              <div>
                <p className="text-xs text-muted mb-1">{t.app.sun.metrics.gridUnitsDay}</p>
                <p className="font-mono-tabular text-base sm:text-lg text-muted line-through">
                  {summaryMetrics.gridUnitsBefore.toFixed(1)} {t.app.sun.metrics.unitsSuffix}
                </p>
                <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-ink">
                  <CountUpVal
                    value={
                      viewMode === 'optimized'
                        ? summaryMetrics.gridUnitsAfter
                        : summaryMetrics.gridUnitsBefore
                    }
                    format={(n) => `${n.toFixed(1)} ${t.app.sun.metrics.unitsSuffix}`}
                  />
                </p>
              </div>

              <div>
                <p className="text-xs text-muted mb-1">{t.app.sun.metrics.rsSavedDay}</p>
                <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-grass">
                  <CountUpVal
                    value={viewMode === 'optimized' ? summaryMetrics.rsSavedDay : 0}
                    format={(n) => formatPKR(n)}
                  />
                </p>
              </div>

              <div>
                <p className="text-xs text-muted mb-1">{t.app.sun.metrics.rsSavedMonth}</p>
                <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-grass">
                  <CountUpVal
                    value={viewMode === 'optimized' ? summaryMetrics.rsSavedMonth : 0}
                    format={(n) => formatPKR(n)}
                  />
                </p>
              </div>

              <div>
                <p className="text-xs text-muted mb-1">{t.app.sun.metrics.litresProtected}</p>
                <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-barn-blue">
                  <CountUpVal
                    value={viewMode === 'optimized' ? summaryMetrics.litresProtected : 0}
                    format={(n) => formatLitres(n)}
                  />
                </p>
              </div>

              <div>
                <p className="text-xs text-muted mb-1">{t.app.sun.metrics.costPerLitre}</p>
                <p className="font-mono-tabular text-xs text-muted">
                  {t.app.sun.beforeLabel}: {formatPKR(summaryMetrics.costPerLitreBefore)}
                </p>
                <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-ink">
                  <CountUpVal
                    value={
                      viewMode === 'optimized'
                        ? summaryMetrics.costPerLitreAfter
                        : summaryMetrics.costPerLitreBefore
                    }
                    format={(n) => formatPKR(n)}
                  />
                </p>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
