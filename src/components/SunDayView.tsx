import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AiInsightCard } from '../components/AiInsightCard';
import { useOwnerContext } from '../components/OwnerLayout';
import { CheckIcon, PlugIcon, SunIcon } from '../components/Pictograms';
import { useLanguage } from '../context/LanguageContext';
import { getFarmInsight, type FarmInsightResult } from '../services/ai';
import { formatLitres, formatPKR, litresToday } from '../services/calc';
import { deleteLoad, updateFarm, upsertLoad } from '../services/db';
import {
  buildBaselinePlan,
  computeDieselSavings,
  dailySolarKwh,
  eveningLitresToday,
  formatHoursToTime,
  hydrateSavedSchedule,
  metrics,
  optimize,
  parseOutages,
  serializeSchedule,
  simulateBattery,
  solarKwAt,
  WEATHER_FACTOR,
  type DayPlan,
  type ScheduledBlock,
  type WeatherCondition,
} from '../services/energy';
import type { LoadKind, LoadSheddingWindow } from '../types/farm';
import { buildWhatsAppUrl } from '../utils/whatsapp';

const TIMELINE_START = 5;
const TIMELINE_END = 23;
const TIMELINE_SPAN = TIMELINE_END - TIMELINE_START;
const HOUR_TICKS = [5, 7, 9, 11, 13, 15, 17, 19, 21, 23];
const LOAD_KINDS: LoadKind[] = ['chiller', 'pump', 'cutter', 'milking', 'fans', 'other'];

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
  const { lang, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const {
    farm,
    loads,
    records,
    setFarmLocal,
    upsertLoadLocal,
    removeLoadLocal,
  } = useOwnerContext();

  const hasSavedSchedule = Boolean(
    farm?.schedule &&
      Array.isArray(farm.schedule.placements) &&
      farm.schedule.placements.length > 0,
  );

  const [viewMode, setViewMode] = useState<'baseline' | 'optimized'>(
    hasSavedSchedule ? 'optimized' : 'baseline',
  );
  const [weather, setWeather] = useState<WeatherCondition>('sunny');
  const [saving, setSaving] = useState(false);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [aiExplain, setAiExplain] = useState<FarmInsightResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  // Inline outage + machine editors
  const [showEditors, setShowEditors] = useState(false);
  const [outageDraft, setOutageDraft] = useState<LoadSheddingWindow[]>(
    Array.isArray(farm?.load_shedding) ? farm.load_shedding : [],
  );
  const [machineName, setMachineName] = useState('');
  const [machineKind, setMachineKind] = useState<LoadKind>('pump');
  const [machineKw, setMachineKw] = useState('5');
  const [machineHours, setMachineHours] = useState('2');
  const [machineStart, setMachineStart] = useState('18:00');
  const [machineFlexible, setMachineFlexible] = useState(true);
  const [editorBusy, setEditorBusy] = useState(false);

  useEffect(() => {
    if (farm) {
      setOutageDraft(Array.isArray(farm.load_shedding) ? farm.load_shedding : []);
    }
    if (
      farm?.schedule &&
      Array.isArray(farm.schedule.placements) &&
      farm.schedule.placements.length > 0
    ) {
      setViewMode('optimized');
    }
  }, [farm?.id, farm?.schedule, farm?.load_shedding]);

  const today = new Date();
  const nowHour = today.getHours() + today.getMinutes() / 60;
  const weatherFactor = WEATHER_FACTOR[weather];

  const totalLitres = useMemo(() => litresToday(records, today), [records]);
  const eveningLitres = useMemo(() => eveningLitresToday(records, today), [records]);

  const outages = useMemo(() => parseOutages(farm?.load_shedding), [farm?.load_shedding]);

  const baselinePlan = useMemo(() => {
    if (!farm) return null;
    return buildBaselinePlan(loads, farm.solar_kw, farm.load_shedding, weatherFactor);
  }, [farm, loads, weatherFactor]);

  const optimizedPlan = useMemo(() => {
    if (!farm) return null;
    if (
      farm.schedule &&
      Array.isArray(farm.schedule.placements) &&
      farm.schedule.placements.length > 0
    ) {
      return hydrateSavedSchedule(
        farm.schedule,
        loads,
        farm.solar_kw,
        farm.load_shedding,
        weatherFactor,
      );
    }
    return optimize(loads, farm.solar_kw, farm.load_shedding, weatherFactor);
  }, [farm, loads, weatherFactor]);

  const freshOptimizedPlan = useMemo(() => {
    if (!farm) return null;
    return optimize(loads, farm.solar_kw, farm.load_shedding, weatherFactor);
  }, [farm, loads, weatherFactor]);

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

  const batteryCapacity = Math.max(0, Number(farm?.schedule?.energy?.battery_kwh ?? 10));

  const displayedPlan: DayPlan | null =
    viewMode === 'optimized' ? optimizedPlan : baselinePlan;

  const batterySim = useMemo(() => {
    if (!farm || !displayedPlan) return null;
    return simulateBattery(
      displayedPlan,
      farm.solar_kw,
      outages,
      batteryCapacity,
      weatherFactor,
    );
  }, [farm, displayedPlan, outages, batteryCapacity, weatherFactor]);

  const dieselSavings = useMemo(() => {
    if (!farm || !baselinePlan || !activeAfterPlan) return null;
    const afterBattery = simulateBattery(
      activeAfterPlan,
      farm.solar_kw,
      outages,
      batteryCapacity,
      weatherFactor,
    );
    return computeDieselSavings(
      baselinePlan,
      activeAfterPlan,
      outages,
      afterBattery,
      farm.schedule?.energy,
    );
  }, [farm, baselinePlan, activeAfterPlan, outages, batteryCapacity, weatherFactor]);

  const solarTodayKwh = useMemo(
    () => (farm ? dailySolarKwh(farm.solar_kw, weatherFactor) : 0),
    [farm, weatherFactor],
  );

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
      const kw = solarKwAt(h, Number(farm?.solar_kw || 0), weatherFactor);
      const y = baselineY - (kw / solarKw) * peakHeight;
      pts.push({ x, y });
    }

    const lineD = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaD = `${lineD} L ${width} ${baselineY} L 0 ${baselineY} Z`;

    const clampedNow = Math.max(TIMELINE_START, Math.min(TIMELINE_END, nowHour));
    const sunX = ((clampedNow - TIMELINE_START) / TIMELINE_SPAN) * width;
    const sunKw = solarKwAt(clampedNow, Number(farm?.solar_kw || 0), weatherFactor);
    const sunY = baselineY - (sunKw / solarKw) * peakHeight;

    return { lineD, areaD, sunX, sunY, width, height, baselineY };
  }, [farm?.solar_kw, nowHour, weatherFactor]);

  const munshiSolarText = useMemo(() => {
    if (!farm || !optimizedPlan) return '';
    const movedLines = optimizedPlan.blocks
      .filter((b) => b.flexible && !b.isPrecool)
      .map((b) => `• ${b.name}: ${formatHoursToTime(b.startHour)}–${formatHoursToTime(b.endHour)}`);
    const precoolLines = optimizedPlan.blocks
      .filter((b) => b.isPrecool)
      .map((b) => `• چلر پری کول: ${formatHoursToTime(b.startHour)}–${formatHoursToTime(b.endHour)}`);
    return [
      `${farm.name} · آج کا سولر شیڈول`,
      ...movedLines,
      ...precoolLines,
    ].join('\n');
  }, [farm, optimizedPlan]);

  if (
    !farm ||
    !baselinePlan ||
    !optimizedPlan ||
    !freshOptimizedPlan ||
    !summaryMetrics ||
    !displayedPlan ||
    !batterySim ||
    !dieselSavings
  ) {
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

  const precoolBlocks = displayedPlan.blocks.filter((b) => b.isPrecool);
  const machineBlocks = displayedPlan.blocks.filter((b) => !b.isPrecool);
  const gridUnitsAvoided = Math.max(
    0,
    summaryMetrics.gridUnitsBefore - summaryMetrics.gridUnitsAfter,
  );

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
      const payload = serializeSchedule(freshOptimizedPlan, farm.schedule);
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

  const handleExplainPlan = async () => {
    setAiLoading(true);
    try {
      const moved = optimizedPlan.blocks
        .filter((b) => b.flexible)
        .map((b) => ({
          name: b.name,
          newStart: formatHoursToTime(b.startHour),
        }));
      const res = await getFarmInsight(
        'solar_explain',
        {
          weather,
          solarTodayKwh: Math.round(solarTodayKwh),
          before: { gridKwh: baselinePlan.gridKwh },
          after: { gridKwh: (activeAfterPlan ?? optimizedPlan).gridKwh },
          moved,
          outages: farm.load_shedding,
          rsSavedMonth: Math.round(summaryMetrics.rsSavedMonth),
          dieselRsMonth: Math.round(dieselSavings.dieselRsMonthAvoided),
        },
        lang,
      );
      setAiExplain(res);
    } finally {
      setAiLoading(false);
    }
  };

  const handleSaveOutages = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = outageDraft
      .map((w) => ({ start: w.start.slice(0, 5), end: w.end.slice(0, 5) }))
      .filter((w) => w.start.length === 5 && w.end.length === 5 && w.start < w.end);
    setEditorBusy(true);
    setSaveError(null);
    try {
      const updated = await updateFarm(farm.id, { load_shedding: cleaned });
      setFarmLocal(updated);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setEditorBusy(false);
    }
  };

  const handleAddMachine = async (e: FormEvent) => {
    e.preventDefault();
    const kw = Number(machineKw);
    const hrs = Number(machineHours);
    if (!machineName.trim() || !Number.isFinite(kw) || kw <= 0 || !Number.isFinite(hrs) || hrs <= 0) {
      setSaveError(t.auth.errors.requiredFields);
      return;
    }
    setEditorBusy(true);
    setSaveError(null);
    try {
      const saved = await upsertLoad({
        farm_id: farm.id,
        name: machineName.trim(),
        kind: machineKind,
        kw,
        hours: hrs,
        flexible: machineFlexible,
        default_start: machineStart.slice(0, 5),
      });
      upsertLoadLocal(saved);
      setMachineName('');
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setEditorBusy(false);
    }
  };

  const handleDeleteMachine = async (loadId: string) => {
    setEditorBusy(true);
    try {
      await deleteLoad(loadId);
      removeLoadLocal(loadId);
    } finally {
      setEditorBusy(false);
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
      {/* Header + Optimize / Save / Explain / Send Controls */}
      <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-5">
        <div>
          <div className="flex items-center gap-2.5 text-barn-blue mb-1.5">
            <SunIcon className="w-5 h-5" />
            <span className="font-mono-tabular text-xs text-muted">
              {farm.solar_kw} kW · Rs {farm.tariff_pkr}/kWh · {batteryCapacity} kWh
            </span>
          </div>
          <h1 className="text-display-sm font-medium text-ink">{t.app.sun.heading}</h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">{t.app.sun.subheading}</p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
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
                className="min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-50 whitespace-nowrap"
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

          <button
            type="button"
            onClick={() => void handleExplainPlan()}
            disabled={aiLoading}
            className="min-h-[44px] px-4 py-2 border border-ink bg-milk text-ink rounded-[2px] font-mono-tabular text-xs font-medium hover:bg-butter-sun transition-colors cursor-pointer whitespace-nowrap"
          >
            {aiLoading ? t.app.ai.loading : t.app.ai.solarExplainBtn}
          </button>

          <a
            href={buildWhatsAppUrl(munshiSolarText)}
            target="_blank"
            rel="noopener noreferrer"
            className="min-h-[44px] inline-flex items-center px-4 py-2 border border-hairline bg-milk-2 text-barn-blue rounded-[2px] text-xs font-medium hover:border-barn-blue transition-colors whitespace-nowrap"
          >
            {t.app.sun.sendPlanBtn}
          </a>
        </div>
      </div>

      {/* Hero Command Center KPI Strip */}
      <section className="border border-hairline bg-milk-2 rounded-[2px] p-5 sm:p-6">
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-5">
          <div>
            <p className="text-xs text-muted mb-1">{t.app.sun.metrics.solarTodayKwh}</p>
            <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-ink">
              <CountUpVal
                value={solarTodayKwh}
                format={(n) => `${n.toFixed(1)} ${t.app.sun.metrics.unitsSuffix}`}
              />
            </p>
          </div>

          <div>
            <p className="text-xs text-muted mb-1">{t.app.sun.metrics.gridUnitsDay}</p>
            <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-barn-blue">
              <CountUpVal
                value={viewMode === 'optimized' ? gridUnitsAvoided : 0}
                format={(n) => `${n.toFixed(1)} ${t.app.sun.metrics.unitsSuffix}`}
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
            <p className="text-xs text-muted mb-1">{t.app.sun.metrics.dieselAvoidedMonth}</p>
            <p className="font-mono-tabular text-xl sm:text-2xl font-semibold text-grass">
              <CountUpVal
                value={viewMode === 'optimized' ? dieselSavings.dieselRsMonthAvoided : 0}
                format={(n) => formatPKR(n)}
              />
            </p>
            <p className="font-mono-tabular text-[11px] text-muted">
              {viewMode === 'optimized' ? dieselSavings.generatorHoursAvoided.toFixed(1) : '0'} h/day
            </p>
          </div>
        </div>
      </section>

      {/* Weather Selector + Mode Indicator + Edit Controls Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-3 py-2.5 border-y border-hairline">
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-mono-tabular text-xs text-muted me-1">
            {t.app.sun.weatherLabel}:
          </span>
          {(['sunny', 'hazy', 'cloudy'] as WeatherCondition[]).map((w) => (
            <button
              key={w}
              type="button"
              onClick={() => setWeather(w)}
              className={`min-h-[38px] px-3 py-1 border rounded-[2px] font-mono-tabular text-xs cursor-pointer transition-colors ${
                weather === w
                  ? 'border-ink bg-ink text-milk'
                  : 'border-hairline bg-milk text-ink hover:border-ink'
              }`}
            >
              {t.app.sun.weathers[w]}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 text-xs font-mono-tabular text-muted">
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
          <button
            type="button"
            onClick={() => setShowEditors((prev) => !prev)}
            className="min-h-[38px] px-3 py-1 border border-hairline bg-milk rounded-[2px] text-ink hover:border-ink cursor-pointer"
          >
            {showEditors ? t.app.sun.hideControlsToggle : t.app.sun.editControlsToggle}
          </button>
        </div>
      </div>

      {/* AI Solar Explanation */}
      {(aiExplain || aiLoading) && (
        <AiInsightCard
          insight={aiExplain}
          loading={aiLoading}
          onRetry={() => void handleExplainPlan()}
          onClose={() => setAiExplain(null)}
        />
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

      {/* Inline Load-Shedding & Machine Editors */}
      {showEditors && (
        <section className="border border-ink bg-milk-2 rounded-[2px] p-5 space-y-6">
          <form onSubmit={handleSaveOutages} className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-sm font-medium">{t.app.settings.outagesLabel}</h2>
              <button
                type="button"
                onClick={() =>
                  setOutageDraft((prev) => [...prev, { start: '13:00', end: '15:00' }])
                }
                className="min-h-[38px] px-3 py-1 border border-hairline bg-milk rounded-[2px] text-xs font-mono-tabular cursor-pointer"
              >
                + {t.app.settings.addOutage}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {outageDraft.map((win, idx) => (
                <div
                  key={idx}
                  className="flex items-center gap-2 p-2.5 border border-hairline bg-milk rounded-[2px]"
                >
                  <input
                    type="time"
                    value={win.start.slice(0, 5)}
                    onChange={(e) =>
                      setOutageDraft((prev) =>
                        prev.map((w, i) => (i === idx ? { ...w, start: e.target.value } : w)),
                      )
                    }
                    className="min-h-[38px] px-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-xs"
                  />
                  <span className="text-xs text-muted">–</span>
                  <input
                    type="time"
                    value={win.end.slice(0, 5)}
                    onChange={(e) =>
                      setOutageDraft((prev) =>
                        prev.map((w, i) => (i === idx ? { ...w, end: e.target.value } : w)),
                      )
                    }
                    className="min-h-[38px] px-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-xs"
                  />
                  <button
                    type="button"
                    onClick={() =>
                      setOutageDraft((prev) => prev.filter((_, i) => i !== idx))
                    }
                    className="min-h-[38px] px-2 text-xs font-mono-tabular text-alert-red cursor-pointer"
                  >
                    ×
                  </button>
                </div>
              ))}
            </div>
            <button
              type="submit"
              disabled={editorBusy}
              className="min-h-[40px] px-4 py-1.5 bg-ink text-milk rounded-[2px] text-xs font-medium cursor-pointer"
            >
              {t.app.settings.saveFarm}
            </button>
          </form>

          <form onSubmit={handleAddMachine} className="pt-4 border-t border-hairline space-y-3">
            <h2 className="text-sm font-medium">{t.app.settings.addMachineTitle}</h2>
            <div className="grid grid-cols-2 sm:grid-cols-6 gap-2.5">
              <input
                type="text"
                value={machineName}
                onChange={(e) => setMachineName(e.target.value)}
                placeholder={t.app.settings.machineName}
                className="col-span-2 min-h-[40px] px-2.5 bg-milk border border-hairline rounded-[2px] text-xs"
              />
              <select
                value={machineKind}
                onChange={(e) => setMachineKind(e.target.value as LoadKind)}
                className="min-h-[40px] px-2 bg-milk border border-hairline rounded-[2px] text-xs"
              >
                {LOAD_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {t.app.sun.kinds[k]}
                  </option>
                ))}
              </select>
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={machineKw}
                onChange={(e) => setMachineKw(e.target.value)}
                placeholder="kW"
                className="min-h-[40px] px-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-xs"
              />
              <input
                type="number"
                step="0.5"
                min="0.5"
                value={machineHours}
                onChange={(e) => setMachineHours(e.target.value)}
                placeholder="hrs"
                className="min-h-[40px] px-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-xs"
              />
              <input
                type="time"
                value={machineStart}
                onChange={(e) => setMachineStart(e.target.value)}
                className="min-h-[40px] px-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-xs"
              />
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <select
                value={machineFlexible ? 'true' : 'false'}
                onChange={(e) => setMachineFlexible(e.target.value === 'true')}
                className="min-h-[40px] px-2.5 bg-milk border border-hairline rounded-[2px] text-xs"
              >
                <option value="true">{t.app.settings.flexibleOption}</option>
                <option value="false">{t.app.settings.fixedOption}</option>
              </select>
              <button
                type="submit"
                disabled={editorBusy}
                className="min-h-[40px] px-4 py-1.5 bg-ink text-milk rounded-[2px] text-xs font-medium cursor-pointer"
              >
                {t.app.settings.addMachineBtn}
              </button>
            </div>
            {loads.length > 0 && (
              <div className="flex flex-wrap gap-2 pt-2">
                {loads.map((l) => (
                  <span
                    key={l.id}
                    className="inline-flex items-center gap-2 px-2.5 py-1 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-xs"
                  >
                    {l.name} ({l.kw}kW)
                    <button
                      type="button"
                      onClick={() => void handleDeleteMachine(l.id)}
                      className="text-alert-red cursor-pointer"
                      aria-label={`Delete ${l.name}`}
                    >
                      ×
                    </button>
                  </span>
                ))}
              </div>
            )}
          </form>
        </section>
      )}

      {loads.length === 0 ? (
        <div className="border border-hairline bg-milk-2 rounded-[2px] p-6 space-y-4">
          <p className="text-sm text-muted">{t.app.sun.noLoads}</p>
          <button
            type="button"
            onClick={() => setShowEditors(true)}
            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-sm font-medium cursor-pointer"
          >
            {t.app.sun.editControlsToggle}
          </button>
        </div>
      ) : (
        <>
          {/* 24-Hour Horizontal Solar, Battery & Machine Timeline */}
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
                      {(farm.solar_kw * weatherFactor).toFixed(1)} kW {t.app.sun.peakLabel}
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

                {/* Battery Charge/Discharge Band */}
                {batteryCapacity > 0 && (
                  <div className="grid grid-cols-12 border-b border-hairline bg-milk">
                    <div className="col-span-3 px-4 py-2 border-r border-hairline flex flex-col justify-center">
                      <span className="text-xs font-medium text-ink">
                        {t.app.sun.batteryLabel} · {batteryCapacity} kWh
                      </span>
                      <span className="font-mono-tabular text-[11px] text-muted">
                        {batterySim.runsOutAt
                          ? `${t.app.sun.batteryRunsOut} ${batterySim.runsOutAt}`
                          : `${t.app.sun.batteryLasts} (${batterySim.endSocKwh.toFixed(1)} kWh)`}
                      </span>
                    </div>
                    <div className="col-span-9 px-0 py-1.5 flex items-center">
                      <div className="w-full h-5 flex">
                        {batterySim.points
                          .filter(
                            (pt) => pt.hour >= TIMELINE_START && pt.hour < TIMELINE_END,
                          )
                          .map((pt, i) => {
                            const ratio = batteryCapacity > 0 ? pt.socKwh / batteryCapacity : 0;
                            const fill =
                              pt.inOutage && pt.socKwh > 0
                                ? '#2C4A6B'
                                : ratio > 0.6
                                  ? '#3E7D4F'
                                  : ratio > 0.1
                                    ? '#E8C25A'
                                    : '#EDE7DA';
                            return (
                              <div
                                key={i}
                                title={`${formatHoursToTime(pt.hour)}: ${pt.socKwh.toFixed(1)} / ${batteryCapacity} kWh`}
                                style={{ backgroundColor: fill, flex: 1 }}
                                className="h-full border-r border-milk/40"
                              />
                            );
                          })}
                      </div>
                    </div>
                  </div>
                )}

                {/* Dedicated Outage Label Strip */}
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

          {/* Before -> After Cost Breakdown + 30-Day Savings Estimate */}
          <section className="border border-hairline bg-milk-2 rounded-[2px] p-5 sm:p-6 space-y-5">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-6">
              <div>
                <p className="text-xs text-muted mb-1">{t.app.sun.metrics.gridUnitsDay}</p>
                <p className="font-mono-tabular text-sm text-muted line-through">
                  {summaryMetrics.gridUnitsBefore.toFixed(1)} {t.app.sun.metrics.unitsSuffix}
                </p>
                <p className="font-mono-tabular text-xl font-semibold text-ink">
                  {viewMode === 'optimized'
                    ? summaryMetrics.gridUnitsAfter.toFixed(1)
                    : summaryMetrics.gridUnitsBefore.toFixed(1)}{' '}
                  {t.app.sun.metrics.unitsSuffix}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted mb-1">{t.app.sun.metrics.rsSavedDay}</p>
                <p className="font-mono-tabular text-xl font-semibold text-grass">
                  {formatPKR(viewMode === 'optimized' ? summaryMetrics.rsSavedDay : 0)}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted mb-1">{t.app.sun.metrics.costPerLitre}</p>
                <p className="font-mono-tabular text-xs text-muted">
                  {t.app.sun.beforeLabel}: {formatPKR(summaryMetrics.costPerLitreBefore)}
                </p>
                <p className="font-mono-tabular text-xl font-semibold text-ink">
                  {formatPKR(
                    viewMode === 'optimized'
                      ? summaryMetrics.costPerLitreAfter
                      : summaryMetrics.costPerLitreBefore,
                  )}
                </p>
              </div>

              <div>
                <p className="text-xs text-muted mb-1">{t.app.sun.metrics.genHoursAvoided}</p>
                <p className="font-mono-tabular text-xl font-semibold text-barn-blue">
                  {viewMode === 'optimized'
                    ? dieselSavings.generatorHoursAvoided.toFixed(1)
                    : '0.0'}{' '}
                  h / day
                </p>
              </div>
            </div>

            {/* Rs saved over 30 days (estimate) */}
            <div className="border border-grass/30 bg-grass/5 rounded-[2px] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <p className="text-xs uppercase tracking-wider font-mono-tabular text-grass font-semibold">
                  {lang === 'ur' ? '30 دنوں کی تخمینی بچت' : 'Rs saved over 30 days (estimate)'}
                </p>
                <p className="font-display text-2xl sm:text-3xl font-medium text-grass mt-0.5">
                  {formatPKR(viewMode === 'optimized' ? summaryMetrics.rsSavedMonth : 0)}
                </p>
                <p className="text-xs font-mono-tabular text-muted mt-1">
                  {lang === 'ur'
                    ? `سولر شفٹنگ اور جنریٹر کی بچت (${(farm.solar_kw * weatherFactor).toFixed(1)} kW پیک اور Rs ${farm.tariff_pkr}/kWh ٹیرف پر)`
                    : `Solar load-shifting + diesel avoidance (${(farm.solar_kw * weatherFactor).toFixed(1)} kW peak · Rs ${farm.tariff_pkr}/kWh tariff)`}
                </p>
              </div>
              <div className="text-right font-mono-tabular text-xs text-muted">
                <span className="block font-semibold text-ink text-sm">
                  ~{formatPKR(viewMode === 'optimized' ? summaryMetrics.rsSavedDay : 0)} / day
                </span>
                <span>{farm.solar_kw} kW solar installed</span>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
}
