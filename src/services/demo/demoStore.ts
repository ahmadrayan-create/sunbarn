import type { ParsedRecord } from '../ai';
import { getWindowDateKeys, toLocalDateKey } from '../calc';
import { createDemoSeed, type DemoDatabaseState } from './demoSeed';
import type { Animal, Farm, FarmAlert, FarmLoad, FarmRecord } from '../../types/farm';

const STORAGE_KEY = 'sunbarn.demo.v2';
const CHANNEL_NAME = 'sunbarn-demo';

export interface DemoBroadcastEvent {
  farmId: string;
  sourceLabel: 'munshi' | 'owner' | 'system';
  newRecords: FarmRecord[];
  newAlerts: FarmAlert[];
  at: number;
}

const sameTabListeners = new Set<(event: DemoBroadcastEvent) => void>();
let channelInstance: BroadcastChannel | null = null;

function getChannel(): BroadcastChannel | null {
  if (typeof window === 'undefined' || typeof BroadcastChannel === 'undefined') return null;
  if (!channelInstance) {
    channelInstance = new BroadcastChannel(CHANNEL_NAME);
  }
  return channelInstance;
}

function readState(): DemoDatabaseState {
  if (typeof window === 'undefined') return createDemoSeed();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DemoDatabaseState;
      if (parsed && parsed.farm && Array.isArray(parsed.animals) && Array.isArray(parsed.records)) {
        return parsed;
      }
    }
  } catch {
    // ignore corrupted local storage and re-seed
  }
  const seeded = createDemoSeed();
  writeState(seeded);
  return seeded;
}

function writeState(state: DemoDatabaseState) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
}

function broadcastEvent(evt: DemoBroadcastEvent) {
  sameTabListeners.forEach((cb) => cb(evt));
  try {
    getChannel()?.postMessage(evt);
  } catch {
    // ignore broadcast failures
  }
}

export function subscribeDemoEvents(cb: (evt: DemoBroadcastEvent) => void): () => void {
  sameTabListeners.add(cb);

  const bc = typeof window !== 'undefined' && typeof BroadcastChannel !== 'undefined'
    ? new BroadcastChannel(CHANNEL_NAME)
    : null;

  const onMessage = (ev: MessageEvent<DemoBroadcastEvent>) => {
    if (ev.data) cb(ev.data);
  };
  bc?.addEventListener('message', onMessage);

  const onStorage = (ev: StorageEvent) => {
    if (ev.key === STORAGE_KEY) {
      const current = readState();
      cb({
        farmId: current.farm.id,
        sourceLabel: 'munshi',
        newRecords: [],
        newAlerts: [],
        at: Date.now(),
      });
    }
  };
  if (typeof window !== 'undefined') {
    window.addEventListener('storage', onStorage);
  }

  return () => {
    sameTabListeners.delete(cb);
    bc?.removeEventListener('message', onMessage);
    bc?.close();
    if (typeof window !== 'undefined') {
      window.removeEventListener('storage', onStorage);
    }
  };
}

