import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useOwnerContext } from '../components/OwnerLayout';
import { SparkBar7 } from '../components/SparkBar7';
import { useLanguage } from '../context/LanguageContext';
import {
  animalLitresSeries7,
  costPerLitre,
  dailyLitresAvg7,
  feedCostPerAnimalPerDay,
  formatLitres,
  formatPKR,
  isOnMilkHold,
  profitPerDay,
} from '../services/calc';
import { upsertAnimal } from '../services/db';
import type { AnimalStatus } from '../types/farm';

export function AnimalDetailPage() {
  const { id } = useParams<{ id: string }>();
  const { lang, t } = useLanguage();
  const { farm, animals, records, upsertAnimalLocal } = useOwnerContext();

  const animal = animals.find((a) => a.id === id);

  const [status, setStatus] = useState<AnimalStatus>(animal?.status ?? 'milking');
  const [holdUntil, setHoldUntil] = useState<string>(
    animal?.milk_hold_until ? animal.milk_hold_until.slice(0, 10) : '',
  );
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState<string | null>(null);
  const [saveError, setSaveError] = useState<string | null>(null);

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

  if (!farm || !animal) {
    return (
      <div className="space-y-4">
        <Link
          to="/app?tab=herd"
          className="inline-block text-sm text-barn-blue underline underline-offset-4"
        >
          {t.app.animalDetail.backToHerd}
        </Link>
        <p className="text-base text-muted">{t.app.animalDetail.notFound}</p>
      </div>
    );
  }

  const today = new Date();
  const avg7 = dailyLitresAvg7(animal.id, records, today);
  const series7 = animalLitresSeries7(animal.id, records, today);
  const onHold = isOnMilkHold(animal, today);
  const milkRevenue = onHold ? 0 : avg7 * farm.milk_price_pkr;
  const feedShare = feedCostPerAnimalPerDay(animals, records, today);
  const netProfit = profitPerDay(animal, farm, animals, records, today);
  const farmCostLitre = costPerLitre(animals, records, today);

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
      });
      upsertAnimalLocal(updated);
      setSaveMessage(t.app.animalDetail.saved);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-10">
      <div>
        <Link
          to="/app?tab=herd"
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

          <div className="flex items-center gap-3">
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
          </div>
        </div>
      </div>

      {/* Profit Breakdown + Status Editor */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 border border-hairline bg-milk-2 rounded-[2px] p-6">
          <h2 className="text-lg font-medium mb-4">{t.app.animalDetail.profitBreakdown}</h2>
          <div className="divide-y divide-hairline font-mono-tabular text-sm">
            <div className="py-3 flex items-center justify-between">
              <span className="text-muted">{t.app.animalDetail.avgLitres7}</span>
              <span>{formatLitres(avg7)}</span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-muted">{t.app.animalDetail.milkRevenueDay}</span>
              <span>{formatPKR(milkRevenue)}</span>
            </div>
            <div className="py-3 flex items-center justify-between">
              <span className="text-muted">{t.app.animalDetail.feedCostDay}</span>
              <span>−{formatPKR(feedShare)}</span>
            </div>
            <div className="py-3 flex items-center justify-between text-base font-semibold">
              <span>{t.app.animalDetail.netProfitDay}</span>
              <span className={netProfit < 0 ? 'text-alert-red' : 'text-grass'}>
                {formatPKR(netProfit)}
              </span>
            </div>
            <div className="py-3 flex items-center justify-between text-xs text-muted">
              <span>{t.app.animalDetail.costPerLitreLabel}</span>
              <span>{formatPKR(farmCostLitre)}</span>
            </div>
          </div>
          {onHold && (
            <p className="mt-4 text-xs text-alert-red font-medium">
              {t.app.animalDetail.holdZeroNote}
            </p>
          )}
        </section>

        <section className="lg:col-span-5 border border-hairline bg-milk rounded-[2px] p-6">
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

      {/* 8-Day Records Timeline */}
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
