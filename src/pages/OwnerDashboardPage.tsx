import { useMemo, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { MessageComposer } from '../components/MessageComposer';
import { OwnerBriefCard } from '../components/OwnerBriefCard';
import { useOwnerContext } from '../components/OwnerLayout';
import { BellIcon, TagIcon } from '../components/Pictograms';
import { SparkBar7 } from '../components/SparkBar7';
import { SunDayView } from '../components/SunDayView';
import { useLanguage } from '../context/LanguageContext';
import type { FarmBriefStats, ParsedRecord } from '../services/ai';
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
  eveningLitresToday,
  metrics as computeEnergyMetrics,
  optimize as optimizeEnergyDay,
} from '../services/energy';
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
  const activeSection = searchParams.get('tab') || 'today';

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
  const [herdSort, setHerdSort] = useState<HerdSort>('loss');
  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [alertError, setAlertError] = useState<string | null>(null);

  const today = new Date();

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
      return {
        animal,
        todayL,
        avg7L,
        series7,
        profit,
        onHold,
      };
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

  const monthlySolarLeak = useMemo(() => {
    if (!farm || loads.length === 0) return 0;
    const before = buildBaselinePlan(loads, farm.solar_kw, farm.load_shedding);
    const after = optimizeEnergyDay(loads, farm.solar_kw, farm.load_shedding);
    const energyMetrics = computeEnergyMetrics(
      before,
      after,
      farm.tariff_pkr,
      eveningLitresToday(records, today),
      litresToday(records, today),
    );
    return Math.max(0, energyMetrics.rsSavedMonth);
  }, [farm, loads, records]);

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
      openAlerts: alerts.length,
      animalsOnHold: animals.filter((a) => isOnMilkHold(a, today)).map((a) => a.name),
      losingAnimals: losingAnimals.slice(0, 5).map((item) => ({
        name: item.animal.name,
        rsPerDay: Math.round(Math.abs(item.profit)),
      })),
      solarSavingMonth: Math.round(monthlySolarLeak),
    };
  }, [farm, records, animals, alerts.length, losingAnimals, monthlySolarLeak]);

  if (!farm) return null;

  const handleResolveAlert = async (alert: FarmAlert) => {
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

  const renderAlertsList = (list: FarmAlert[]) => {
    if (list.length === 0) {
      return (
        <div className="border border-hairline bg-milk-2 rounded-[2px] p-6 text-sm text-muted">
          {t.app.alerts.empty}
        </div>
      );
    }

    return (
      <div className="border-t border-hairline">
        <AnimatePresence initial={false}>
          {list.map((alert) => {
            const animal = alert.animal_id ? animalMap.get(alert.animal_id) : undefined;
            const kindLabel = t.app.alerts.kinds[alert.kind] ?? alert.kind;
            return (
              <motion.div
                key={alert.id}
                initial={prefersReducedMotion ? false : { opacity: 0, y: -6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={prefersReducedMotion ? undefined : { opacity: 0, y: 6 }}
                transition={{ duration: 0.2 }}
                className="py-4 border-b border-hairline flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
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
                  <a
                    href={buildWhatsAppUrl(buildAlertUrduInstruction(alert, animal))}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 border border-hairline bg-milk-2 rounded-[2px] text-sm font-medium text-barn-blue hover:border-barn-blue transition-colors duration-200 whitespace-nowrap"
                  >
                    {t.app.alerts.tellMunshi}
                  </a>
                  <button
                    type="button"
                    onClick={() => void handleResolveAlert(alert)}
                    disabled={resolvingId === alert.id}
                    className="min-h-[44px] px-4 py-2 border border-ink bg-milk rounded-[2px] text-sm font-medium text-ink hover:bg-ink hover:text-milk transition-colors duration-200 cursor-pointer disabled:opacity-60 whitespace-nowrap"
                  >
                    {resolvingId === alert.id ? t.app.alerts.resolving : t.app.alerts.markResolved}
                  </button>
                </div>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
    );
  };

  const renderHerdTable = (rows: typeof sortedHerd) => {
    if (rows.length === 0) {
      return (
        <div className="border border-hairline bg-milk-2 rounded-[2px] p-6 space-y-3">
          <p className="text-sm text-muted">{t.app.herd.empty}</p>
          <Link
            to="/app/settings"
            className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors"
          >
            {t.app.tabs.settings}
          </Link>
        </div>
      );
    }

    return (
      <div className="border-t border-hairline">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-hairline text-xs font-mono-tabular text-muted">
              <th className="py-3 pe-2 sm:pe-4 font-normal">{t.app.herd.cols.tag}</th>
              <th className="py-3 pe-2 sm:pe-4 font-normal">{t.app.herd.cols.animal}</th>
              <th className="py-3 pe-4 font-normal hidden sm:table-cell">{t.app.herd.cols.breed}</th>
              <th className="py-3 pe-2 sm:pe-4 font-normal text-end">{t.app.herd.cols.today}</th>
              <th className="py-3 px-4 font-normal hidden md:table-cell">{t.app.herd.cols.sevenDay}</th>
              <th className="py-3 px-2 sm:px-4 font-normal text-end">{t.app.herd.cols.profitDay}</th>
              <th className="py-3 ps-2 sm:ps-4 font-normal">{t.app.herd.cols.status}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map(({ animal, todayL, series7, profit, onHold }) => {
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
                  <td className="py-3.5 pe-4 text-sm text-muted hidden sm:table-cell">
                    {animal.breed}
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
    );
  };

  if (activeSection === 'alerts') {
    return (
      <section className="space-y-6">
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <BellIcon className="w-5 h-5 text-alert-red" />
            <h1 className="text-display-sm font-medium">{t.app.alerts.heading}</h1>
          </div>
          <span className="font-mono-tabular text-sm text-muted">{alerts.length}</span>
        </div>
        {alertError && (
          <p className="text-sm text-alert-red font-medium" role="alert">
            {alertError}
          </p>
        )}
        {renderAlertsList(alerts)}
      </section>
    );
  }

  if (activeSection === 'herd') {
    return (
      <section className="space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <TagIcon className="w-5 h-5 text-barn-blue" />
            <h1 className="text-display-sm font-medium">{t.app.herd.heading}</h1>
            {farm.plan === 'free' && (
              <Link
                to="/app/billing"
                className="font-mono-tabular text-xs text-muted hover:text-ink underline underline-offset-4"
              >
                {animals.length} / 10 {t.app.herd.animalsUnit}
              </Link>
            )}
          </div>

          <div
            className="inline-flex border border-hairline rounded-[2px]"
            role="group"
            aria-label="Sort herd"
          >
            <button
              type="button"
              onClick={() => setHerdSort('loss')}
              className={`min-h-[44px] px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                herdSort === 'loss' ? 'bg-ink text-milk' : 'text-muted hover:text-ink'
              }`}
            >
              {t.app.herd.sortLoss}
            </button>
            <button
              type="button"
              onClick={() => setHerdSort('name')}
              className={`min-h-[44px] px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                herdSort === 'name' ? 'bg-ink text-milk' : 'text-muted hover:text-ink'
              }`}
            >
              {t.app.herd.sortName}
            </button>
          </div>
        </div>

        {renderHerdTable(sortedHerd)}
      </section>
    );
  }

  if (activeSection === 'sun') {
    return <SunDayView />;
  }

  const handleOwnerQuickLog = async (sourceText: string, parsed: ParsedRecord[]) => {
    const savedRows = await insertOwnerRecords(farm.id, sourceText, parsed);
    await refresh();
    return savedRows.length || parsed.length;
  };

  // Default: TODAY view (21:00 Owner Brief + Quick Log + Money Leak + Top Alerts + Herd Snapshot)
  return (
    <div className="space-y-12">
      {/* 21:00 Nightly Owner Brief */}
      <OwnerBriefCard farm={farm} stats={briefStats} onFarmUpdated={setFarmLocal} />

      {/* Owner Quick Log */}
      <section className="border border-hairline bg-milk rounded-[2px] p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-lg font-medium text-ink">{t.app.quickLog.heading}</h2>
          <p className="text-sm text-muted">{t.app.quickLog.subheading}</p>
        </div>
        <MessageComposer animals={animals} onSaveRecords={handleOwnerQuickLog} />
      </section>

      {/* a) Money Leak Banner & Breakdown Drawer */}
      <section className="border border-hairline bg-milk-2 rounded-[2px] p-5 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            {totalWeeklyLeak > 0 ? (
              <h1 className="text-display-sm font-medium text-ink">
                {t.app.leak.bannerPrefix}{' '}
                <span className="font-mono-tabular font-semibold text-alert-red">
                  {formatPKR(totalWeeklyLeak)}
                </span>{' '}
                {t.app.leak.bannerSuffix}
                {monthlySolarLeak > 0 && (
                  <>
                    {' '}
                    <span className="font-normal text-ink">
                      {t.app.leak.electricityJoin}{' '}
                      <span className="font-mono-tabular font-semibold text-barn-blue">
                        {formatPKR(monthlySolarLeak)}
                      </span>{' '}
                      {t.app.leak.electricitySuffix}
                    </span>
                  </>
                )}
              </h1>
            ) : monthlySolarLeak > 0 ? (
              <h1 className="text-display-sm font-medium text-ink">
                {t.app.leak.electricityOnlyPrefix}{' '}
                <span className="font-mono-tabular font-semibold text-barn-blue">
                  {formatPKR(monthlySolarLeak)}
                </span>{' '}
                {t.app.leak.electricityOnlySuffix}
              </h1>
            ) : (
              <h1 className="text-display-sm font-medium text-grass">
                {t.app.leak.noneFound}
              </h1>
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
          <div className="mt-6 pt-5 border-t border-hairline space-y-4">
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

            {monthlySolarLeak > 0 && (
              <div className="pt-3 border-t border-hairline flex flex-wrap items-center justify-between gap-4">
                <div>
                  <p className="font-medium text-ink">{t.app.leak.solarLineTitle}</p>
                  <Link
                    to="/app?tab=sun"
                    className="text-xs font-medium text-barn-blue underline underline-offset-4"
                  >
                    {t.app.leak.openSunTab}
                  </Link>
                </div>
                <span className="font-mono-tabular text-sm font-semibold text-barn-blue">
                  {formatPKR(monthlySolarLeak)}
                  {t.app.leak.perMonth}
                </span>
              </div>
            )}
          </div>
        )}
      </section>

      {/* b) Top Open Alerts */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-medium text-ink">{t.app.alerts.heading}</h2>
          {alerts.length > 3 && (
            <Link
              to="/app?tab=alerts"
              className="text-sm font-medium text-barn-blue hover:underline underline-offset-4"
            >
              {t.app.tabs.alerts} ({alerts.length})
            </Link>
          )}
        </div>
        {alertError && (
          <p className="text-sm text-alert-red font-medium" role="alert">
            {alertError}
          </p>
        )}
        {renderAlertsList(alerts.slice(0, 3))}
      </section>

      {/* c) Herd Snapshot (Sorted Losing Money First) */}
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
              to="/app?tab=herd"
              className="text-sm font-medium text-barn-blue hover:underline underline-offset-4 whitespace-nowrap"
            >
              {t.app.herd.viewAll}
            </Link>
          </div>
        </div>
        {renderHerdTable(sortedHerd.slice(0, 8))}
      </section>
    </div>
  );
}