function makeId(prefix: string): string {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

function formatHoldDay(dateStr: string): string {
  const d = new Date(`${dateStr.slice(0, 10)}T12:00:00`);
  return d.toLocaleDateString('en-GB', {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

function formatL(val: number): string {
  return val.toFixed(1).replace(/\.0$/, '');
}

function applyAutomationRules(
  state: DemoDatabaseState,
  inserted: FarmRecord[],
  priorRecords: FarmRecord[],
): FarmAlert[] {
  const createdAlerts: FarmAlert[] = [];
  const today = new Date();
  const last7Keys = new Set(getWindowDateKeys(7, today));

  for (const rec of inserted) {
    const animal = rec.animal_id ? state.animals.find((a) => a.id === rec.animal_id) : undefined;
    const animalName = animal?.name ?? 'Animal';

    if (rec.type === 'health' && rec.symptom) {
      const alert: FarmAlert = {
        id: makeId('demo-alert'),
        farm_id: state.farm.id,
        animal_id: rec.animal_id,
        kind: 'health',
        reason: `${animalName}: ${rec.symptom}, check today`,
        source_phrase: rec.matched_phrase || rec.symptom,
        resolved: false,
        created_at: new Date().toISOString(),
      };
      state.alerts.unshift(alert);
      createdAlerts.push(alert);
    }

    if (rec.type === 'treatment' && rec.withdrawal_days && rec.withdrawal_days > 0 && animal) {
      const holdDate = new Date(
        today.getFullYear(),
        today.getMonth(),
        today.getDate() + Math.round(rec.withdrawal_days),
        12,
        0,
        0,
      );
      const holdKey = toLocalDateKey(holdDate);
      animal.milk_hold_until = holdKey;

      const medLabel = rec.medicine || 'treatment';
      const alert: FarmAlert = {
        id: makeId('demo-alert'),
        farm_id: state.farm.id,
        animal_id: animal.id,
        kind: 'treatment',
        reason: `${animal.name}'s milk is on hold until ${formatHoldDay(holdKey)} (${medLabel}). Do not mix it in the chiller.`,
        source_phrase: rec.matched_phrase || medLabel,
        resolved: false,
        created_at: new Date().toISOString(),
      };
      state.alerts.unshift(alert);
      createdAlerts.push(alert);
    }

    if (rec.type === 'milk' && rec.animal_id && rec.litres !== null && animal) {
      const session = rec.session || 'morning';
      const sameSessionPrior = priorRecords.filter(
        (r) =>
          r.type === 'milk' &&
          r.animal_id === rec.animal_id &&
          (r.session || 'morning') === session &&
          last7Keys.has(toLocalDateKey(r.created_at)),
      );
      if (sameSessionPrior.length > 0) {
        const avg =
          sameSessionPrior.reduce((sum, r) => sum + Number(r.litres ?? 0), 0) /
          sameSessionPrior.length;
        if (avg > 0 && rec.litres < avg * 0.8) {
          const dropPct = Math.round(((avg - rec.litres) / avg) * 100);
          const alert: FarmAlert = {
            id: makeId('demo-alert'),
            farm_id: state.farm.id,
            animal_id: animal.id,
            kind: 'milk_drop',
            reason: `${animal.name} gave ${formatL(rec.litres)} L, ${dropPct}% below her 7-day average of ${formatL(avg)} L`,
            source_phrase: rec.matched_phrase || rec.source_text,
            resolved: false,
            created_at: new Date().toISOString(),
          };
          state.alerts.unshift(alert);
          createdAlerts.push(alert);
        }
      }
    }
  }

  return createdAlerts;
}

function buildFarmRecords(
  farmId: string,
  sourceText: string,
  parsed: ParsedRecord[],
  createdBy: 'munshi' | 'owner',
): FarmRecord[] {
  const nowIso = new Date().toISOString();
  return parsed.map((rec) => ({
    id: makeId('demo-rec'),
    farm_id: farmId,
    animal_id: rec.animal_id || null,
    type: rec.type,
    litres: rec.litres,
    session: rec.session,
    symptom: rec.symptom,
    medicine: rec.medicine,
    withdrawal_days: rec.withdrawal_days,
    item: rec.item,
    quantity: rec.quantity,
    unit: rec.unit,
    amount_pkr: rec.amount_pkr,
    assumption: rec.assumption,
    source_text: sourceText || null,
    matched_phrase: rec.matched_phrase,
    extra: rec.extra ?? null,
    created_by: createdBy,
    created_at: nowIso,
  }));
}

export async function getMyFarm(): Promise<Farm | null> {
  return readState().farm;
}

export async function getAnimals(farmId: string): Promise<Animal[]> {
  const state = readState();
  if (state.farm.id !== farmId) return [];
  return [...state.animals].sort((a, b) => a.tag.localeCompare(b.tag));
}

export async function getRecentRecords(farmId: string, days = 31): Promise<FarmRecord[]> {
  const state = readState();
  if (state.farm.id !== farmId) return [];
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);
  const cutoffIso = cutoff.toISOString();
  return state.records
    .filter((r) => r.created_at >= cutoffIso)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getOpenAlerts(farmId: string): Promise<FarmAlert[]> {
  const state = readState();
  if (state.farm.id !== farmId) return [];
  return state.alerts
    .filter((a) => !a.resolved)
    .sort((a, b) => b.created_at.localeCompare(a.created_at));
}

export async function getLoads(farmId: string): Promise<FarmLoad[]> {
  const state = readState();
  if (state.farm.id !== farmId) return [];
  return [...state.loads].sort((a, b) => a.default_start.localeCompare(b.default_start));
}

export async function resolveAlert(alertId: string): Promise<FarmAlert> {
  const state = readState();
  const idx = state.alerts.findIndex((a) => a.id === alertId);
  if (idx === -1) throw new Error('Alert not found.');
  state.alerts[idx] = { ...state.alerts[idx], resolved: true };
  writeState(state);
  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'owner',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
  return state.alerts[idx];
}

export async function updateFarm(
  farmId: string,
  patch: Partial<Omit<Farm, 'id' | 'owner_id'>>,
): Promise<Farm> {
  const state = readState();
  if (state.farm.id !== farmId) throw new Error('Farm not found.');
  state.farm = { ...state.farm, ...patch };
  writeState(state);
  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'owner',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
  return state.farm;
}

export async function upsertAnimal(input: {
  id?: string;
  farm_id: string;
  tag: string;
  name: string;
  breed: string;
  kind: 'cow' | 'buffalo';
  status: 'milking' | 'dry' | 'sick';
  milk_hold_until?: string | null;
  meta?: Animal['meta'] | null;
}): Promise<Animal> {
  const state = readState();
  if (input.id) {
    const idx = state.animals.findIndex((a) => a.id === input.id);
    if (idx !== -1) {
      state.animals[idx] = {
        ...state.animals[idx],
        tag: input.tag.trim(),
        name: input.name.trim(),
        breed: input.breed.trim(),
        kind: input.kind,
        status: input.status,
        milk_hold_until: input.milk_hold_until || null,
        meta: input.meta !== undefined ? input.meta : state.animals[idx].meta,
      };
      writeState(state);
      broadcastEvent({
        farmId: state.farm.id,
        sourceLabel: 'owner',
        newRecords: [],
        newAlerts: [],
        at: Date.now(),
      });
      return state.animals[idx];
    }
  }

  const created: Animal = {
    id: makeId('demo-animal'),
    farm_id: input.farm_id,
    tag: input.tag.trim(),
    name: input.name.trim(),
    breed: input.breed.trim(),
    kind: input.kind,
    status: input.status,
    milk_hold_until: input.milk_hold_until || null,
    meta:
      input.meta ?? {
        stage: input.status === 'dry' ? 'dry' : 'milking',
        lactation: 1,
      },
  };
  state.animals.push(created);
  writeState(state);
  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'owner',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
  return created;
}

export async function upsertLoad(input: {
  id?: string;
  farm_id: string;
  name: string;
  kind: FarmLoad['kind'];
  kw: number;
  hours: number;
  flexible: boolean;
  default_start: string;
}): Promise<FarmLoad> {
  const state = readState();
  if (input.id) {
    const idx = state.loads.findIndex((l) => l.id === input.id);
    if (idx !== -1) {
      state.loads[idx] = {
        ...state.loads[idx],
        name: input.name.trim(),
        kind: input.kind,
        kw: Number(input.kw),
        hours: Number(input.hours),
        flexible: Boolean(input.flexible),
        default_start: input.default_start,
      };
      writeState(state);
      broadcastEvent({
        farmId: state.farm.id,
        sourceLabel: 'owner',
        newRecords: [],
        newAlerts: [],
        at: Date.now(),
      });
      return state.loads[idx];
    }
  }

  const created: FarmLoad = {
    id: makeId('demo-load'),
    farm_id: input.farm_id,
    name: input.name.trim(),
    kind: input.kind,
    kw: Number(input.kw),
    hours: Number(input.hours),
    flexible: Boolean(input.flexible),
    default_start: input.default_start,
  };
  state.loads.push(created);
  writeState(state);
  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'owner',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
  return created;
}

export async function deleteLoad(loadId: string): Promise<void> {
  const state = readState();
  state.loads = state.loads.filter((l) => l.id !== loadId);
  writeState(state);
  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'owner',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
}

export async function munshiJoin(
  code: string,
  pin: string,
): Promise<{ farm: Farm; animals: Animal[]; recent: FarmRecord[] }> {
  const state = readState();
  if (
    state.farm.code.toUpperCase() !== code.trim().toUpperCase() ||
    state.farm.munshi_pin !== pin.trim()
  ) {
    throw new Error('WRONG_CODE_OR_PIN');
  }

  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - 8);
  const recent = state.records
    .filter((r) => r.created_at >= cutoff.toISOString())
    .sort((a, b) => b.created_at.localeCompare(a.created_at))
    .slice(0, 20);

  return {
    farm: state.farm,
    animals: [...state.animals].sort((a, b) => a.tag.localeCompare(b.tag)),
    recent,
  };
}

export async function munshiSubmit(
  code: string,
  pin: string,
  sourceText: string,
  parsed: ParsedRecord[],
): Promise<{ saved: number }> {
  const state = readState();
  if (
    state.farm.code.toUpperCase() !== code.trim().toUpperCase() ||
    state.farm.munshi_pin !== pin.trim()
  ) {
    throw new Error('WRONG_CODE_OR_PIN');
  }

  const priorRecords = [...state.records];
  const inserted = buildFarmRecords(state.farm.id, sourceText, parsed, 'munshi');
  state.records = [...inserted, ...state.records];
  const newAlerts = applyAutomationRules(state, inserted, priorRecords);
  writeState(state);

  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'munshi',
    newRecords: inserted,
    newAlerts,
    at: Date.now(),
  });

  return { saved: inserted.length };
}

export async function insertOwnerRecords(
  farmId: string,
  sourceText: string,
  parsed: ParsedRecord[],
): Promise<FarmRecord[]> {
  const state = readState();
  if (state.farm.id !== farmId) throw new Error('Farm not found.');
  const priorRecords = [...state.records];
  const inserted = buildFarmRecords(farmId, sourceText, parsed, 'owner');
  state.records = [...inserted, ...state.records];
  const newAlerts = applyAutomationRules(state, inserted, priorRecords);
  writeState(state);

  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'owner',
    newRecords: inserted,
    newAlerts,
    at: Date.now(),
  });

  return inserted;
}

