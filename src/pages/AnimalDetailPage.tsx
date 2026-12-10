import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { AiInsightCard } from '../components/AiInsightCard';
import { useOwnerContext } from '../components/OwnerLayout';
import { SparkBar7 } from '../components/SparkBar7';
import { useLanguage } from '../context/LanguageContext';
import { getFarmInsight, type FarmInsightResult } from '../services/ai';
import {
  animalLitresSeries7,
  costPerLitre,
  dailyLitresAvg7,
  feedCostPerAnimalPerDay,
  formatLitres,
  formatPKR,
  isOnMilkHold,
  profitPerDay,
  toLocalDateKey,
} from '../services/calc';
import { insertOwnerRecords, upsertAnimal } from '../services/db';
import {
  addDaysToDateKey,
  animalMilkSeries,
  animalMilkSeries14,
  computeAnimalBreedingSummary,
} from '../services/farmOs';
import type { AnimalMeta, AnimalStatus, BreedingEvent } from '../types/farm';

function formatShortDate(dateKey: string, lang: 'en' | 'ur'): string {
  const dt = new Date(`${dateKey.slice(0, 10)}T12:00:00`);
  return dt.toLocaleDateString(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  });
}

export function AnimalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { lang, t } = useLanguage();
  const {
    farm,
    animals,
    records,
    upsertAnimalLocal,
    appendRecordsLocal,
  } = useOwnerContext();

  const animal = animals.find((a) => a.id === id);

  const [status, setStatus] = useState<AnimalStatus>(animal?.status ?? 'milking');
  const [chartDays, setChartDays] = useState<7 | 14 | 30>(14);
  const [holdUntil, setHoldUntil] = useState<string>(
    animal?.milk_hold_until ? animal.milk_hold_until.slice(0, 10) : '',
  );
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

  const [breedingBusy, setBreedingBusy] = useState(false);
  const [breedingNote, setBreedingNote] = useState<string | null>(null);

  const [aiReview, setAiReview] = useState<FarmInsightResult | null>(null);
  const [aiLoading, setAiLoading] = useState(false);

  useEffect(() => {
    if (animal) {
      setStatus(animal.status);
      setHoldUntil(animal.milk_hold_until ? animal.milk_hold_until.slice(0, 10) : '');
    }
  }, [animal]);

  const animalRecords = useMemo(() => {
    if (!animal) return [];
    return records.filter((r) => r.animal_id === animal.id);
  }, [animal, records]);

  const today = new Date();
  const todayKey = toLocalDateKey(today);

  const milkSeries = useMemo(
    () => (animal ? animalMilkSeries(animal.id, records, chartDays, today) : []),
    [animal, records, chartDays],
  );

  const breeding = useMemo(
    () => (animal ? computeAnimalBreedingSummary(animal, records, today) : null),
    [animal, records],
  );

  if (!farm || !animal || !breeding) {
    return (
      <div className="space-y-4">
        <Link
          to="/app/herd"
          className="inline-block text-sm text-barn-blue underline underline-offset-4"
        >
          {t.app.animalDetail.backToHerd}
        </Link>
        <p className="text-base text-muted">{t.app.animalDetail.notFound}</p>
      </div>
    );
  }

  const avg7 = dailyLitresAvg7(animal.id, records, today);
  const series7 = animalLitresSeries7(animal.id, records, today);
  const onHold = isOnMilkHold(animal, today);
  const milkRevenue = onHold ? 0 : avg7 * farm.milk_price_pkr;
  const feedShare = feedCostPerAnimalPerDay(animals, records, today);
  const netProfit = profitPerDay(animal, farm, animals, records, today);
  const farmCostLitre = costPerLitre(animals, records, today);

  const maxBarLitres = Math.max(
    10,
    ...milkSeries.map((d) => Math.max(d.morning, d.evening)),
  );

  const formatCountdown = (days: number | null) => {
    if (days === null) return null;
    if (days === 0) return t.app.animalDetail.todayWord;
    if (days > 0) return `${t.app.animalDetail.inDaysPrefix} ${days}d`;
    return `${Math.abs(days)} ${t.app.animalDetail.daysAgoSuffix}`;
  };

  const handleSaveStatus = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveMessage(null);
    setSaving(true);
    try {
      const updated = await upsertAnimal({
        id: animal.id,
        farm_id: farm.id,
        tag: animal.tag,
        name: animal.name,
        breed: animal.breed,
        kind: animal.kind,
        status,
        milk_hold_until: holdUntil || null,
        meta: animal.meta ?? null,
      });
      upsertAnimalLocal(updated);
      setSaveMessage(t.app.animalDetail.saved);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setSaving(false);
    }
  };

  const handleBreedingAction = async (event: BreedingEvent) => {
    setBreedingBusy(true);
    setBreedingNote(null);
    setSaveError(null);

    const gestationDays = animal.kind === 'buffalo' ? 310 : 283;
    const prevMeta: AnimalMeta = { ...(animal.meta ?? {}) };
    let nextMeta: AnimalMeta = { ...prevMeta };
    let label = 'Heat observed';
    let nextDue: string | undefined;

    if (event === 'heat') {
      nextMeta = { ...prevMeta, last_heat: todayKey };
      label = 'Heat observed';
    } else if (event === 'insemination') {
      nextMeta = { ...prevMeta, stage: 'inseminated', inseminated_on: todayKey };
      label = 'Insemination logged';
    } else if (event === 'pregnancy_confirmed') {
      const baseDate = prevMeta.inseminated_on ?? breeding.inseminatedOn ?? todayKey;
      nextDue = addDaysToDateKey(baseDate, gestationDays);
      nextMeta = { ...prevMeta, stage: 'pregnant', due_date: nextDue };
      label = 'Pregnancy confirmed';
    } else if (event === 'calving') {
      nextMeta = {
        ...prevMeta,
        stage: 'milking',
        last_calving: todayKey,
        lactation: (prevMeta.lactation ?? 1) + 1,
        due_date: undefined,
        inseminated_on: undefined,
      };
      label = 'Calving logged';
    }

    try {
      const [insertedRows, updatedAnimal] = await Promise.all([
        insertOwnerRecords(farm.id, `${animal.name} ${label}`, [
          {
            type: 'breeding',
            animal_id: animal.id,
            animal_name: animal.name,
            litres: null,
            session: null,
            symptom: null,
            medicine: null,
            withdrawal_days: null,
            item: label,
            quantity: null,
            unit: null,
            amount_pkr: null,
            assumption: null,
            matched_phrase: label,
            extra: {
              event,
              ...(nextDue ? { due_date: nextDue } : {}),
            },
          },
        ]),
        upsertAnimal({
          id: animal.id,
          farm_id: farm.id,
          tag: animal.tag,
          name: animal.name,
          breed: animal.breed,
          kind: animal.kind,
          status: event === 'calving' ? 'milking' : animal.status,
          milk_hold_until: animal.milk_hold_until,
          meta: nextMeta,
        }),
      ]);
      appendRecordsLocal(insertedRows);
      upsertAnimalLocal(updatedAnimal);
      setBreedingNote(t.app.animalDetail.breedingSaved);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setBreedingBusy(false);
    }
  };

  const handleRunAiReview = async () => {
    setAiLoading(true);
    try {
      const healthRecs = animalRecords.filter(
        (r) => r.type === 'health' || r.type === 'treatment',
      );
      const res = await getFarmInsight(
        'animal_review',
        {
          animal,
          animal_name: animal.name,
          litres14: milkSeries,
          profitPerDay: Math.round(netProfit),
          health: healthRecs.slice(0, 6),
          breeding,
        },
        lang,
      );
      setAiReview(res);
    } finally {
      setAiLoading(false);
    }
  };

  return (
    <div className="space-y-10">
      <div>
        <Link
          to="/app/herd"
          className="inline-block text-sm font-medium text-barn-blue hover:underline underline-offset-4 mb-4"
        >
          {t.app.animalDetail.backToHerd}
        </Link>

        <div className="flex flex-wrap items-baseline justify-between gap-4 pb-6 border-b border-hairline">
          <div>
            <span className="font-mono-tabular text-xs text-muted">
              #{animal.tag} · {t.app.herd.kinds[animal.kind]} · {animal.breed}
            </span>
            <h1 className="text-display-md font-medium mt-1">{animal.name}</h1>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <SparkBar7 values={series7} alert={netProfit < 0 || onHold} />
            <span
              className={`font-mono-tabular text-xs font-medium ${
                animal.status === 'sick'
                  ? 'text-alert-red'
                  : animal.status === 'dry'
                    ? 'text-muted'
                    : 'text-grass'
              }`}
            >
              {t.app.herd.statuses[animal.status]}
            </span>
            <button
              type="button"
              onClick={() => void handleRunAiReview()}
              disabled={aiLoading}
              className="min-h-[44px] px-4 py-2 border border-ink bg-milk text-ink rounded-[2px] font-mono-tabular text-xs font-medium hover:bg-butter-sun transition-colors cursor-pointer disabled:opacity-60"
            >
              {aiLoading ? t.app.ai.loading : t.app.ai.reviewBtn}
            </button>
          </div>
        </div>
      </div>

      {/* Milk-hold prominent alert banner */}
      {onHold && animal.milk_hold_until && (
        <div
          role="status"
          className="border border-alert-red bg-dawn rounded-[2px] px-4 py-3 text-sm text-alert-red font-medium"
        >
          {animal.name} {t.composer.milkHoldWarningBefore}{' '}
          <span className="font-mono-tabular font-semibold">
            {formatShortDate(animal.milk_hold_until, lang)}
          </span>
          {t.composer.milkHoldWarningAfter}
        </div>
      )}

      {/* AI Review Card */}
      {(aiReview || aiLoading) && (
        <AiInsightCard
          insight={aiReview}
          loading={aiLoading}
          onRetry={() => void handleRunAiReview()}
          onClose={() => setAiReview(null)}
        />
      )}

      {/* Morning vs Evening Milk Chart with 7 / 14 / 30 Days Switcher (Pure SVG) */}
      <section className="border border-hairline bg-milk rounded-[2px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-3">
            <h2 className="text-lg font-medium">{t.app.animalDetail.milkChartTitle}</h2>
            {/* 7 / 14 / 30 day range switcher */}
            <div className="inline-flex border border-hairline bg-milk-2 p-0.5 rounded-[2px] font-mono-tabular text-xs">
              {([7, 14, 30] as const).map((d) => (
                <button
                  key={d}
                  type="button"
                  onClick={() => setChartDays(d)}
                  className={`px-2.5 py-1 rounded-[2px] font-medium transition-colors cursor-pointer ${
                    chartDays === d
                      ? 'bg-ink text-milk shadow-xs'
                      : 'text-ink hover:text-barn-blue'
                  }`}
                >
                  {d}d
                </button>
              ))}
            </div>
          </div>
          <div className="flex items-center gap-4 text-xs font-mono-tabular text-muted">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 bg-barn-blue inline-block rounded-[1px]" />
              {t.app.animalDetail.morningLegend}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 bg-butter-sun inline-block rounded-[1px]" />
              {t.app.animalDetail.eveningLegend}
            </span>
          </div>
        </div>

        <div className="overflow-x-auto">
          <svg
            viewBox="0 0 760 170"
            className="w-full min-w-[560px] h-44 block"
            role="img"
            aria-label={`${chartDays}-day milk yield chart for ${animal.name}`}
          >
            <line x1="28" y1="136" x2="750" y2="136" stroke="#D6CFC0" strokeWidth="1" />
            <line
              x1="28"
              y1="76"
              x2="750"
              y2="76"
              stroke="#D6CFC0"
              strokeDasharray="3 3"
              strokeWidth="1"
            />
            <text x="4" y="139" fontSize="10" fill="#6C6F68" fontFamily="IBM Plex Mono, monospace">
              0
            </text>
            <text x="4" y="79" fontSize="10" fill="#6C6F68" fontFamily="IBM Plex Mono, monospace">
              {Math.round(maxBarLitres / 2)}
            </text>
            <text x="4" y="22" fontSize="10" fill="#6C6F68" fontFamily="IBM Plex Mono, monospace">
              {Math.round(maxBarLitres)}
            </text>

            {milkSeries.map((pt, idx) => {
              const totalW = 710;
              const slotW = totalW / chartDays;
              const groupX = 36 + idx * slotW;
              const barW = Math.max(3.5, Math.min(14, slotW * 0.38));
              const chartH = 118;
              const mH = (pt.morning / maxBarLitres) * chartH;
              const eH = (pt.evening / maxBarLitres) * chartH;
              const shouldShowLabel =
                chartDays === 7 ? true : chartDays === 14 ? idx % 2 === 0 : idx % 5 === 0;

              return (
                <g key={pt.dateKey}>
                  <rect
                    x={groupX}
                    y={136 - mH}
                    width={barW}
                    height={Math.max(1, mH)}
                    fill="#2C4A6B"
                  >
                    <title>{`${pt.label} AM: ${pt.morning} L`}</title>
                  </rect>
                  <rect
                    x={groupX + barW + 2}
                    y={136 - eH}
                    width={barW}
                    height={Math.max(1, eH)}
                    fill="#E8C25A"
                  >
                    <title>{`${pt.label} PM: ${pt.evening} L`}</title>
                  </rect>
                  {shouldShowLabel && (
                    <text
                      x={groupX + barW}
                      y="156"
                      textAnchor="middle"
                      fontSize="9"
                      fill="#6C6F68"
                      fontFamily="IBM Plex Mono, monospace"
                    >
                      {pt.label}
                    </text>
                  )}
                </g>
              );
            })}
          </svg>
        </div>
      </section>

      {/* Breeding Card + Profit Breakdown + Status Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Breeding Card */}
        <section className="lg:col-span-6 border border-hairline bg-milk-2 rounded-[2px] p-6 space-y-4">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-lg font-medium">{t.app.animalDetail.breedingTitle}</h2>
            <span className="font-mono-tabular text-xs px-2 py-0.5 border border-ink bg-milk text-ink rounded-[2px]">
              {t.app.herd.stages[breeding.stage]}
            </span>
          </div>

          <div className="divide-y divide-hairline font-mono-tabular text-sm">
            {breeding.lactation !== null && (
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-muted">{t.app.animalDetail.lactationLabel}</span>
                <span>#{breeding.lactation}</span>
              </div>
            )}
            {breeding.lastCalving && (
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-muted">{t.app.animalDetail.lastCalvingLabel}</span>
                <span>{formatShortDate(breeding.lastCalving, lang)}</span>
              </div>
            )}
            {breeding.heatExpected && (
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-muted">{t.app.animalDetail.heatExpectedLabel}</span>
                <span className="text-barn-blue font-medium">
                  {formatShortDate(breeding.heatExpected, lang)} (
                  {formatCountdown(breeding.daysUntilHeat)})
                </span>
              </div>
            )}
            {breeding.pregnancyCheckDue && (
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-muted">{t.app.animalDetail.pregCheckDueLabel}</span>
                <span className="text-barn-blue font-medium">
                  {formatShortDate(breeding.pregnancyCheckDue, lang)} (
                  {formatCountdown(breeding.daysUntilPregCheck)})
                </span>
              </div>
            )}
            {breeding.dueDate && (
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-muted">{t.app.animalDetail.dueDateLabel}</span>
                <span className="text-grass font-semibold">
                  {formatShortDate(breeding.dueDate, lang)} (
                  {formatCountdown(breeding.daysUntilDue)})
                </span>
              </div>
            )}
            {breeding.dryOffDate && (
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-muted">{t.app.animalDetail.dryOffDateLabel}</span>
                <span>
                  {formatShortDate(breeding.dryOffDate, lang)} (
                  {formatCountdown(breeding.daysUntilDryOff)})
                </span>
              </div>
            )}
          </div>

          {breedingNote && (
            <p role="status" className="text-sm text-grass font-medium">
              {breedingNote}
            </p>
          )}

          <div className="grid grid-cols-2 gap-2 pt-2">
            <button
              type="button"
              disabled={breedingBusy}
              onClick={() => void handleBreedingAction('heat')}
              className="min-h-[44px] px-3 py-2 border border-hairline bg-milk rounded-[2px] text-xs font-medium text-ink hover:border-ink cursor-pointer disabled:opacity-50"
            >
              {t.app.animalDetail.logHeatBtn}
            </button>
            <button
              type="button"
              disabled={breedingBusy}
              onClick={() => void handleBreedingAction('insemination')}
              className="min-h-[44px] px-3 py-2 border border-hairline bg-milk rounded-[2px] text-xs font-medium text-ink hover:border-ink cursor-pointer disabled:opacity-50"
            >
              {t.app.animalDetail.logInsemBtn}
            </button>
            <button
              type="button"
              disabled={breedingBusy}
              onClick={() => void handleBreedingAction('pregnancy_confirmed')}
              className="min-h-[44px] px-3 py-2 border border-hairline bg-milk rounded-[2px] text-xs font-medium text-ink hover:border-ink cursor-pointer disabled:opacity-50"
            >
              {t.app.animalDetail.confirmPregBtn}
            </button>
            <button
              type="button"
              disabled={breedingBusy}
              onClick={() => void handleBreedingAction('calving')}
              className="min-h-[44px] px-3 py-2 border border-ink bg-ink text-milk rounded-[2px] text-xs font-medium hover:bg-barn-blue cursor-pointer disabled:opacity-50"
            >
              {t.app.animalDetail.logCalvingBtn}
            </button>
          </div>
        </section>

        {/* Profit Breakdown + Status Editor stacked */}
        <div className="lg:col-span-6 space-y-6">
          <section className="border border-hairline bg-milk-2 rounded-[2px] p-6">
            <h2 className="text-lg font-medium mb-4">{t.app.animalDetail.profitBreakdown}</h2>
            <div className="divide-y divide-hairline font-mono-tabular text-sm">
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-muted">{t.app.animalDetail.avgLitres7}</span>
                <span>{formatLitres(avg7)}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-muted">{t.app.animalDetail.milkRevenueDay}</span>
                <span>{formatPKR(milkRevenue)}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between">
                <span className="text-muted">{t.app.animalDetail.feedCostDay}</span>
                <span>−{formatPKR(feedShare)}</span>
              </div>
              <div className="py-2.5 flex items-center justify-between text-base font-semibold">
                <span>{t.app.animalDetail.netProfitDay}</span>
                <span className={netProfit < 0 ? 'text-alert-red' : 'text-grass'}>
                  {formatPKR(netProfit)}
                </span>
              </div>
              <div className="py-2.5 flex items-center justify-between text-xs text-muted">
                <span>{t.app.animalDetail.costPerLitreLabel}</span>
                <span>{formatPKR(farmCostLitre)}</span>
              </div>
            </div>
            {onHold && (
              <p className="mt-3 text-xs text-alert-red font-medium">
                {t.app.animalDetail.holdZeroNote}
              </p>
            )}
          </section>

          <section className="border border-hairline bg-milk rounded-[2px] p-6">
            <h2 className="text-lg font-medium mb-4">{t.app.animalDetail.editStatusHeading}</h2>
            <form onSubmit={handleSaveStatus} className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  {t.app.animalDetail.statusLabel}
                </label>
                <div className="grid grid-cols-3 gap-2">
                  {(['milking', 'dry', 'sick'] as AnimalStatus[]).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      onClick={() => setStatus(opt)}
                      className={`min-h-[44px] px-3 py-2 border rounded-[2px] text-xs font-mono-tabular cursor-pointer transition-colors ${
                        status === opt
                          ? 'border-ink bg-ink text-milk'
                          : 'border-hairline text-ink hover:border-ink'
                      }`}
                    >
                      {t.app.herd.statuses[opt]}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label htmlFor="animal-hold-date" className="block text-sm font-medium mb-1.5">
                  {t.app.animalDetail.holdDateLabel}
                </label>
                <div className="flex items-center gap-2">
                  <input
                    id="animal-hold-date"
                    type="date"
                    value={holdUntil}
                    onChange={(e) => setHoldUntil(e.target.value)}
                    className="flex-1 min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm focus:outline-none focus:border-ink"
                  />
                  {holdUntil && (
                    <button
                      type="button"
                      onClick={() => setHoldUntil('')}
                      className="min-h-[44px] px-3 py-2 border border-hairline rounded-[2px] text-xs text-muted hover:text-ink cursor-pointer whitespace-nowrap"
                    >
                      {t.app.animalDetail.clearHold}
                    </button>
                  )}
                </div>
              </div>

              {saveError && (
                <p className="text-sm text-alert-red font-medium" role="alert">
                  {saveError}
                </p>
              )}
              {saveMessage && (
                <p className="text-sm text-grass font-medium" role="status">
                  {saveMessage}
                </p>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full min-h-[44px] px-4 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-60"
              >
                {saving ? t.app.animalDetail.saving : t.app.animalDetail.saveChanges}
              </button>
            </form>
          </section>
        </div>
      </div>

      {/* Health, Breeding & Milk Ledger */}
      <section className="space-y-4">
        <h2 className="text-xl font-medium">{t.app.animalDetail.timelineHeading}</h2>
        {animalRecords.length === 0 ? (
          <div className="border border-hairline bg-milk-2 rounded-[2px] p-6 space-y-3">
            <p className="text-sm text-muted">{t.app.animalDetail.noRecords}</p>
            <Link
              to="/app"
              className="inline-flex items-center min-h-[44px] text-sm font-medium text-barn-blue underline underline-offset-4"
            >
              {t.app.tabs.today}
            </Link>
          </div>
        ) : (
          <div className="border-t border-hairline divide-y divide-hairline">
            {animalRecords.map((rec) => {
              const dt = new Date(rec.created_at).toLocaleString(
                lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB',
                { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' },
              );
              const sessionLabel =
                rec.session === 'morning'
                  ? t.composer.morning
                  : rec.session === 'evening'
                    ? t.composer.evening
                    : null;
              return (
                <div
                  key={rec.id}
                  className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div>
                    <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-muted">
                      <span className="text-ink font-medium">{t.composer.types[rec.type]}</span>
                      {sessionLabel && <span>· {sessionLabel}</span>}
                      <span>· {dt}</span>
                    </div>
                    <p className="text-sm text-ink mt-1">
                      {rec.type === 'milk' && `${formatLitres(Number(rec.litres ?? 0))}`}
                      {rec.type === 'health' && (rec.symptom || t.composer.types.health)}
                      {rec.type === 'treatment' &&
                        `${rec.medicine ?? t.composer.types.treatment}${
                          rec.withdrawal_days
                            ? ` (${t.composer.milkHoldDaysPrefix} ${rec.withdrawal_days} ${t.composer.milkHoldDaysSuffix})`
                            : ''
                        }`}
                      {(rec.type === 'feed' || rec.type === 'expense') &&
                        `${rec.item ?? t.composer.types[rec.type]}${
                          rec.amount_pkr ? ` · ${formatPKR(rec.amount_pkr)}` : ''
                        }`}
                      {rec.type === 'sale' &&
                        `${rec.litres ? `${formatLitres(Number(rec.litres))} · ` : ''}${
                          rec.item ?? t.composer.types.sale
                        }${rec.amount_pkr ? ` · ${formatPKR(rec.amount_pkr)}` : ''}`}
                      {(rec.type === 'payment' ||
                        rec.type === 'vaccination' ||
                        rec.type === 'breeding') &&
                        `${rec.item ?? t.composer.types[rec.type]}${
                          rec.amount_pkr ? ` · ${formatPKR(rec.amount_pkr)}` : ''
                        }`}
                    </p>
                    {(rec.matched_phrase || rec.source_text) && (
                      <p className="text-xs text-muted italic mt-0.5">
                        “{rec.matched_phrase || rec.source_text}”
                      </p>
                    )}
                  </div>

                  {rec.amount_pkr !== null && rec.amount_pkr !== undefined && (
                    <span className="font-mono-tabular text-sm text-ink">
                      {formatPKR(rec.amount_pkr)}
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
