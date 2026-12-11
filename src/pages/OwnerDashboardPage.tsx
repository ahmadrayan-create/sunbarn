import { useMemo, useState } from 'react';
import { Link, Navigate, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { AiInsightCard } from '../components/AiInsightCard';
import { FarmMilkTrend30 } from '../components/FarmMilkTrend30';
import { FirstTimeGuide } from '../components/FirstTimeGuide';
import { MessageComposer } from '../components/MessageComposer';
import { OwnerBriefCard } from '../components/OwnerBriefCard';
import { useOwnerContext } from '../components/OwnerLayout';
import { BellIcon, SunIcon } from '../components/Pictograms';
import { SparkBar7 } from '../components/SparkBar7';
import { WeeklyReportModal } from '../components/WeeklyReportModal';
import { useLanguage } from '../context/LanguageContext';
import {
  getFarmInsight,
  type FarmBriefStats,
  type FarmInsightResult,
  type ParsedRecord,
} from '../services/ai';
import {
  animalLitresSeries7,
  animalLitresToday,
  dailyLitresAvg7,
  farmLitresAvg7,
  feedCostPerAnimalPerDay,
  formatLitres,
  formatPKR,
  isOnMilkHold,
  litresToday,
  profitPerDay,
  sellableRevenueToday,
  weeklyLeak,
} from '../services/calc';
import { insertOwnerRecords, resolveAlert } from '../services/db';
import {
  buildBaselinePlan,
  computeDieselSavings,
  eveningLitresToday,
  hydrateSavedSchedule,
  metrics as computeEnergyMetrics,
  optimize as optimizeEnergyDay,
  parseOutages,
  simulateBattery,
  solarKwAt,
} from '../services/energy';
import {
  computeBuyersLedger,
  computeVaccinationStatus,
  synthesizeOverdueVaccineAlerts,
} from '../services/farmOs';
import type { Animal, FarmAlert } from '../types/farm';
import { buildAlertUrduInstruction, buildWhatsAppUrl } from '../utils/whatsapp';

type HerdSort = 'loss' | 'name';

function formatAlertTime(iso: string, lang: 'en' | 'ur'): string {
  const date = new Date(iso);
  return date.toLocaleString(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatHoldDay(dateStr: string, lang: 'en' | 'ur'): string {
  const parsed = new Date(`${dateStr.slice(0, 10)}T12:00:00`);
  return parsed.toLocaleDateString(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

export function OwnerDashboardPage() {
  const { lang, t } = useLanguage();
  const prefersReducedMotion = useReducedMotion();
  const [searchParams] = useSearchParams();
  const legacyTab = searchParams.get('tab');

  const {
    farm,
    animals,
    records,
    alerts,
    loads,
    highlightedAnimalIds,
    refresh,
    setFarmLocal,
    removeAlertLocal,
  } = useOwnerContext();

  const [leakOpen, setLeakOpen] = useState(false);
  const [weeklyReportOpen, setWeeklyReportOpen] = useState(false);
  const [herdSort, setHerdSort] = useState<HerdSort>('loss');
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [alertError, setAlertError] = useState<string | null>(null);

  const [adviceMap, setAdviceMap] = useState<Record<string, FarmInsightResult>>({});
  const [adviceLoadingId, setAdviceLoadingId] = useState<string | null>(null);

  const today = new Date();
  const nowHour = today.getHours() + today.getMinutes() / 60;

  const animalMap = useMemo(() => {
    const map = new Map<string, Animal>();
    for (const a of animals) map.set(a.id, a);
    return map;
  }, [animals]);

  const feedPerAnimal = useMemo(
    () => feedCostPerAnimalPerDay(animals, records, today),
    [animals, records],
  );

  const enrichedHerd = useMemo(() => {
    if (!farm) return [];
    return animals.map((animal) => {
      const todayL = animalLitresToday(animal.id, records, today);
      const avg7L = dailyLitresAvg7(animal.id, records, today);
      const series7 = animalLitresSeries7(animal.id, records, today);
      const profit = profitPerDay(animal, farm, animals, records, today);
      const onHold = isOnMilkHold(animal, today);
      return { animal, todayL, avg7L, series7, profit, onHold };
    });
  }, [farm, animals, records]);

  const sortedHerd = useMemo(() => {
    const copy = [...enrichedHerd];
    if (herdSort === 'loss') {
      copy.sort((a, b) => a.profit - b.profit);
    } else {
      copy.sort((a, b) => a.animal.name.localeCompare(b.animal.name));
    }
    return copy;
  }, [enrichedHerd, herdSort]);

  const losingAnimals = useMemo(
    () => enrichedHerd.filter((item) => item.profit < 0).sort((a, b) => a.profit - b.profit),
    [enrichedHerd],
  );

  const totalWeeklyLeak = useMemo(() => {
    if (!farm) return 0;
    return weeklyLeak(farm, animals, records, today);
  }, [farm, animals, records]);

  const energyLeak = useMemo(() => {
    if (!farm || loads.length === 0) {
      return { gridMonth: 0, dieselMonth: 0, totalMonth: 0 };
    }
    const outages = parseOutages(farm.load_shedding);
    const before = buildBaselinePlan(loads, farm.solar_kw, farm.load_shedding);
    const hasSaved = Boolean(
      farm.schedule?.placements && farm.schedule.placements.length > 0,
    );
    const after = hasSaved
      ? hydrateSavedSchedule(farm.schedule!, loads, farm.solar_kw, farm.load_shedding)
      : optimizeEnergyDay(loads, farm.solar_kw, farm.load_shedding);
    const energyMetrics = computeEnergyMetrics(
      before,
      after,
      farm.tariff_pkr,
      eveningLitresToday(records, today),
      litresToday(records, today),
    );
    const batterySim = simulateBattery(
      after,
      farm.solar_kw,
      outages,
      farm.schedule?.energy?.battery_kwh ?? 10,
    );
    const diesel = computeDieselSavings(
      before,
      after,
      outages,
      batterySim,
      farm.schedule?.energy,
    );
    const gridMonth = Math.max(0, Math.round(energyMetrics.rsSavedMonth));
    const dieselMonth = Math.max(0, Math.round(diesel.dieselRsMonthAvoided));
    return {
      gridMonth,
      dieselMonth,
      totalMonth: gridMonth + dieselMonth,
    };
  }, [farm, loads, records]);

  const buyersLedger = useMemo(() => {
    if (!farm) return null;
    return computeBuyersLedger(farm, records, today);
  }, [farm, records]);

  const middlemanGapMonth = Math.round(buyersLedger?.monthlyMiddlemanGapPkr ?? 0);

  const vaccinations = useMemo(() => computeVaccinationStatus(records, today), [records]);
  const overdueVaccineAlerts = useMemo(
    () => (farm ? synthesizeOverdueVaccineAlerts(farm.id, vaccinations) : []),
    [farm, vaccinations],
  );

  const combinedAlerts = useMemo(
    () => [...alerts, ...overdueVaccineAlerts],
    [alerts, overdueVaccineAlerts],
  );

  const briefStats: FarmBriefStats = useMemo(() => {
    if (!farm) {
      return {
        litresToday: 0,
        litresAvg7: 0,
        sellableRevenueToday: 0,
        openAlerts: 0,
        animalsOnHold: [],
        losingAnimals: [],
        solarSavingMonth: 0,
      };
    }
    return {
      litresToday: Number(litresToday(records, today).toFixed(1)),
      litresAvg7: Number(farmLitresAvg7(records, today).toFixed(1)),
      sellableRevenueToday: Math.round(sellableRevenueToday(farm, animals, records, today)),
      openAlerts: combinedAlerts.length,
      animalsOnHold: animals.filter((a) => isOnMilkHold(a, today)).map((a) => a.name),
      losingAnimals: losingAnimals.slice(0, 5).map((item) => ({
        name: item.animal.name,
        rsPerDay: Math.round(Math.abs(item.profit)),
      })),
      solarSavingMonth: energyLeak.gridMonth,
    };
  }, [farm, records, animals, combinedAlerts.length, losingAnimals, energyLeak.gridMonth]);

  // Mini solar curve geometry for the compact Today strip (05:00..23:00)
  const miniSun = useMemo(() => {
    const solarKw = Number(farm?.solar_kw ?? 0);
    const maxKw = Math.max(1, solarKw);
    const width = 440;
    const height = 56;
    const base = 50;
    const peakH = 40;
    const span = 18;
    const pts: { x: number; y: number }[] = [];
    for (let h = 5; h <= 23; h += 0.5) {
      const x = ((h - 5) / span) * width;
      const kw = solarKwAt(h, solarKw);
      const y = base - (kw / maxKw) * peakH;
      pts.push({ x, y });
    }
    const lineD = pts
      .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
      .join(' ');
    const areaD = `${lineD} L ${width} ${base} L 0 ${base} Z`;
    const clampedNow = Math.max(5, Math.min(23, nowHour));
    const sunX = ((clampedNow - 5) / span) * width;
    const nowKw = solarKwAt(clampedNow, solarKw);
    const sunY = base - (nowKw / maxKw) * peakH;

    const outages = parseOutages(farm?.load_shedding);
    const nextOutage =
      outages.find((o) => o.endHour > nowHour) ?? outages[0] ?? null;

    return {
      width,
      height,
      base,
      lineD,
      areaD,
      sunX,
      sunY,
      nowKw,
      outages,
      nextOutage,
    };
  }, [farm?.solar_kw, farm?.load_shedding, nowHour]);

  if (legacyTab === 'herd') return <Navigate to="/app/herd" replace />;
  if (legacyTab === 'sun') return <Navigate to="/app/sun" replace />;
  if (legacyTab === 'alerts') return <Navigate to="/app/health" replace />;

  if (!farm) return null;

  const handleResolveAlert = async (alert: FarmAlert) => {
    if (alert.id.startsWith('vaccine-overdue-')) return;
    setAlertError(null);
    setResolvingId(alert.id);
    try {
      await resolveAlert(alert.id);
      removeAlertLocal(alert.id);
    } catch (err) {
      setAlertError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setResolvingId(null);
    }
  };

  const handleAskAlertAdvice = async (alert: FarmAlert, animal?: Animal) => {
    setAdviceLoadingId(alert.id);
    try {
      const recentRecords = animal
        ? records.filter((r) => r.animal_id === animal.id).slice(0, 6)
        : [];
      const res = await getFarmInsight(
        'alert_advice',
        {
          alert,
          animal: animal ?? null,
          animal_name: animal?.name ?? farm.name,
          reason: alert.reason,
          recentRecords,
        },
        lang,
      );
      setAdviceMap((prev) => ({ ...prev, [alert.id]: res }));
    } finally {
      setAdviceLoadingId(null);
    }
  };

  const handleOwnerQuickLog = async (sourceText: string, parsed: ParsedRecord[]) => {
    const savedRows = await insertOwnerRecords(farm.id, sourceText, parsed);
    await refresh();
    return savedRows.length || parsed.length;
  };

  return (
    <div className="space-y-10">
      <FirstTimeGuide />

      {/* Top Farm Header Ribbon with Weekly Report Action */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-2 border-b border-hairline">
        <div className="font-mono-tabular text-xs text-muted">
          <span>{farm.name} · {farm.district} · {animals.length} {t.app.herd.animalsUnit}</span>
        </div>
        <button
          type="button"
          onClick={() => setWeeklyReportOpen(true)}
          className="inline-flex items-center px-3.5 py-1.5 border border-ink bg-milk text-ink rounded-[2px] font-mono-tabular text-xs font-semibold hover:bg-butter-sun hover:border-ink transition-colors cursor-pointer"
        >
          <span>{t.app.money.weeklyReportBtn}</span>
        </button>
      </div>

      {/* 21:00 Nightly Owner Brief */}
      <OwnerBriefCard farm={farm} stats={briefStats} onFarmUpdated={setFarmLocal} />

      {/* Money Leak Banner & Breakdown */}
      <section className="border border-hairline bg-milk-2 rounded-[2px] p-5 sm:p-7 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="space-y-1">
            {totalWeeklyLeak > 0 ? (
              <h1 className="text-display-sm font-medium text-ink">
                {t.app.leak.bannerPrefix}{' '}
                <span className="font-mono-tabular font-semibold text-alert-red">
                  {formatPKR(totalWeeklyLeak)}
                </span>{' '}
                {t.app.leak.bannerSuffix}
                {energyLeak.totalMonth > 0 && (
                  <>
                    {' '}
                    <span className="font-normal text-ink">
                      {t.app.leak.electricityJoin}{' '}
                      <span className="font-mono-tabular font-semibold text-barn-blue">
                        {formatPKR(energyLeak.totalMonth)}
                      </span>{' '}
                      {t.app.leak.electricitySuffix}
                    </span>
                  </>
                )}
              </h1>
            ) : energyLeak.totalMonth > 0 ? (
              <h1 className="text-display-sm font-medium text-ink">
                {t.app.leak.electricityOnlyPrefix}{' '}
                <span className="font-mono-tabular font-semibold text-barn-blue">
                  {formatPKR(energyLeak.totalMonth)}
                </span>{' '}
                {t.app.leak.electricityOnlySuffix}
              </h1>
            ) : (
              <h1 className="text-display-sm font-medium text-grass">
                {t.app.leak.noneFound}
              </h1>
            )}

            {middlemanGapMonth > 0 && (
              <p className="text-sm text-ink">
                {t.app.leak.middlemanLineTitle}:{' '}
                <Link
                  to="/app/money"
                  className="font-mono-tabular font-semibold text-alert-red underline underline-offset-4"
                >
                  {formatPKR(middlemanGapMonth)}
                  {t.app.leak.perMonth}
                </Link>
              </p>
            )}
            {t.app.leak.paybackNote && (
              <p className="font-mono-tabular text-xs text-barn-blue font-medium">
                {t.app.leak.paybackNote}
              </p>
            )}
          </div>

          <button
            type="button"
            onClick={() => setLeakOpen((prev) => !prev)}
            className="min-h-[44px] px-4 py-2 border border-ink bg-milk rounded-[2px] text-sm font-medium text-ink hover:bg-ink hover:text-milk transition-colors duration-200 cursor-pointer whitespace-nowrap self-start sm:self-center"
          >
            {leakOpen ? t.app.leak.hideBreakdown : t.app.leak.viewBreakdown}
          </button>
        </div>

        {leakOpen && (
          <div className="pt-5 border-t border-hairline space-y-4">
            {losingAnimals.length === 0 ? (
              <p className="text-sm text-muted">{t.app.leak.noLosingAnimals}</p>
            ) : (
              <div className="divide-y divide-hairline">
                {losingAnimals.map(({ animal, avg7L, profit }) => (
                  <div
                    key={animal.id}
                    className="py-3 flex flex-wrap items-center justify-between gap-4"
                  >
                    <div>
                      <Link
                        to={`/app/animals/${animal.id}`}
                        className="font-medium text-ink hover:underline underline-offset-4"
                      >
                        {animal.name}
                      </Link>
                      <span className="ms-2 font-mono-tabular text-xs text-muted">
                        #{animal.tag} · {t.app.leak.avgLitres} {formatLitres(avg7L)} ·{' '}
                        {t.app.leak.feedCost} {formatPKR(feedPerAnimal)}
                      </span>
                    </div>
                    <div className="flex items-center gap-4 font-mono-tabular text-sm">
                      <span className="text-alert-red font-semibold">
                        {formatPKR(profit)}
                        {t.app.leak.perDay}
                      </span>
                      <span className="text-muted">
                        ({formatPKR(profit * 7)}
                        {t.app.leak.perWeek})
                      </span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            {energyLeak.gridMonth > 0 && (
              <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-ink">{t.app.leak.solarLineTitle}</p>
                  <Link
                    to="/app/sun"
                    className="text-xs font-medium text-barn-blue underline underline-offset-4"
                  >
                    {t.app.leak.openSunTab}
                  </Link>
                </div>
                <span className="font-mono-tabular text-sm font-semibold text-barn-blue">
                  {formatPKR(energyLeak.gridMonth)}
                  {t.app.leak.perMonth}
                </span>
              </div>
            )}

            {energyLeak.dieselMonth > 0 && (
              <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
                <p className="font-medium text-ink">{t.app.leak.dieselLineTitle}</p>
                <span className="font-mono-tabular text-sm font-semibold text-barn-blue">
                  {formatPKR(energyLeak.dieselMonth)}
                  {t.app.leak.perMonth}
                </span>
              </div>
            )}

            {middlemanGapMonth > 0 && (
              <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-ink">{t.app.leak.middlemanLineTitle}</p>
                  <Link
                    to="/app/money"
                    className="text-xs font-medium text-barn-blue underline underline-offset-4"
                  >
                    {t.app.leak.openMoneyTab}
                  </Link>
                </div>
                <span className="font-mono-tabular text-sm font-semibold text-alert-red">
                  {formatPKR(middlemanGapMonth)}
                  {t.app.leak.perMonth}
                </span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Compact "Today under the sun" strip linking to /app/sun */}
      <section className="border border-hairline bg-milk rounded-[2px] p-5 flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5 min-w-0">
          <div className="flex items-center gap-2 text-barn-blue">
            <SunIcon className="w-4 h-4 shrink-0" />
            <h2 className="text-base font-medium text-ink">{t.app.todaySun.title}</h2>
          </div>
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1 font-mono-tabular text-xs text-muted">
            <span>
              {miniSun.nowKw.toFixed(1)} kW {t.app.todaySun.solarNowLabel}
            </span>
            <span>·</span>
            {miniSun.nextOutage ? (
              <span className="text-alert-red">
                {t.app.todaySun.nextOutagePrefix}: {miniSun.nextOutage.startLabel}–
                {miniSun.nextOutage.endLabel}
              </span>
            ) : (
              <span>{t.app.todaySun.noOutageLeft}</span>
            )}
          </div>
        </div>

        <Link
          to="/app/sun"
          className="flex-1 max-w-md block border border-hairline bg-milk-2 rounded-[2px] px-3 py-2 hover:border-ink transition-colors"
          aria-label={t.app.todaySun.openCommandCenter}
        >
          <svg
            viewBox={`0 0 ${miniSun.width} ${miniSun.height}`}
            className="w-full h-12 block"
          >
            {miniSun.outages.map((o, idx) => {
              const s = Math.max(5, o.startHour);
              const e = Math.min(23, o.endHour);
              if (e <= s) return null;
              const x = ((s - 5) / 18) * miniSun.width;
              const w = ((e - s) / 18) * miniSun.width;
              return (
                <rect
                  key={idx}
                  x={x}
                  y="4"
                  width={w}
                  height={miniSun.base - 4}
                  fill="#B9472F"
                  fillOpacity="0.14"
                />
              );
            })}
            <path d={miniSun.areaD} fill="#E8C25A" fillOpacity="0.25" />
            <path d={miniSun.lineD} fill="none" stroke="#E8C25A" strokeWidth="2" />
            <line
              x1="0"
              y1={miniSun.base}
              x2={miniSun.width}
              y2={miniSun.base}
              stroke="#D6CFC0"
              strokeWidth="1"
            />
            <circle
              cx={miniSun.sunX}
              cy={miniSun.sunY}
              r="4.5"
              fill="#E8C25A"
              stroke="#1F2A24"
              strokeWidth="1.5"
            />
          </svg>
        </Link>

        <Link
          to="/app/sun"
          className="min-h-[44px] inline-flex items-center justify-center px-4 py-2 border border-ink bg-milk text-ink rounded-[2px] text-xs font-mono-tabular font-medium hover:bg-butter-sun transition-colors whitespace-nowrap shrink-0"
        >
          {t.app.todaySun.openCommandCenter}
        </Link>
      </section>

      {/* Owner Quick Log */}
      <section className="border border-hairline bg-milk rounded-[2px] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-medium text-ink">{t.app.quickLog.heading}</h2>
          <p className="text-sm text-muted">{t.app.quickLog.subheading}</p>
        </div>
        <MessageComposer animals={animals} onSaveRecords={handleOwnerQuickLog} />
      </section>

      {/* 30-Day Milk Trend (Morning & Evening stacked + 7-day average) */}
      <FarmMilkTrend30 records={records} />

      {/* Unresolved Alerts (including Overdue Vaccinations) */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <BellIcon className="w-4 h-4 text-alert-red" />
            <h2 className="text-xl font-medium text-ink">{t.app.alerts.heading}</h2>
          </div>
          <Link
            to="/app/health"
            className="text-sm font-medium text-barn-blue hover:underline underline-offset-4"
          >
            {t.app.tabs.health} ({combinedAlerts.length})
          </Link>
        </div>

        {alertError && (
          <p className="text-sm text-alert-red font-medium" role="alert">
            {alertError}
          </p>
        )}

        {combinedAlerts.length === 0 ? (
          <div className="border border-hairline bg-milk-2 rounded-[2px] p-6 text-sm text-muted">
            {t.app.alerts.empty}
          </div>
        ) : (
          <div className="border-t border-hairline">
            <AnimatePresence initial={false}>
              {combinedAlerts.slice(0, 5).map((alert) => {
                const animal = alert.animal_id ? animalMap.get(alert.animal_id) : undefined;
                const kindLabel = t.app.alerts.kinds[alert.kind] ?? alert.kind;
                const isSyntheticVaccine = alert.id.startsWith('vaccine-overdue-');
                const insight = adviceMap[alert.id] ?? null;

                return (
                  <motion.div
                    key={alert.id}
                    initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
                    transition={{ duration: 0.2 }}
                    className="py-4 border-b border-hairline space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                      <div className="space-y-1 min-w-0">
                        <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-muted">
                          <span className="text-alert-red font-medium">{kindLabel}</span>
                          <span aria-hidden="true">·</span>
                          <span>
                            {animal ? (
                              <Link
                                to={`/app/animals/${animal.id}`}
                                className="text-ink font-medium underline underline-offset-4"
                              >
                                {animal.name} (#{animal.tag})
                              </Link>
                            ) : (
                              t.app.alerts.farmWide
                            )}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{formatAlertTime(alert.created_at, lang)}</span>
                        </div>
                        <p className="text-base font-medium text-ink">{alert.reason}</p>
                        {alert.source_phrase && (
                          <p className="text-sm text-muted italic">“{alert.source_phrase}”</p>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 shrink-0 self-start sm:self-center">
                        <button
                          type="button"
                          onClick={() => void handleAskAlertAdvice(alert, animal)}
                          disabled={adviceLoadingId === alert.id}
                          className="min-h-[44px] px-3.5 py-2 border border-hairline bg-milk rounded-[2px] text-xs font-mono-tabular font-medium text-ink hover:border-ink cursor-pointer disabled:opacity-60 whitespace-nowrap"
                        >
                          {adviceLoadingId === alert.id
                            ? t.app.ai.loading
                            : t.app.ai.adviceBtn}
                        </button>
                        <a
                          href={buildWhatsAppUrl(buildAlertUrduInstruction(alert, animal))}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 border border-hairline bg-milk-2 rounded-[2px] text-sm font-medium text-barn-blue hover:border-barn-blue transition-colors duration-200 whitespace-nowrap"
                        >
                          {t.app.alerts.tellMunshi}
                        </a>
                        {isSyntheticVaccine ? (
                          <Link
                            to="/app/health"
                            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 border border-ink bg-milk rounded-[2px] text-sm font-medium text-ink hover:bg-ink hover:text-milk transition-colors duration-200 whitespace-nowrap"
                          >
                            {t.app.tabs.health}
                          </Link>
                        ) : (
                          <button
                            type="button"
                            onClick={() => void handleResolveAlert(alert)}
                            disabled={resolvingId === alert.id}
                            className="min-h-[44px] px-4 py-2 border border-ink bg-milk rounded-[2px] text-sm font-medium text-ink hover:bg-ink hover:text-milk transition-colors duration-200 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                          >
                            {resolvingId === alert.id
                              ? t.app.alerts.resolving
                              : t.app.alerts.markResolved}
                          </button>
                        )}
                      </div>
                    </div>

                    {(insight || adviceLoadingId === alert.id) && (
                      <AiInsightCard
                        insight={insight}
                        loading={adviceLoadingId === alert.id}
                        onClose={() =>
                          setAdviceMap((prev) => {
                            const next = { ...prev };
                            delete next[alert.id];
                            return next;
                          })
                        }
                      />
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        )}
      </section>

      {/* Herd Snapshot (Sorted Losing Money First) */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3">
            <h2 className="text-xl font-medium text-ink">{t.app.herd.snapshotHeading}</h2>
            {farm.plan === 'free' && (
              <Link
                to="/app/billing"
                className="font-mono-tabular text-xs text-muted hover:text-ink underline underline-offset-4"
              >
                {animals.length} / 10 {t.app.herd.animalsUnit}
              </Link>
            )}
          </div>
          <div className="flex items-center gap-4">
            <div
              className="inline-flex border border-hairline rounded-[2px]"
              role="group"
              aria-label="Sort herd snapshot"
            >
              <button
                type="button"
                onClick={() => setHerdSort('loss')}
                className={`min-h-[44px] px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  herdSort === 'loss' ? 'bg-ink text-milk' : 'text-muted hover:text-ink'
                }`}
              >
                {t.app.herd.sortLoss}
              </button>
              <button
                type="button"
                onClick={() => setHerdSort('name')}
                className={`min-h-[44px] px-3 py-1.5 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                  herdSort === 'name' ? 'bg-ink text-milk' : 'text-muted hover:text-ink'
                }`}
              >
                {t.app.herd.sortName}
              </button>
            </div>
            <Link
              to="/app/herd"
              className="text-sm font-medium text-barn-blue hover:underline underline-offset-4 whitespace-nowrap"
            >
              {t.app.herd.viewAll}
            </Link>
          </div>
        </div>

        <div className="border-t border-hairline">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline text-xs font-mono-tabular text-muted">
                <th className="py-3 pe-2 sm:pe-4 font-normal">{t.app.herd.cols.tag}</th>
                <th className="py-3 pe-2 sm:pe-4 font-normal">{t.app.herd.cols.animal}</th>
                <th className="py-3 pe-2 sm:pe-4 font-normal text-end">{t.app.herd.cols.today}</th>
                <th className="py-3 px-4 font-normal hidden md:table-cell">
                  {t.app.herd.cols.sevenDay}
                </th>
                <th className="py-3 px-2 sm:px-4 font-normal text-end">
                  {t.app.herd.cols.profitDay}
                </th>
                <th className="py-3 ps-2 sm:ps-4 font-normal">{t.app.herd.cols.status}</th>
              </tr>
            </thead>
            <tbody>
              {sortedHerd.slice(0, 6).map(({ animal, todayL, series7, profit, onHold }) => {
                const isLoss = profit < 0;
                const isHighlighted = highlightedAnimalIds.includes(animal.id);
                return (
                  <tr
                    key={animal.id}
                    className={`border-b border-hairline transition-colors duration-200 ${
                      isHighlighted ? 'bg-dawn' : 'hover:bg-milk-2'
                    }`}
                  >
                    <td className="py-3.5 pe-2 sm:pe-4 font-mono-tabular text-xs sm:text-sm text-muted whitespace-nowrap">
                      #{animal.tag}
                    </td>
                    <td className="py-3.5 pe-2 sm:pe-4 min-w-0">
                      <Link
                        to={`/app/animals/${animal.id}`}
                        className="block text-sm sm:text-base font-medium text-ink hover:underline underline-offset-4 truncate"
                      >
                        {animal.name}
                      </Link>
                      <span className="text-xs text-muted">
                        {t.app.herd.kinds[animal.kind]}
                      </span>
                    </td>
                    <td className="py-3.5 pe-2 sm:pe-4 font-mono-tabular text-xs sm:text-sm text-end whitespace-nowrap">
                      {formatLitres(todayL)}
                    </td>
                    <td className="py-3.5 px-4 hidden md:table-cell">
                      <SparkBar7
                        values={series7}
                        alert={isLoss || onHold}
                        label={`${animal.name} ${t.app.herd.cols.sevenDay}`}
                      />
                    </td>
                    <td
                      className={`py-3.5 px-2 sm:px-4 font-mono-tabular text-xs sm:text-sm font-medium text-end whitespace-nowrap ${
                        isLoss ? 'text-alert-red' : 'text-grass'
                      }`}
                    >
                      {formatPKR(profit)}
                    </td>
                    <td className="py-3.5 ps-2 sm:ps-4">
                      <div className="flex flex-col gap-0.5">
                        <span
                          className={`font-mono-tabular text-xs font-medium whitespace-nowrap ${
                            animal.status === 'sick'
                              ? 'text-alert-red'
                              : animal.status === 'dry'
                                ? 'text-muted'
                                : 'text-grass'
                          }`}
                        >
                          {t.app.herd.statuses[animal.status]}
                        </span>
                        {onHold && animal.milk_hold_until && (
                          <span className="font-mono-tabular text-[11px] text-alert-red">
                            {t.app.herd.holdUntil} {formatHoldDay(animal.milk_hold_until, lang)}
                          </span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* AI Weekly Farm Economics & Production Report */}
      <WeeklyReportModal
        open={weeklyReportOpen}
        onClose={() => setWeeklyReportOpen(false)}
        farm={farm}
        animals={animals}
        records={records}
        alerts={alerts}
        loads={loads}
      />
    </div>
  );
}
