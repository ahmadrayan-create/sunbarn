import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { AiInsightCard } from '../components/AiInsightCard';
import { useOwnerContext } from '../components/OwnerLayout';
import { BellIcon } from '../components/Pictograms';
import { useLanguage } from '../context/LanguageContext';
import { getFarmInsight, type FarmInsightResult } from '../services/ai';
import { isOnMilkHold } from '../services/calc';
import { insertOwnerRecords, resolveAlert, upsertAnimal } from '../services/db';
import {
  computeVaccinationStatus,
  synthesizeOverdueVaccineAlerts,
  upcomingBreedingCalendar,
} from '../services/farmOs';
import type { Animal, FarmAlert } from '../types/farm';
import { buildAlertUrduInstruction, buildWhatsAppUrl } from '../utils/whatsapp';

function formatShortDate(dateKey: string, lang: 'en' | 'ur'): string {
  const dt = new Date(`${dateKey.slice(0, 10)}T12:00:00`);
  return dt.toLocaleDateString(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', {
    day: '2-digit',
    month: 'short',
  });
}

export function HealthPage() {
  const { lang, t } = useLanguage();
  const {
    farm,
    animals,
    records,
    alerts,
    refresh,
    removeAlertLocal,
    upsertAnimalLocal,
    appendRecordsLocal,
  } = useOwnerContext();

  const [markingVaccine, setMarkingVaccine] = useState<string | null>(null);
  const [vaccineMsg, setVaccineMsg] = useState<string | null>(null);

  const [clearingHoldId, setClearingHoldId] = useState<string | null>(null);

  const [watchAnimalId, setWatchAnimalId] = useState<string>('');
  const [watchBusy, setWatchBusy] = useState<string | null>(null);
  const [watchMsg, setWatchMsg] = useState<string | null>(null);

  const [resolvingId, setResolvingId] = useState<string | null>(null);
  const [healthError, setHealthError] = useState<string | null>(null);

  const [adviceMap, setAdviceMap] = useState<Record<string, FarmInsightResult>>({});
  const [adviceLoadingId, setAdviceLoadingId] = useState<string | null>(null);

  const today = new Date();

  const animalMap = useMemo(() => {
    const map = new Map<string, Animal>();
    for (const a of animals) map.set(a.id, a);
    return map;
  }, [animals]);

  const vaccinations = useMemo(() => computeVaccinationStatus(records, today), [records]);
  const overdueVaccineAlerts = useMemo(
    () => (farm ? synthesizeOverdueVaccineAlerts(farm.id, vaccinations) : []),
    [farm, vaccinations],
  );
  const combinedAlerts = useMemo(
    () => [...alerts, ...overdueVaccineAlerts],
    [alerts, overdueVaccineAlerts],
  );

  const heldAnimals = useMemo(
    () => animals.filter((a) => isOnMilkHold(a, today)),
    [animals],
  );

  const breedingCalendar = useMemo(
    () => upcomingBreedingCalendar(animals, records, 30, today),
    [animals, records],
  );

  if (!farm) return null;

  const selectedWatchAnimal =
    animals.find((a) => a.id === watchAnimalId) ?? animals[0] ?? null;

  const handleMarkVaccineDone = async (vaccine: string, intervalDays: number) => {
    setMarkingVaccine(vaccine);
    setVaccineMsg(null);
    setHealthError(null);
    try {
      const inserted = await insertOwnerRecords(
        farm.id,
        `${vaccine} herd vaccination done`,
        [
          {
            type: 'vaccination',
            animal_id: null,
            animal_name: null,
            litres: null,
            session: null,
            symptom: null,
            medicine: vaccine,
            withdrawal_days: null,
            item: `${vaccine} vaccine (herd)`,
            quantity: null,
            unit: null,
            amount_pkr: null,
            assumption: null,
            matched_phrase: `${vaccine} done`,
            extra: {
              vaccine,
              interval_days: intervalDays,
              scope: 'herd',
            },
          },
        ],
      );
      appendRecordsLocal(inserted);
      setVaccineMsg(`${vaccine}: ${t.app.health.vaccineMarked}`);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setMarkingVaccine(null);
    }
  };

  const handleClearHold = async (animal: Animal) => {
    setClearingHoldId(animal.id);
    setHealthError(null);
    try {
      const updated = await upsertAnimal({
        id: animal.id,
        farm_id: farm.id,
        tag: animal.tag,
        name: animal.name,
        breed: animal.breed,
        kind: animal.kind,
        status: animal.status === 'sick' ? 'milking' : animal.status,
        milk_hold_until: null,
        meta: animal.meta ?? null,
      });
      upsertAnimalLocal(updated);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setClearingHoldId(null);
    }
  };

  const handleReportSymptom = async (symptom: string) => {
    if (!selectedWatchAnimal) return;
    setWatchBusy(symptom);
    setWatchMsg(null);
    setHealthError(null);
    try {
      await insertOwnerRecords(
        farm.id,
        `${selectedWatchAnimal.name}: ${symptom}`,
        [
          {
            type: 'health',
            animal_id: selectedWatchAnimal.id,
            animal_name: selectedWatchAnimal.name,
            litres: null,
            session: null,
            symptom,
            medicine: null,
            withdrawal_days: null,
            item: null,
            quantity: null,
            unit: null,
            amount_pkr: null,
            assumption: null,
            matched_phrase: `${selectedWatchAnimal.name} ${symptom}`,
          },
        ],
      );
      await refresh();
      setWatchMsg(`${selectedWatchAnimal.name}: ${t.app.health.diseaseReported}`);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setWatchBusy(null);
    }
  };

  const handleResolveAlert = async (alert: FarmAlert) => {
    if (alert.id.startsWith('vaccine-overdue-')) return;
    setResolvingId(alert.id);
    setHealthError(null);
    try {
      await resolveAlert(alert.id);
      removeAlertLocal(alert.id);
    } catch (err) {
      setHealthError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setResolvingId(null);
    }
  };

  const handleAskAdvice = async (alert: FarmAlert, animal?: Animal) => {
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

  return (
    <div className="space-y-12">
      <div>
        <div className="flex items-center gap-2.5 text-alert-red mb-1.5">
          <BellIcon className="w-5 h-5" />
          <span className="font-mono-tabular text-xs text-muted">
            {combinedAlerts.length} {t.app.metrics.openAlerts}
          </span>
        </div>
        <h1 className="text-display-sm font-medium">{t.app.health.heading}</h1>
        <p className="text-sm text-muted mt-1 max-w-2xl">{t.app.health.subheading}</p>
      </div>

      {healthError && (
        <p role="alert" className="text-sm text-alert-red font-medium">
          {healthError}
        </p>
      )}

      {/* a) Vaccination Schedule */}
      <section className="space-y-4">
        <h2 className="text-xl font-medium">{t.app.health.vaccinesTitle}</h2>
        {vaccineMsg && (
          <p role="status" className="text-sm text-grass font-medium">
            {vaccineMsg}
          </p>
        )}

        <div className="border-t border-hairline divide-y divide-hairline">
          {vaccinations.map((v) => {
            const statusText =
              v.status === 'overdue'
                ? t.app.health.statusOverdue
                : v.status === 'due_soon'
                  ? t.app.health.statusDueSoon
                  : t.app.health.statusOk;
            const statusColor =
              v.status === 'overdue'
                ? 'border-alert-red bg-dawn text-alert-red'
                : v.status === 'due_soon'
                  ? 'border-butter-sun bg-butter-sun text-ink'
                  : 'border-grass bg-milk text-grass';

            return (
              <div
                key={v.vaccine}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2.5">
                    <span className="font-medium text-base text-ink">{v.vaccine}</span>
                    <span
                      className={`font-mono-tabular text-xs px-2 py-0.5 border rounded-[2px] font-medium ${statusColor}`}
                    >
                      {statusText}
                      {v.daysRemaining !== null && (
                        <>
                          {' · '}
                          {v.daysRemaining < 0
                            ? `${Math.abs(v.daysRemaining)}d ${t.app.health.overdueBy}`
                            : `${t.app.health.dueIn} ${v.daysRemaining}d`}
                        </>
                      )}
                    </span>
                  </div>
                  <p className="font-mono-tabular text-xs text-muted">
                    {v.lastDateKey
                      ? `${t.app.health.lastGivenLabel}: ${formatShortDate(v.lastDateKey, lang)} · ${t.app.health.nextDueLabel}: ${formatShortDate(v.nextDueKey!, lang)}`
                      : t.app.health.notLoggedYet}
                  </p>
                </div>

                <button
                  type="button"
                  disabled={markingVaccine === v.vaccine}
                  onClick={() => void handleMarkVaccineDone(v.vaccine, v.intervalDays)}
                  className="min-h-[44px] px-4 py-2 border border-ink bg-milk rounded-[2px] text-xs font-medium text-ink hover:bg-ink hover:text-milk transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap self-start sm:self-center"
                >
                  {markingVaccine === v.vaccine
                    ? t.app.health.markingDone
                    : t.app.health.markDoneBtn}
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* b) Treatments & Milk Holds + c) 30-day Breeding Calendar */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-5 border border-hairline bg-milk-2 rounded-[2px] p-6 space-y-4">
          <h2 className="text-lg font-medium">{t.app.health.holdsTitle}</h2>
          {heldAnimals.length === 0 ? (
            <p className="text-sm text-muted">{t.app.health.noHolds}</p>
          ) : (
            <div className="divide-y divide-hairline">
              {heldAnimals.map((a) => (
                <div key={a.id} className="py-3 flex items-center justify-between gap-3">
                  <div>
                    <Link
                      to={`/app/animals/${a.id}`}
                      className="font-medium text-ink hover:underline underline-offset-4"
                    >
                      {a.name} (#{a.tag})
                    </Link>
                    {a.milk_hold_until && (
                      <p className="font-mono-tabular text-xs text-alert-red">
                        {t.app.herd.holdUntil} {formatShortDate(a.milk_hold_until, lang)}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    disabled={clearingHoldId === a.id}
                    onClick={() => void handleClearHold(a)}
                    className="min-h-[40px] px-3 py-1.5 border border-hairline bg-milk rounded-[2px] text-xs font-mono-tabular text-ink hover:border-ink cursor-pointer"
                  >
                    {t.app.health.clearHoldBtn}
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="lg:col-span-7 border border-hairline bg-milk rounded-[2px] p-6 space-y-4">
          <h2 className="text-lg font-medium">{t.app.health.breedingCalTitle}</h2>
          {breedingCalendar.length === 0 ? (
            <p className="text-sm text-muted">{t.app.health.noBreedingEvents}</p>
          ) : (
            <div className="divide-y divide-hairline">
              {breedingCalendar.map((ev) => (
                <div
                  key={ev.id}
                  className="py-3 flex flex-wrap items-center justify-between gap-3"
                >
                  <div>
                    <Link
                      to={`/app/animals/${ev.animal.id}`}
                      className="font-medium text-ink hover:underline underline-offset-4"
                    >
                      {ev.animal.name} (#{ev.animal.tag})
                    </Link>
                    <p className="text-xs text-muted">
                      {t.app.health.calKinds[ev.kind]}
                    </p>
                  </div>
                  <div className="font-mono-tabular text-xs text-barn-blue font-medium">
                    {formatShortDate(ev.dateKey, lang)} ·{' '}
                    {ev.daysFromNow === 0
                      ? t.app.animalDetail.todayWord
                      : ev.daysFromNow > 0
                        ? `${t.app.animalDetail.inDaysPrefix} ${ev.daysFromNow}d`
                        : `${Math.abs(ev.daysFromNow)} ${t.app.animalDetail.daysAgoSuffix}`}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* d) Quick Disease Watch */}
      <section className="border border-hairline bg-milk-2 rounded-[2px] p-5 sm:p-6 space-y-4">
        <h2 className="text-lg font-medium">{t.app.health.diseaseWatchTitle}</h2>
        <div className="flex flex-col sm:flex-row sm:items-end gap-4">
          <div className="flex-1 max-w-xs">
            <label htmlFor="watch-animal" className="block text-xs font-medium mb-1">
              {t.app.health.pickAnimalLabel}
            </label>
            <select
              id="watch-animal"
              value={selectedWatchAnimal?.id ?? ''}
              onChange={(e) => setWatchAnimalId(e.target.value)}
              className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm"
            >
              {animals.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name} (#{a.tag})
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap gap-2">
            {[
              { symptom: 'suspected lumpy skin nodules', label: t.app.health.reportLumpy },
              { symptom: 'mastitis / swollen udder', label: t.app.health.reportMastitis },
              { symptom: 'high fever', label: t.app.health.reportFever },
            ].map((btn) => (
              <button
                key={btn.symptom}
                type="button"
                disabled={!selectedWatchAnimal || watchBusy !== null}
                onClick={() => void handleReportSymptom(btn.symptom)}
                className="min-h-[44px] px-4 py-2 border border-alert-red bg-milk text-alert-red rounded-[2px] text-xs font-medium hover:bg-alert-red hover:text-milk transition-colors cursor-pointer disabled:opacity-50"
              >
                {watchBusy === btn.symptom ? t.app.animalDetail.saving : btn.label}
              </button>
            ))}
          </div>
        </div>
        {watchMsg && (
          <p role="status" className="text-sm text-grass font-medium">
            {watchMsg}
          </p>
        )}
      </section>

      {/* e) Open Alerts + AI Advice */}
      <section className="space-y-4">
        <div className="flex items-center justify-between gap-4">
          <h2 className="text-xl font-medium">{t.app.alerts.heading}</h2>
          <span className="font-mono-tabular text-sm text-muted">
            {combinedAlerts.length}
          </span>
        </div>

        {combinedAlerts.length === 0 ? (
          <div className="border border-hairline bg-milk-2 rounded-[2px] p-6 text-sm text-muted">
            {t.app.alerts.empty}
          </div>
        ) : (
          <div className="border-t border-hairline divide-y divide-hairline">
            {combinedAlerts.map((alert) => {
              const animal = alert.animal_id ? animalMap.get(alert.animal_id) : undefined;
              const isSyntheticVaccine = alert.id.startsWith('vaccine-overdue-');
              const insight = adviceMap[alert.id] ?? null;

              return (
                <div key={alert.id} className="py-4 space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-mono-tabular text-muted">
                        <span className="text-alert-red font-medium">
                          {t.app.alerts.kinds[alert.kind] ?? alert.kind}
                        </span>
                        <span>·</span>
                        <span>
                          {animal ? (
                            <Link
                              to={`/app/animals/${animal.id}`}
                              className="text-ink underline underline-offset-4"
                            >
                              {animal.name} (#{animal.tag})
                            </Link>
                          ) : (
                            t.app.alerts.farmWide
                          )}
                        </span>
                      </div>
                      <p className="text-base font-medium text-ink">{alert.reason}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={() => void handleAskAdvice(alert, animal)}
                        disabled={adviceLoadingId === alert.id}
                        className="min-h-[44px] px-3.5 py-2 border border-hairline bg-milk rounded-[2px] text-xs font-mono-tabular font-medium text-ink hover:border-ink cursor-pointer"
                      >
                        {adviceLoadingId === alert.id
                          ? t.app.ai.loading
                          : t.app.ai.adviceBtn}
                      </button>
                      <a
                        href={buildWhatsAppUrl(buildAlertUrduInstruction(alert, animal))}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center justify-center min-h-[44px] px-4 py-2 border border-hairline bg-milk-2 rounded-[2px] text-sm font-medium text-barn-blue hover:border-barn-blue whitespace-nowrap"
                      >
                        {t.app.alerts.tellMunshi}
                      </a>
                      {!isSyntheticVaccine && (
                        <button
                          type="button"
                          onClick={() => void handleResolveAlert(alert)}
                          disabled={resolvingId === alert.id}
                          className="min-h-[44px] px-4 py-2 border border-ink bg-milk rounded-[2px] text-sm font-medium text-ink hover:bg-ink hover:text-milk cursor-pointer whitespace-nowrap"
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
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
}