export async function updateRecord(id: string, patch: Partial<FarmRecord>): Promise<FarmRecord> {
  const state = readState();
  const idx = state.records.findIndex((r) => r.id === id);
  if (idx === -1) throw new Error('Record not found.');
  state.records[idx] = { ...state.records[idx], ...patch };
  writeState(state);
  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'owner',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
  return state.records[idx];
}

export async function deleteRecord(id: string): Promise<void> {
  const state = readState();
  state.records = state.records.filter((r) => r.id !== id);
  writeState(state);
  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'owner',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
}

export async function reopenAlert(id: string): Promise<FarmAlert> {
  const state = readState();
  const idx = state.alerts.findIndex((a) => a.id === id);
  if (idx === -1) throw new Error('Alert not found.');
  state.alerts[idx] = { ...state.alerts[idx], resolved: false };
  writeState(state);
  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'owner',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
  return state.alerts[idx];
}

export async function archiveAnimal(
  id: string,
  reason: 'sold' | 'died' | 'moved',
): Promise<Animal> {
  const state = readState();
  const idx = state.animals.findIndex((a) => a.id === id);
  if (idx === -1) throw new Error('Animal not found.');
  const animal = state.animals[idx];
  const nextMeta = {
    ...(animal.meta || {}),
    archived: true,
    archive_reason: reason,
    archived_on: new Date().toISOString(),
  };
  state.animals[idx] = { ...animal, meta: nextMeta };
  writeState(state);
  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'owner',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
  return state.animals[idx];
}

