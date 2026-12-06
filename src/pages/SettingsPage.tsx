import { useEffect, useState, type FormEvent } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { QRCodeSVG } from 'qrcode.react';
import { useOwnerContext } from '../components/OwnerLayout';
import { PWAInstallButton } from '../components/PWAInstallButton';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import {
  checkLiveHealth,
  clearDemoSession,
  setDataMode,
  setDemoSession,
  useDataStatus,
  withTimeout,
} from '../services/dataSource';
import { deleteLoad, updateFarm, upsertAnimal, upsertLoad } from '../services/db';
import { resetDemo } from '../services/demo/demoStore';
import type {
  Animal,
  AnimalKind,
  AnimalStatus,
  FarmLoad,
  LoadKind,
  LoadSheddingWindow,
} from '../types/farm';

const LOAD_KINDS: LoadKind[] = ['chiller', 'pump', 'cutter', 'milking', 'fans', 'other'];

export function SettingsPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const dataStatus = useDataStatus();
  const {
    farm,
    animals,
    loads,
    refresh,
    setFarmLocal,
    upsertAnimalLocal,
    upsertLoadLocal,
    removeLoadLocal,
  } = useOwnerContext();

  const [farmName, setFarmName] = useState(farm?.name ?? '');
  const [district, setDistrict] = useState(farm?.district ?? '');
  const [milkPrice, setMilkPrice] = useState(String(farm?.milk_price_pkr ?? 180));
  const [munshiPin, setMunshiPin] = useState(farm?.munshi_pin ?? '');
  const [solarKw, setSolarKw] = useState(String(farm?.solar_kw ?? 25));
  const [tariff, setTariff] = useState(String(farm?.tariff_pkr ?? 58));
  const [outages, setOutages] = useState<LoadSheddingWindow[]>(
    Array.isArray(farm?.load_shedding) ? farm.load_shedding : [],
  );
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

  const [editingLoadId, setEditingLoadId] = useState<string | undefined>(undefined);
  const [machineName, setMachineName] = useState('');
  const [machineKind, setMachineKind] = useState<LoadKind>('pump');
  const [machineKw, setMachineKw] = useState('7.5');
  const [machineHours, setMachineHours] = useState('2');
  const [machineStart, setMachineStart] = useState('11:00');
  const [machineFlexible, setMachineFlexible] = useState<boolean>(true);
  const [loadSaving, setLoadSaving] = useState(false);
  const [deletingLoadId, setDeletingLoadId] = useState<string | null>(null);
  const [loadSaved, setLoadSaved] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [sourceSwitching, setSourceSwitching] = useState(false);
  const [sourceMsg, setSourceMsg] = useState<string | null>(null);
  const [sourceError, setSourceError] = useState<string | null>(null);

  useEffect(() => {
    if (farm) {
      setFarmName(farm.name);
      setDistrict(farm.district);
      setMilkPrice(String(farm.milk_price_pkr));
      setMunshiPin(farm.munshi_pin);
      setSolarKw(String(farm.solar_kw ?? 0));
      setTariff(String(farm.tariff_pkr ?? 0));
      setOutages(Array.isArray(farm.load_shedding) ? farm.load_shedding : []);
    }
  }, [farm]);

  if (!farm) return null;

  const munshiUrl = `${window.location.origin}/m/${farm.code}`;

  const handleAddOutage = () => {
    setOutages((prev) => [...prev, { start: '13:00', end: '15:00' }]);
    setFarmSaved(null);
    setFarmError(null);
  };

  const handleOutageChange = (index: number, field: 'start' | 'end', value: string) => {
    setOutages((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item)),
    );
    setFarmSaved(null);
    setFarmError(null);
  };

  const handleRemoveOutage = (index: number) => {
    setOutages((prev) => prev.filter((_, idx) => idx !== index));
    setFarmSaved(null);
    setFarmError(null);
  };

  const handleSaveFarm = async (e: FormEvent) => {
    e.preventDefault();
    setFarmError(null);
    setFarmSaved(null);

    const parsedPrice = Number(milkPrice);
    const parsedSolar = Number(solarKw);
    const parsedTariff = Number(tariff);

    if (
      !farmName.trim() ||
      !district.trim() ||
      !Number.isFinite(parsedPrice) ||
      parsedPrice <= 0 ||
      !Number.isFinite(parsedSolar) ||
      parsedSolar < 0 ||
      !Number.isFinite(parsedTariff) ||
      parsedTariff <= 0
    ) {
      setFarmError(t.auth.errors.requiredFields);
      return;
    }

    const cleanedOutages = outages
      .map((w) => ({ start: w.start.trim().slice(0, 5), end: w.end.trim().slice(0, 5) }))
      .filter((w) => w.start.length === 5 && w.end.length === 5 && w.start < w.end);

    if (cleanedOutages.length !== outages.length) {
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
        solar_kw: parsedSolar,
        tariff_pkr: parsedTariff,
        load_shedding: cleanedOutages,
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

    if (!editingId && farm.plan === 'free' && animals.length >= 10) {
      setAnimalError(t.app.settings.freeAnimalLimitReached);
      return;
    }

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

  const startEditLoad = (load: FarmLoad) => {
    setEditingLoadId(load.id);
    setMachineName(load.name);
    setMachineKind(load.kind);
    setMachineKw(String(load.kw));
    setMachineHours(String(load.hours));
    setMachineStart(load.default_start.slice(0, 5));
    setMachineFlexible(Boolean(load.flexible));
    setLoadSaved(null);
    setLoadError(null);
  };

  const resetLoadForm = () => {
    setEditingLoadId(undefined);
    setMachineName('');
    setMachineKind('pump');
    setMachineKw('7.5');
    setMachineHours('2');
    setMachineStart('11:00');
    setMachineFlexible(true);
  };

  const handleSaveLoad = async (e: FormEvent) => {
    e.preventDefault();
    setLoadError(null);
    setLoadSaved(null);

    const parsedKw = Number(machineKw);
    const parsedHours = Number(machineHours);
    const cleanStart = machineStart.trim().slice(0, 5);

    if (
      !machineName.trim() ||
      !Number.isFinite(parsedKw) ||
      parsedKw <= 0 ||
      !Number.isFinite(parsedHours) ||
      parsedHours <= 0 ||
      parsedHours > 24 ||
      !cleanStart
    ) {
      setLoadError(t.auth.errors.requiredFields);
      return;
    }

    setLoadSaving(true);
    try {
      const saved = await upsertLoad({
        id: editingLoadId,
        farm_id: farm.id,
        name: machineName.trim(),
        kind: machineKind,
        kw: parsedKw,
        hours: parsedHours,
        flexible: machineFlexible,
        default_start: cleanStart,
      });
      upsertLoadLocal(saved);
      setLoadSaved(t.app.settings.savedMachine);
      resetLoadForm();
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setLoadSaving(false);
    }
  };

  const handleDeleteLoad = async (loadId: string) => {
    setLoadError(null);
    setLoadSaved(null);
    setDeletingLoadId(loadId);
    try {
      await deleteLoad(loadId);
      removeLoadLocal(loadId);
      if (editingLoadId === loadId) {
        resetLoadForm();
      }
      setLoadSaved(t.app.settings.savedMachine);
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setDeletingLoadId(null);
    }
  };

  const handleSwitchDataSource = async () => {
    setSourceMsg(null);
    setSourceError(null);
    setSourceSwitching(true);
    try {
      if (dataStatus.mode === 'live') {
        setDemoSession('demo-farm-okara1', 'demo@sunbarn.pk');
        setDataMode('demo', true);
        if (location.search.includes('live=1')) {
          navigate('/app/settings', { replace: true });
        }
        await refresh();
        return;
      }

      const healthy = await checkLiveHealth(4000);
      if (!healthy || !supabase) {
        setSourceError(t.app.settings.liveSwitchOffline);
        return;
      }

      const { data: sessionData } = await withTimeout(supabase.auth.getSession(), 4000);
      if (!sessionData.session) {
        const { error: demoAuthErr } = await withTimeout(
          supabase.auth.signInWithPassword({
            email: 'demo@sunbarn.pk',
            password: 'sunbarn-demo-2026',
          }),
          5000,
        );
        if (demoAuthErr) {
          setSourceError(t.app.settings.liveSwitchNeedsLogin);
          return;
        }
      }

      clearDemoSession();
      setDataMode('live', true);
      if (location.search.includes('demo=1')) {
        navigate('/app/settings', { replace: true });
      }
      await refresh();
    } catch {
      setSourceError(t.app.settings.liveSwitchOffline);
    } finally {
      setSourceSwitching(false);
    }
  };

  const handleResetDemo = async () => {
    setSourceMsg(null);
    setSourceError(null);
    resetDemo();
    if (dataStatus.mode === 'demo') {
      await refresh();
    }
    setSourceMsg(t.app.settings.resetDemoDone);
  };

  return (
    <div className="space-y-12">
      <div className="flex flex-wrap items-baseline justify-between gap-4">
        <h1 className="text-display-sm font-medium">{t.app.settings.heading}</h1>
        <Link
          to="/app/billing"
          className="font-mono-tabular text-xs text-barn-blue underline underline-offset-4"
        >
          {t.pricing.tiers[farm.plan].name} · {t.pricing.managePlan}
        </Link>
      </div>

      {/* Data Source & Demo Controls */}
      <section className="border border-hairline bg-milk-2 rounded-[2px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="space-y-1">
            <h2 className="text-base font-medium">{t.app.settings.dataSourceSection}</h2>
            <p className="inline-flex items-center gap-2 font-mono-tabular text-xs text-ink">
              <span
                aria-hidden="true"
                className={`w-2 h-2 rounded-[2px] ${
                  dataStatus.mode === 'live' ? 'bg-grass' : 'bg-butter-sun'
                }`}
              />
              <span>
                {dataStatus.mode === 'live'
                  ? t.app.settings.dataSourceLive
                  : t.app.settings.dataSourceDemo}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <PWAInstallButton />
            <button
              type="button"
              disabled={sourceSwitching}
              onClick={() => void handleSwitchDataSource()}
              className="min-h-[44px] px-4 py-2 border border-ink bg-milk text-ink rounded-[2px] text-xs font-mono-tabular font-medium hover:bg-butter-sun transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
            >
              {sourceSwitching
                ? t.app.settings.switchingSource
                : dataStatus.mode === 'live'
                  ? t.app.settings.switchToDemo
                  : t.app.settings.switchToLive}
            </button>
            <button
              type="button"
              onClick={() => void handleResetDemo()}
              className="min-h-[44px] px-4 py-2 border border-hairline bg-milk text-ink rounded-[2px] text-xs font-mono-tabular hover:border-ink transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.app.settings.resetDemoBtn}
            </button>
          </div>
        </div>

        {sourceError && (
          <p className="text-sm text-alert-red font-medium" role="alert">
            {sourceError}
          </p>
        )}
        {sourceMsg && (
          <p className="text-sm text-grass font-medium" role="status">
            {sourceMsg}
          </p>
        )}
      </section>

      {/* Farm Parameters + Energy + QR Code */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-7 border border-hairline bg-milk rounded-[2px] p-6">
          <h2 className="text-lg font-medium mb-4">{t.app.settings.farmSection}</h2>
          <form onSubmit={handleSaveFarm} className="space-y-5">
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

            {/* Solar, Tariff & Load-Shedding */}
            <div className="border-t border-hairline pt-5 space-y-4">
              <h3 className="text-base font-medium">{t.app.settings.energySection}</h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label htmlFor="settings-solar-kw" className="block text-sm font-medium mb-1.5">
                    {t.app.settings.solarKw}
                  </label>
                  <input
                    id="settings-solar-kw"
                    type="number"
                    min="0"
                    step="0.5"
                    value={solarKw}
                    onChange={(e) => setSolarKw(e.target.value)}
                    className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-base focus:outline-none focus:border-ink"
                  />
                </div>

                <div>
                  <label htmlFor="settings-tariff" className="block text-sm font-medium mb-1.5">
                    {t.app.settings.tariff}
                  </label>
                  <input
                    id="settings-tariff"
                    type="number"
                    min="1"
                    step="1"
                    value={tariff}
                    onChange={(e) => setTariff(e.target.value)}
                    aria-describedby="settings-tariff-help"
                    className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-base focus:outline-none focus:border-ink"
                  />
                  <p id="settings-tariff-help" className="text-xs text-muted mt-1">
                    {t.app.settings.tariffHelper}
                  </p>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-sm font-medium">{t.app.settings.outagesLabel}</span>
                  <button
                    type="button"
                    onClick={handleAddOutage}
                    className="min-h-[44px] px-3 py-1.5 border border-hairline bg-milk rounded-[2px] text-xs font-mono-tabular text-ink hover:border-ink transition-colors cursor-pointer"
                  >
                    + {t.app.settings.addOutage}
                  </button>
                </div>

                {outages.length > 0 && (
                  <div className="space-y-2">
                    {outages.map((win, idx) => (
                      <div
                        key={`outage-${idx}`}
                        className="flex flex-wrap items-end gap-3 p-3 border border-hairline bg-milk-2 rounded-[2px]"
                      >
                        <div className="flex-1 min-w-[120px]">
                          <label
                            htmlFor={`outage-start-${idx}`}
                            className="block text-xs text-muted mb-1"
                          >
                            {t.app.settings.outageStart}
                          </label>
                          <input
                            id={`outage-start-${idx}`}
                            type="time"
                            value={win.start.slice(0, 5)}
                            onChange={(e) => handleOutageChange(idx, 'start', e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm focus:outline-none focus:border-ink"
                          />
                        </div>

                        <div className="flex-1 min-w-[120px]">
                          <label
                            htmlFor={`outage-end-${idx}`}
                            className="block text-xs text-muted mb-1"
                          >
                            {t.app.settings.outageEnd}
                          </label>
                          <input
                            id={`outage-end-${idx}`}
                            type="time"
                            value={win.end.slice(0, 5)}
                            onChange={(e) => handleOutageChange(idx, 'end', e.target.value)}
                            className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm focus:outline-none focus:border-ink"
                          />
                        </div>

                        <button
                          type="button"
                          onClick={() => handleRemoveOutage(idx)}
                          className="min-h-[44px] px-3 py-2 border border-hairline bg-milk rounded-[2px] text-xs font-mono-tabular text-alert-red hover:border-alert-red transition-colors cursor-pointer"
                        >
                          {t.app.settings.removeOutage}
                        </button>
                      </div>
                    ))}
                  </div>
                )}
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

      {/* Shed Machines & Loads */}
      <section className="border-t border-hairline pt-8 space-y-6">
        <h2 className="text-xl font-medium">{t.app.settings.machinesSection}</h2>

        <form
          onSubmit={handleSaveLoad}
          className="border border-hairline bg-milk rounded-[2px] p-6 space-y-4"
        >
          <div className="flex items-center justify-between gap-4">
            <h3 className="text-base font-medium">
              {editingLoadId
                ? `${t.app.settings.editMachineTitle}: ${machineName}`
                : t.app.settings.addMachineTitle}
            </h3>
            {editingLoadId && (
              <button
                type="button"
                onClick={resetLoadForm}
                className="min-h-[44px] px-2 text-xs font-mono-tabular text-muted hover:text-ink underline cursor-pointer"
              >
                {t.app.settings.cancelEdit}
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-2">
              <label htmlFor="load-name" className="block text-xs font-medium mb-1">
                {t.app.settings.machineName}
              </label>
              <input
                id="load-name"
                type="text"
                value={machineName}
                onChange={(e) => setMachineName(e.target.value)}
                placeholder="Tube-well pump"
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="load-kind" className="block text-xs font-medium mb-1">
                {t.app.settings.machineKind}
              </label>
              <select
                id="load-kind"
                value={machineKind}
                onChange={(e) => setMachineKind(e.target.value as LoadKind)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm focus:outline-none focus:border-ink"
              >
                {LOAD_KINDS.map((k) => (
                  <option key={k} value={k}>
                    {t.app.sun.kinds[k]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="load-kw" className="block text-xs font-medium mb-1">
                {t.app.settings.machineKw}
              </label>
              <input
                id="load-kw"
                type="number"
                min="0.1"
                step="0.1"
                value={machineKw}
                onChange={(e) => setMachineKw(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="load-hours" className="block text-xs font-medium mb-1">
                {t.app.settings.machineHours}
              </label>
              <input
                id="load-hours"
                type="number"
                min="0.5"
                max="24"
                step="0.5"
                value={machineHours}
                onChange={(e) => setMachineHours(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="load-start" className="block text-xs font-medium mb-1">
                {t.app.settings.machineStart}
              </label>
              <input
                id="load-start"
                type="time"
                value={machineStart}
                onChange={(e) => setMachineStart(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm focus:outline-none focus:border-ink"
              />
            </div>
          </div>

          <div className="max-w-xs">
            <label htmlFor="load-flexible" className="block text-xs font-medium mb-1">
              {t.app.settings.machineFlexible}
            </label>
            <select
              id="load-flexible"
              value={machineFlexible ? 'true' : 'false'}
              onChange={(e) => setMachineFlexible(e.target.value === 'true')}
              className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm focus:outline-none focus:border-ink"
            >
              <option value="true">{t.app.settings.flexibleOption}</option>
              <option value="false">{t.app.settings.fixedOption}</option>
            </select>
          </div>

          {loadError && (
            <p className="text-sm text-alert-red font-medium" role="alert">
              {loadError}
            </p>
          )}
          {loadSaved && (
            <p className="text-sm text-grass font-medium" role="status">
              {loadSaved}
            </p>
          )}

          <button
            type="submit"
            disabled={loadSaving}
            className="min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-60"
          >
            {loadSaving
              ? t.app.animalDetail.saving
              : editingLoadId
                ? t.app.settings.saveMachine
                : t.app.settings.addMachineBtn}
          </button>
        </form>

        {loads.length === 0 ? (
          <p className="text-sm text-muted">{t.app.settings.noMachines}</p>
        ) : (
          <div className="border-t border-hairline divide-y divide-hairline">
            {loads.map((load) => (
              <div
                key={load.id}
                className="py-3 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex flex-wrap items-center gap-3 text-sm">
                  <span className="font-medium text-ink">{load.name}</span>
                  <span className="font-mono-tabular text-xs text-muted">
                    {t.app.sun.kinds[load.kind]} · {load.kw} kW · {load.hours}h ·{' '}
                    {load.default_start.slice(0, 5)} ·{' '}
                    <span className="text-barn-blue">
                      {load.flexible ? t.app.settings.flexibleOption : t.app.settings.fixedOption}
                    </span>
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => startEditLoad(load)}
                    className="min-h-[44px] px-3 py-1.5 border border-hairline rounded-[2px] text-xs font-mono-tabular hover:border-ink cursor-pointer"
                  >
                    {t.app.settings.editBtn}
                  </button>
                  <button
                    type="button"
                    disabled={deletingLoadId === load.id}
                    onClick={() => void handleDeleteLoad(load.id)}
                    className="min-h-[44px] px-3 py-1.5 border border-hairline rounded-[2px] text-xs font-mono-tabular text-alert-red hover:border-alert-red cursor-pointer disabled:opacity-60"
                  >
                    {t.app.settings.deleteMachineBtn}
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Add / Edit Animals */}
      <section className="border-t border-hairline pt-8 space-y-6">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 className="text-xl font-medium">{t.app.settings.herdSection}</h2>
          {farm.plan === 'free' && (
            <Link
              to="/app/billing"
              className="font-mono-tabular text-xs text-muted hover:text-ink underline underline-offset-4"
            >
              {animals.length} / 10 {t.app.herd.animalsUnit}
            </Link>
          )}
        </div>

        {!editingId && farm.plan === 'free' && animals.length >= 10 && (
          <div className="border border-hairline bg-milk-2 rounded-[2px] p-4 flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink">{t.app.settings.freeAnimalLimitReached}</p>
            <Link
              to="/app/billing"
              className="inline-flex items-center min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-xs font-medium whitespace-nowrap"
            >
              {t.app.sun.upgradeBtn}
            </Link>
          </div>
        )}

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
                className="min-h-[44px] px-2 text-xs font-mono-tabular text-muted hover:text-ink underline cursor-pointer"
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
            disabled={animalSaving || (!editingId && farm.plan === 'free' && animals.length >= 10)}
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
        {animals.length === 0 ? (
          <p className="text-sm text-muted border border-hairline bg-milk-2 rounded-[2px] p-5">
            {t.app.settings.emptyAnimals}
          </p>
        ) : (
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
        )}
      </section>
    </div>
  );
}
