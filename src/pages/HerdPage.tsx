import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { useOwnerContext } from '../components/OwnerLayout';
import { TagIcon } from '../components/Pictograms';
import { SparkBar7 } from '../components/SparkBar7';
import { useLanguage } from '../context/LanguageContext';
import {
  animalLitresSeries7,
  animalLitresToday,
  formatLitres,
  formatPKR,
  isOnMilkHold,
  profitPerDay,
} from '../services/calc';
import { upsertAnimal } from '../services/db';
import { computeAnimalBreedingSummary } from '../services/farmOs';
import type { AnimalKind, AnimalStatus } from '../types/farm';

type HerdFilter =
  | 'all'
  | 'milking'
  | 'pregnant'
  | 'inseminated'
  | 'dry'
  | 'sick'
  | 'hold'
  | 'losing';
type HerdSort = 'loss' | 'name';

function formatHoldDay(dateStr: string, lang: 'en' | 'ur'): string {
  const parsed = new Date(`${dateStr.slice(0, 10)}T12:00:00`);
  return parsed.toLocaleDateString(lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

export function HerdPage() {
  const { lang, t } = useLanguage();
  const { farm, animals, records, highlightedAnimalIds, upsertAnimalLocal } = useOwnerContext();

  const [filter, setFilter] = useState<HerdFilter>('all');
  const [sort, setSort] = useState<HerdSort>('loss');
  const [search, setSearch] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const [tag, setTag] = useState('');
  const [name, setName] = useState('');
  const [breed, setBreed] = useState('Sahiwal');
  const [kind, setKind] = useState<AnimalKind>('cow');
  const [status, setStatus] = useState<AnimalStatus>('milking');
  const [lactation, setLactation] = useState('1');
  const [lastCalving, setLastCalving] = useState('');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [saveSuccess, setSaveSuccess] = useState<string | null>(null);

  const today = new Date();

  const enriched = useMemo(() => {
    if (!farm) return [];
    return animals.map((animal) => {
      const todayL = animalLitresToday(animal.id, records, today);
      const series7 = animalLitresSeries7(animal.id, records, today);
      const profit = profitPerDay(animal, farm, animals, records, today);
      const onHold = isOnMilkHold(animal, today);
      const breeding = computeAnimalBreedingSummary(animal, records, today);
      return { animal, todayL, series7, profit, onHold, breeding };
    });
  }, [farm, animals, records]);

  const filteredAndSorted = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = enriched.filter((item) => {
      if (q) {
        const matchesName = item.animal.name.toLowerCase().includes(q);
        const matchesTag = item.animal.tag.toLowerCase().includes(q);
        if (!matchesName && !matchesTag) return false;
      }

      switch (filter) {
        case 'milking':
          return item.animal.status === 'milking';
        case 'pregnant':
          return item.breeding.stage === 'pregnant';
        case 'inseminated':
          return item.breeding.stage === 'inseminated';
        case 'dry':
          return item.animal.status === 'dry' || item.breeding.stage === 'dry';
        case 'sick':
          return item.animal.status === 'sick';
        case 'hold':
          return item.onHold;
        case 'losing':
          return item.profit < 0;
        default:
          return true;
      }
    });

    if (sort === 'loss') {
      list.sort((a, b) => a.profit - b.profit);
    } else {
      list.sort((a, b) => a.animal.name.localeCompare(b.animal.name));
    }
    return list;
  }, [enriched, filter, sort, search]);

  if (!farm) return null;

  const atFreeLimit = farm.plan === 'free' && animals.length >= 10;

  const handleAddAnimal = async (e: FormEvent) => {
    e.preventDefault();
    setSaveError(null);
    setSaveSuccess(null);

    if (atFreeLimit) {
      setSaveError(t.app.settings.freeAnimalLimitReached);
      return;
    }

    if (!tag.trim() || !name.trim() || !breed.trim()) {
      setSaveError(t.auth.errors.requiredFields);
      return;
    }

    setSaving(true);
    try {
      const created = await upsertAnimal({
        farm_id: farm.id,
        tag: tag.trim(),
        name: name.trim(),
        breed: breed.trim(),
        kind,
        status,
        milk_hold_until: null,
        meta: {
          lactation: Math.max(1, Number(lactation) || 1),
          last_calving: lastCalving || undefined,
          stage: status === 'dry' ? 'dry' : 'milking',
        },
      });
      upsertAnimalLocal(created);
      setTag('');
      setName('');
      setLastCalving('');
      setLactation('1');
      setSaveSuccess(t.app.settings.savedAnimal);
      setShowAdd(false);
    } catch (err) {
      setSaveError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setSaving(false);
    }
  };

  const filterKeys: HerdFilter[] = [
    'all',
    'milking',
    'pregnant',
    'inseminated',
    'dry',
    'sick',
    'hold',
    'losing',
  ];

  return (
    <section className="space-y-6">
      {/* Header + Add Animal button */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <TagIcon className="w-5 h-5 text-barn-blue" />
          <h1 className="text-display-sm font-medium">{t.app.herd.heading}</h1>
          <span className="font-mono-tabular text-xs text-muted">
            ({animals.length}
            {farm.plan === 'free' ? '/10' : ''} {t.app.herd.animalsUnit})
          </span>
        </div>

        <button
          type="button"
          onClick={() => {
            setShowAdd((prev) => !prev);
            setSaveError(null);
            setSaveSuccess(null);
          }}
          className="min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer whitespace-nowrap"
        >
          + {t.app.herd.addAnimalToggle}
        </button>
      </div>

      {saveSuccess && (
        <p role="status" className="text-sm text-grass font-medium">
          {saveSuccess}
        </p>
      )}

      {/* Expandable Add Animal Sheet */}
      {showAdd && (
        <form
          onSubmit={handleAddAnimal}
          className="border border-ink bg-milk-2 rounded-[2px] p-5 sm:p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-4">
            <h2 className="text-base font-medium text-ink">{t.app.herd.addAnimalHeading}</h2>
            <button
              type="button"
              onClick={() => setShowAdd(false)}
              className="min-h-[36px] px-2.5 text-xs font-mono-tabular text-muted hover:text-ink cursor-pointer"
            >
              {t.app.settings.cancelEdit}
            </button>
          </div>

          {atFreeLimit && (
            <div className="border border-hairline bg-milk rounded-[2px] p-3 flex flex-wrap items-center justify-between gap-3">
              <p className="text-sm text-alert-red">{t.app.settings.freeAnimalLimitReached}</p>
              <Link
                to="/app/billing"
                className="min-h-[44px] inline-flex items-center px-3 py-2 bg-ink text-milk rounded-[2px] text-xs font-medium"
              >
                {t.app.sun.upgradeBtn}
              </Link>
            </div>
          )}

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div>
              <label htmlFor="herd-add-tag" className="block text-xs font-medium mb-1">
                {t.app.settings.tag}
              </label>
              <input
                id="herd-add-tag"
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="OK-301"
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="herd-add-name" className="block text-xs font-medium mb-1">
                {t.app.settings.name}
              </label>
              <input
                id="herd-add-name"
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Gulab"
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="herd-add-breed" className="block text-xs font-medium mb-1">
                {t.app.settings.breed}
              </label>
              <input
                id="herd-add-breed"
                type="text"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="Sahiwal / Nili-Ravi"
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="herd-add-kind" className="block text-xs font-medium mb-1">
                {t.app.settings.kind}
              </label>
              <select
                id="herd-add-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as AnimalKind)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm focus:outline-none focus:border-ink"
              >
                <option value="cow">{t.app.herd.kinds.cow}</option>
                <option value="buffalo">{t.app.herd.kinds.buffalo}</option>
              </select>
            </div>

            <div>
              <label htmlFor="herd-add-status" className="block text-xs font-medium mb-1">
                {t.app.settings.status}
              </label>
              <select
                id="herd-add-status"
                value={status}
                onChange={(e) => setStatus(e.target.value as AnimalStatus)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm focus:outline-none focus:border-ink"
              >
                <option value="milking">{t.app.herd.statuses.milking}</option>
                <option value="dry">{t.app.herd.statuses.dry}</option>
                <option value="sick">{t.app.herd.statuses.sick}</option>
              </select>
            </div>

            <div>
              <label htmlFor="herd-add-lact" className="block text-xs font-medium mb-1">
                {t.app.herd.lactationLabel}
              </label>
              <input
                id="herd-add-lact"
                type="number"
                min="1"
                max="12"
                value={lactation}
                onChange={(e) => setLactation(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="herd-add-calving" className="block text-xs font-medium mb-1">
                {t.app.herd.lastCalvingLabel}
              </label>
              <input
                id="herd-add-calving"
                type="date"
                value={lastCalving}
                onChange={(e) => setLastCalving(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm focus:outline-none focus:border-ink"
              />
            </div>
          </div>

          {saveError && (
            <p role="alert" className="text-sm text-alert-red font-medium">
              {saveError}
            </p>
          )}

          <button
            type="submit"
            disabled={saving || atFreeLimit}
            className="min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-50"
          >
            {saving ? t.app.animalDetail.saving : t.app.herd.addSaveBtn}
          </button>
        </form>
      )}

      {/* Search + Sort + Filter Bar */}
      <div className="space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex-1 max-w-sm">
            <label htmlFor="herd-search" className="sr-only">
              {t.app.herd.searchPlaceholder}
            </label>
            <input
              id="herd-search"
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.app.herd.searchPlaceholder}
              className="w-full min-h-[44px] px-3.5 py-2 bg-milk border border-hairline rounded-[2px] text-sm focus:outline-none focus:border-ink"
            />
          </div>

          <div
            className="inline-flex border border-hairline rounded-[2px] self-start"
            role="group"
            aria-label="Sort herd"
          >
            <button
              type="button"
              onClick={() => setSort('loss')}
              className={`min-h-[44px] px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                sort === 'loss' ? 'bg-ink text-milk' : 'text-muted hover:text-ink'
              }`}
            >
              {t.app.herd.sortLoss}
            </button>
            <button
              type="button"
              onClick={() => setSort('name')}
              className={`min-h-[44px] px-3.5 py-2 text-xs font-medium cursor-pointer transition-colors whitespace-nowrap ${
                sort === 'name' ? 'bg-ink text-milk' : 'text-muted hover:text-ink'
              }`}
            >
              {t.app.herd.sortName}
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter herd">
          {filterKeys.map((key) => {
            const active = filter === key;
            return (
              <button
                key={key}
                type="button"
                aria-pressed={active}
                onClick={() => setFilter(key)}
                className={`min-h-[44px] px-3 py-1.5 border rounded-[2px] text-xs font-mono-tabular cursor-pointer transition-colors whitespace-nowrap ${
                  active
                    ? 'border-ink bg-ink text-milk'
                    : 'border-hairline bg-milk text-ink hover:border-ink'
                }`}
              >
                {t.app.herd.filters[key]}
              </button>
            );
          })}
        </div>
      </div>

      {/* Herd Register Table */}
      {animals.length === 0 ? (
        <div className="border border-hairline bg-milk-2 rounded-[2px] p-6">
          <p className="text-sm text-muted">{t.app.herd.empty}</p>
        </div>
      ) : filteredAndSorted.length === 0 ? (
        <div className="border border-hairline bg-milk-2 rounded-[2px] p-6">
          <p className="text-sm text-muted">{t.app.herd.emptyFiltered}</p>
        </div>
      ) : (
        <div className="border-t border-hairline">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline text-xs font-mono-tabular text-muted">
                <th className="py-3 pe-2 sm:pe-4 font-normal">{t.app.herd.cols.tag}</th>
                <th className="py-3 pe-2 sm:pe-4 font-normal">{t.app.herd.cols.animal}</th>
                <th className="py-3 pe-4 font-normal hidden sm:table-cell">
                  {t.app.herd.cols.breed}
                </th>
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
              {filteredAndSorted.map(({ animal, todayL, series7, profit, onHold, breeding }) => {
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
                        {breeding.stage !== 'milking'
                          ? ` · ${t.app.herd.stages[breeding.stage]}`
                          : ''}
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
      )}
    </section>
  );
}