export async function restoreAnimal(id: string): Promise<Animal> {
  const state = readState();
  const idx = state.animals.findIndex((a) => a.id === id);
  if (idx === -1) throw new Error('Animal not found.');
  const animal = state.animals[idx];
  const nextMeta = {
    ...(animal.meta || {}),
    archived: false,
    archive_reason: undefined,
    archived_on: undefined,
  };
  state.animals[idx] = { ...animal, meta: nextMeta };
  writeState(state);
  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'owner',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
  return state.animals[idx];
}

export async function munshiUndoLast(code: string, pin: string): Promise<{ undone: number }> {
  const state = readState();
  if (
    state.farm.code.toUpperCase() !== code.trim().toUpperCase() ||
    state.farm.munshi_pin !== pin.trim()
  ) {
    throw new Error('WRONG_CODE_OR_PIN');
  }

  // Find most recent munshi batch (created within last 10 minutes or last submission)
  const munshiRecs = state.records.filter((r) => r.created_by === 'munshi');
  if (munshiRecs.length === 0) return { undone: 0 };

  const latestTime = munshiRecs[0].created_at;
  const cutoffTime = new Date(new Date(latestTime).getTime() - 10 * 60 * 1000).toISOString();

  const toRemove = munshiRecs.filter((r) => r.created_at >= cutoffTime);
  const removeIds = new Set(toRemove.map((r) => r.id));

  state.records = state.records.filter((r) => !removeIds.has(r.id));
  writeState(state);

  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'munshi',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });

  return { undone: toRemove.length || 1 };
}


export async function createDemoFarm(input: {
  name: string;
  district: string;
  milkPrice: number;
  solarKw: number;
  tariff: number;
}): Promise<Farm> {
  const state = createDemoSeed();
  const prefix = input.district.replace(/[^a-zA-Z]/g, '').slice(0, 5).toUpperCase() || 'FARM';
  state.farm = {
    ...state.farm,
    name: input.name.trim(),
    district: input.district.trim(),
    code: `${prefix}1`,
    milk_price_pkr: input.milkPrice,
    solar_kw: input.solarKw,
    tariff_pkr: input.tariff,
    plan: 'free',
  };
  writeState(state);
  broadcastEvent({
    farmId: state.farm.id,
    sourceLabel: 'system',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
  return state.farm;
}

export function resetDemo(): DemoDatabaseState {
  const fresh = createDemoSeed();
  writeState(fresh);
  broadcastEvent({
    farmId: fresh.farm.id,
    sourceLabel: 'system',
    newRecords: [],
    newAlerts: [],
    at: Date.now(),
  });
  return fresh;
}
