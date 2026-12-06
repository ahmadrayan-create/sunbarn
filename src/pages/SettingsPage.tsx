import { useEffect, useState, type FormEvent } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { useOwnerContext } from '../components/OwnerLayout';
import { useLanguage } from '../context/LanguageContext';
import { updateFarm, upsertAnimal } from '../services/db';
import type { Animal, AnimalKind, AnimalStatus } from '../types/farm';

export function SettingsPage() {
  const { t } = useLanguage();
  const { farm, animals, setFarmLocal, upsertAnimalLocal } = useOwnerContext();

  const [farmName, setFarmName] = useState(farm?.name ?? '');
  const [district, setDistrict] = useState(farm?.district ?? '');
  const [milkPrice, setMilkPrice] = useState(String(farm?.milk_price_pkr ?? 180));
  const [munshiPin, setMunshiPin] = useState(farm?.munshi_pin ?? '');
  const [farmSaving, setFarmSaving] = useState(false);
  const [farmSaved, setFarmSaved] = useState<string | null>(null);
  const [farmError, setFarmError] = useState<string | null>(null);

  const [editingId, setEditingId] = useState<string | undefined>(undefined);
  const [tag, setTag] = useState('');
  const [animalName, setAnimalName] = useState('');
  const [breed, setBreed] = useState('');
  const [kind, setKind] = useState<AnimalKind>('buffalo');
  const [status, setStatus] = useState<AnimalStatus>('milking');
  const [holdUntil, setHoldUntil] = useState('');
  const [animalSaving, setAnimalSaving] = useState(false);
  const [animalSaved, setAnimalSaved] = useState<string | null>(null);
  const [animalError, setAnimalError] = useState<string | null>(null);

  useEffect(() => {
    if (farm) {
      setFarmName(farm.name);
      setDistrict(farm.district);
      setMilkPrice(String(farm.milk_price_pkr));
      setMunshiPin(farm.munshi_pin);
    }
  }, [farm]);

  if (!farm) return null;

  const munshiUrl = `${window.location.origin}/m/${farm.code}`;

  const handleSaveFarm = async (e: FormEvent) => {
    e.preventDefault();
    setFarmError(null);
    setFarmSaved(null);

    const parsedPrice = Number(milkPrice);
    if (!farmName.trim() || !district.trim() || !Number.isFinite(parsedPrice) || parsedPrice <= 0) {
      setFarmError(t.auth.errors.requiredFields);
      return;
    }

    setFarmSaving(true);
    try {
      const updated = await updateFarm(farm.id, {
        name: farmName.trim(),
        district: district.trim(),
        milk_price_pkr: parsedPrice,
        munshi_pin: munshiPin.trim(),
      });
      setFarmLocal(updated);
      setFarmSaved(t.app.settings.savedFarm);
    } catch (err) {
      setFarmError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setFarmSaving(false);
    }
  };

  const startEditAnimal = (animal: Animal) => {
    setEditingId(animal.id);
    setTag(animal.tag);
    setAnimalName(animal.name);
    setBreed(animal.breed);
    setKind(animal.kind);
    setStatus(animal.status);
    setHoldUntil(animal.milk_hold_until ? animal.milk_hold_until.slice(0, 10) : '');
    setAnimalSaved(null);
    setAnimalError(null);
  };

  const resetAnimalForm = () => {
    setEditingId(undefined);
    setTag('');
    setAnimalName('');
    setBreed('');
    setKind('buffalo');
    setStatus('milking');
    setHoldUntil('');
  };

  const handleSaveAnimal = async (e: FormEvent) => {
    e.preventDefault();
    setAnimalError(null);
    setAnimalSaved(null);

    if (!tag.trim() || !animalName.trim() || !breed.trim()) {
      setAnimalError(t.auth.errors.requiredFields);
      return;
    }

    setAnimalSaving(true);
    try {
      const saved = await upsertAnimal({
        id: editingId,
        farm_id: farm.id,
        tag: tag.trim(),
        name: animalName.trim(),
        breed: breed.trim(),
        kind,
        status,
        milk_hold_until: holdUntil || null,
      });
      upsertAnimalLocal(saved);
      setAnimalSaved(t.app.settings.savedAnimal);
      resetAnimalForm();
    } catch (err) {
      setAnimalError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setAnimalSaving(false);
    }
  };

  return (
    <div className="space-y-12">
      <h1 className="text-display-sm font-medium">{t.app.settings.heading}</h1>

      {/* Farm Parameters + QR Code */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 border border-hairline bg-milk rounded-[2px] p-6">
          <h2 className="text-lg font-medium mb-4">{t.app.settings.farmSection}</h2>
          <form onSubmit={handleSaveFarm} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="settings-farm-name" className="block text-sm font-medium mb-1.5">
                  {t.app.settings.farmName}
                </label>
                <input
                  id="settings-farm-name"
                  type="text"
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-base focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label htmlFor="settings-district" className="block text-sm font-medium mb-1.5">
                  {t.app.settings.district}
                </label>
                <input
                  id="settings-district"
                  type="text"
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-base focus:outline-none focus:border-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="settings-milk-price" className="block text-sm font-medium mb-1.5">
                  {t.app.settings.milkPrice}
                </label>
                <input
                  id="settings-milk-price"
                  type="number"
                  min="1"
                  step="1"
                  value={milkPrice}
                  onChange={(e) => setMilkPrice(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-base focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label htmlFor="settings-munshi-pin" className="block text-sm font-medium mb-1.5">
                  {t.app.settings.munshiPin}
                </label>
                <input
                  id="settings-munshi-pin"
                  type="text"
                  inputMode="numeric"
                  maxLength={8}
                  value={munshiPin}
                  onChange={(e) => setMunshiPin(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-base focus:outline-none focus:border-ink"
                />
              </div>
            </div>

            {farmError && (
              <p className="text-sm text-alert-red font-medium" role="alert">
                {farmError}
              </p>
            )}
            {farmSaved && (
              <p className="text-sm text-grass font-medium" role="status">
                {farmSaved}
              </p>
            )}

            <button
              type="submit"
              disabled={farmSaving}
              className="min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-60"
            >
              {farmSaving ? t.app.settings.savingFarm : t.app.settings.saveFarm}
            </button>
          </form>
        </section>

        <section className="lg:col-span-5 border border-hairline bg-milk-2 rounded-[2px] p-6 flex flex-col justify-between gap-5">
          <div>
            <h2 className="text-lg font-medium mb-2">{t.app.settings.qrHeading}</h2>
            <p className="text-sm text-muted leading-relaxed">{t.app.settings.qrBody}</p>
          </div>

          <div className="flex items-center gap-5">
            <div className="p-3 bg-milk border border-hairline rounded-[2px] shrink-0">
              <QRCodeSVG
                value={munshiUrl}
                size={112}
                bgColor="#F7F4EC"
                fgColor="#1F2A24"
                level="M"
              />
            </div>
            <div className="min-w-0 space-y-2">
              <div>
                <p className="text-xs text-muted">{t.app.settings.farmCodeLabel}</p>
                <p className="font-mono-tabular text-2xl font-semibold text-ink tracking-wider">
                  {farm.code}
                </p>
              </div>
              <div>
                <p className="text-xs text-muted">{t.app.settings.joinUrlLabel}</p>
                <p className="font-mono-tabular text-xs text-barn-blue break-all">{munshiUrl}</p>
              </div>
            </div>
          </div>
        </section>
      </div>

      {/* Add / Edit Animals */}
      <section className="border-t border-hairline pt-8 space-y-6">
        <h2 className="text-xl font-medium">{t.app.settings.herdSection}</h2>

        <form
          onSubmit={handleSaveAnimal}
          className="border border-hairline bg-milk rounded-[2px] p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-base font-medium">
              {editingId ? `${t.app.settings.editAnimalTitle}: ${animalName}` : t.app.settings.addAnimalTitle}
            </h3>
            {editingId && (
              <button
                type="button"
                onClick={resetAnimalForm}
                className="text-xs font-mono-tabular text-muted hover:text-ink underline cursor-pointer"
              >
                {t.app.settings.cancelEdit}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div>
              <label htmlFor="animal-tag" className="block text-xs font-medium mb-1">
                {t.app.settings.tag}
              </label>
              <input
                id="animal-tag"
                type="text"
                value={tag}
                onChange={(e) => setTag(e.target.value)}
                placeholder="19"
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="animal-name" className="block text-xs font-medium mb-1">
                {t.app.settings.name}
              </label>
              <input
                id="animal-name"
                type="text"
                value={animalName}
                onChange={(e) => setAnimalName(e.target.value)}
                placeholder="Sohni"
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="animal-breed" className="block text-xs font-medium mb-1">
                {t.app.settings.breed}
              </label>
              <input
                id="animal-breed"
                type="text"
                value={breed}
                onChange={(e) => setBreed(e.target.value)}
                placeholder="Nili-Ravi"
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="animal-kind" className="block text-xs font-medium mb-1">
                {t.app.settings.kind}
              </label>
              <select
                id="animal-kind"
                value={kind}
                onChange={(e) => setKind(e.target.value as AnimalKind)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm focus:outline-none focus:border-ink"
              >
                <option value="buffalo">{t.app.herd.kinds.buffalo}</option>
                <option value="cow">{t.app.herd.kinds.cow}</option>
              </select>
            </div>

            <div>
              <label htmlFor="animal-status" className="block text-xs font-medium mb-1">
                {t.app.settings.status}
              </label>
              <select
                id="animal-status"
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
              <label htmlFor="animal-hold" className="block text-xs font-medium mb-1">
                {t.app.settings.holdUntil}
              </label>
              <input
                id="animal-hold"
                type="date"
                value={holdUntil}
                onChange={(e) => setHoldUntil(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm focus:outline-none focus:border-ink"
              />
            </div>
          </div>

          {animalError && (
            <p className="text-sm text-alert-red font-medium" role="alert">
              {animalError}
            </p>
          )}
          {animalSaved && (
            <p className="text-sm text-grass font-medium" role="status">
              {animalSaved}
            </p>
          )}

          <button
            type="submit"
            disabled={animalSaving}
            className="min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-60"
          >
            {animalSaving
              ? t.app.animalDetail.saving
              : editingId
                ? t.app.settings.saveAnimal
                : t.app.settings.addAnimalBtn}
          </button>
        </form>

        {/* Ruled Herd List for quick edits */}
        <div className="border-t border-hairline divide-y divide-hairline">
          {animals.map((a) => (
            <div
              key={a.id}
              className="py-3 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex flex-wrap items-center gap-3 text-sm">
                <span className="font-mono-tabular text-muted">#{a.tag}</span>
                <span className="font-medium text-ink">{a.name}</span>
                <span className="text-muted">
                  {t.app.herd.kinds[a.kind]} · {a.breed} · {t.app.herd.statuses[a.status]}
                </span>
              </div>
              <button
                type="button"
                onClick={() => startEditAnimal(a)}
                className="min-h-[44px] px-3 py-1.5 border border-hairline rounded-[2px] text-xs font-mono-tabular hover:border-ink cursor-pointer"
              >
                {t.app.settings.editBtn}
              </button>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
