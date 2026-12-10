import { useCallback, useEffect, useRef, useState } from 'react';
import { isBackendConnected, supabase } from '../lib/supabase';
import {
  getDataMode,
  initDataSource,
  setOfflineCachedState,
  setOutboxCountState,
  subscribeDataStatus,
  triggerSyncedNotice,
  withTimeout,
} from './dataSource';
import * as demoStore from './demo/demoStore';
import type { ParsedRecord } from './ai';
import type { Animal, Farm, FarmAlert, FarmLoad, FarmRecord } from '../types/farm';

const CACHE_PREFIX = 'sunbarn.cache.';
const LAST_FARM_KEY = 'sunbarn.lastFarmId';
const MUNSHI_CACHE_PREFIX = 'sunbarn.munshi.cache.';
const OUTBOX_KEY = 'sunbarn.outbox';

interface CachedFarmSnapshot {
  farm?: Farm;
  animals?: Animal[];
  records?: FarmRecord[];
  alerts?: FarmAlert[];
  loads?: FarmLoad[];
  updatedAt: string;
}

export interface MunshiJoinResult {
  farm: Farm;
  animals: Animal[];
  recent: FarmRecord[];
}

type OutboxOp =
  | {
      id: string;
      op: 'munshiSubmit';
      code: string;
      pin: string;
      sourceText: string;
      records: ParsedRecord[];
      queuedAt: string;
    }
  | {
      id: string;
      op: 'insertOwnerRecords';
      farmId: string;
      sourceText: string;
      records: ParsedRecord[];
      queuedAt: string;
    }
  | {
      id: string;
      op: 'resolveAlert';
      farmId?: string;
      alertId: string;
      queuedAt: string;
    }
  | {
      id: string;
      op: 'updateFarm';
      farmId: string;
      patch: Partial<Omit<Farm, 'id' | 'owner_id'>>;
      queuedAt: string;
    }
  | {
      id: string;
      op: 'upsertAnimal';
      input: UpsertAnimalInput;
      queuedAt: string;
    }
  | {
      id: string;
      op: 'upsertLoad';
      input: UpsertLoadInput;
      queuedAt: string;
    }
  | {
      id: string;
      op: 'deleteLoad';
      farmId?: string;
      loadId: string;
      queuedAt: string;
    };

const syncListeners = new Set<() => void>();
let flushInFlight: Promise<void> | null = null;
let outboxTimerStarted = false;

export function registerSyncRefreshListener(cb: () => void): () => void {
  syncListeners.add(cb);
  return () => {
    syncListeners.delete(cb);
  };
}

function isOfflineNow(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function isNetworkFailure(err: unknown): boolean {
  if (isOfflineNow()) return true;
  const msg = err instanceof Error ? err.message.toLowerCase() : String(err).toLowerCase();
  return (
    msg.includes('failed to fetch') ||
    msg.includes('networkerror') ||
    msg.includes('network request failed') ||
    msg.includes('load failed') ||
    msg.includes('fetch') ||
    msg.includes('timed out') ||
    msg.includes('timeout') ||
    msg.includes('econnrefused') ||
    msg.includes('502') ||
    msg.includes('503') ||
    msg.includes('504')
  );
}

function readFarmCache(farmId: string): CachedFarmSnapshot | null {
  if (typeof window === 'undefined' || !farmId) return null;
  try {
    const raw = window.localStorage.getItem(`${CACHE_PREFIX}${farmId}`);
    if (!raw) return null;
    return JSON.parse(raw) as CachedFarmSnapshot;
  } catch {
    return null;
  }
}

function writeFarmCache(farmId: string, patch: Partial<CachedFarmSnapshot>) {
  if (typeof window === 'undefined' || !farmId) return;
  try {
    const prev = readFarmCache(farmId) ?? { updatedAt: new Date().toISOString() };
    const next: CachedFarmSnapshot = {
      ...prev,
      ...patch,
      updatedAt: new Date().toISOString(),
    };
    window.localStorage.setItem(`${CACHE_PREFIX}${farmId}`, JSON.stringify(next));
    window.localStorage.setItem(LAST_FARM_KEY, farmId);
  } catch {
    // ignore storage errors
  }
}

function getLastCachedFarmId(): string | null {
  if (typeof window === 'undefined') return null;
  try {
    return window.localStorage.getItem(LAST_FARM_KEY);
  } catch {
    return null;
  }
}

function readMunshiCache(code: string): MunshiJoinResult | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(`${MUNSHI_CACHE_PREFIX}${code.trim().toUpperCase()}`);
    if (!raw) return null;
    return JSON.parse(raw) as MunshiJoinResult;
  } catch {
    return null;
  }
}

function writeMunshiCache(code: string, payload: MunshiJoinResult) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(
      `${MUNSHI_CACHE_PREFIX}${code.trim().toUpperCase()}`,
      JSON.stringify(payload),
    );
  } catch {
    // ignore
  }
}

function readOutbox(): OutboxOp[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(OUTBOX_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as OutboxOp[]) : [];
  } catch {
    return [];
  }
}

function writeOutbox(items: OutboxOp[]) {
  if (typeof window !== 'undefined') {
    try {
      window.localStorage.setItem(OUTBOX_KEY, JSON.stringify(items));
    } catch {
      // ignore
    }
  }
  setOutboxCountState(items.length);
}

function enqueueOutbox(item: OutboxOp) {
  const queue = readOutbox();
  queue.push(item);
  writeOutbox(queue);
}

function requireLiveClient() {
  if (!supabase || !isBackendConnected()) {
    throw new Error('Live backend unavailable.');
  }
  return supabase;
}

function makeOfflineRecords(
  farmId: string,
  sourceText: string,
  records: ParsedRecord[],
  createdBy: 'munshi' | 'owner',
): FarmRecord[] {
  const nowIso = new Date().toISOString();
  return records.map((rec, idx) => ({
    id: `offline-rec-${Date.now()}-${idx}`,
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

function applyOptimisticMunshiSubmit(
  code: string,
  sourceText: string,
  records: ParsedRecord[],
) {
  const mCache = readMunshiCache(code);
  const farmId = mCache?.farm.id ?? getLastCachedFarmId() ?? '';
  const optimisticRows = makeOfflineRecords(farmId, sourceText, records, 'munshi');

  if (mCache) {
    writeMunshiCache(code, {
      ...mCache,
      recent: [...optimisticRows, ...mCache.recent].slice(0, 25),
    });
  }

  if (farmId) {
    const fCache = readFarmCache(farmId);
    if (fCache) {
      writeFarmCache(farmId, {
        records: [...optimisticRows, ...(fCache.records ?? [])],
      });
    }
  }
}

async function executeLiveOutboxOp(op: OutboxOp): Promise<void> {
  const client = requireLiveClient();

  switch (op.op) {
    case 'munshiSubmit': {
      const { error } = await client.rpc('munshi_submit', {
        p_code: op.code.trim().toUpperCase(),
        p_pin: op.pin.trim(),
        p_source_text: op.sourceText,
        p_records: op.records,
      });
      if (error) throw new Error(error.message);
      return;
    }
    case 'insertOwnerRecords': {
      const rows = op.records.map((rec) => ({
        farm_id: op.farmId,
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
        source_text: op.sourceText || null,
        matched_phrase: rec.matched_phrase,
        ...(rec.extra ? { extra: rec.extra } : {}),
        created_by: 'owner' as const,
      }));
      const { error } = await client.from('records').insert(rows);
      if (error) throw new Error(error.message);
      return;
    }
    case 'resolveAlert': {
      const { error } = await client
        .from('alerts')
        .update({ resolved: true })
        .eq('id', op.alertId);
      if (error) throw new Error(error.message);
      return;
    }
    case 'updateFarm': {
      const { error } = await client.from('farms').update(op.patch).eq('id', op.farmId);
      if (error) throw new Error(error.message);
      return;
    }
    case 'upsertAnimal': {
      const basePayload = {
        farm_id: op.input.farm_id,
        tag: op.input.tag.trim(),
        name: op.input.name.trim(),
        breed: op.input.breed.trim(),
        kind: op.input.kind,
        status: op.input.status,
        milk_hold_until: op.input.milk_hold_until || null,
      };
      const payload =
        op.input.meta !== undefined ? { ...basePayload, meta: op.input.meta } : basePayload;
      if (op.input.id && !op.input.id.startsWith('offline-')) {
        const { error } = await client.from('animals').update(payload).eq('id', op.input.id);
        if (error) {
          if (error.message.toLowerCase().includes('meta') && op.input.meta !== undefined) {
            const { error: retryErr } = await client
              .from('animals')
              .update(basePayload)
              .eq('id', op.input.id);
            if (retryErr) throw new Error(retryErr.message);
            return;
          }
          throw new Error(error.message);
        }
      } else {
        const { error } = await client.from('animals').insert(payload);
        if (error) {
          if (error.message.toLowerCase().includes('meta') && op.input.meta !== undefined) {
            const { error: retryErr } = await client.from('animals').insert(basePayload);
            if (retryErr) throw new Error(retryErr.message);
            return;
          }
          throw new Error(error.message);
        }
      }
      return;
    }
    case 'upsertLoad': {
      const payload = {
        farm_id: op.input.farm_id,
        name: op.input.name.trim(),
        kind: op.input.kind,
        kw: Number(op.input.kw),
        hours: Number(op.input.hours),
        flexible: Boolean(op.input.flexible),
        default_start: op.input.default_start,
      };
      if (op.input.id && !op.input.id.startsWith('offline-')) {
        const { error } = await client.from('loads').update(payload).eq('id', op.input.id);
        if (error) throw new Error(error.message);
      } else {
        const { error } = await client.from('loads').insert(payload);
        if (error) throw new Error(error.message);
      }
      return;
    }
    case 'deleteLoad': {
      if (op.loadId.startsWith('offline-')) return;
      const { error } = await client.from('loads').delete().eq('id', op.loadId);
      if (error) throw new Error(error.message);
      return;
    }
  }
}

export async function flushOutbox(): Promise<void> {
  if (getDataMode() === 'demo') return;
  if (isOfflineNow()) return;
  if (!supabase || !isBackendConnected()) return;
  if (flushInFlight) return flushInFlight;

  const current = readOutbox();
  if (current.length === 0) return;

  flushInFlight = (async () => {
    const queue = readOutbox();
    let flushedAny = false;

    while (queue.length > 0) {
      if (isOfflineNow()) break;
      const head = queue[0];
      try {
        await withTimeout(executeLiveOutboxOp(head), 8000, 'Sync timed out');
        queue.shift();
        writeOutbox(queue);
        flushedAny = true;
      } catch (err) {
        if (isNetworkFailure(err)) {
          break;
        }
        // Drop invalid non-network operation so it doesn't wedge the queue
        queue.shift();
        writeOutbox(queue);
      }
    }

    if (flushedAny && queue.length === 0) {
      triggerSyncedNotice();
      syncListeners.forEach((cb) => cb());
    }
  })();

  try {
    await flushInFlight;
  } finally {
    flushInFlight = null;
  }
}

function ensureOutboxSyncLoop() {
  if (outboxTimerStarted || typeof window === 'undefined') return;
  outboxTimerStarted = true;
  setOutboxCountState(readOutbox().length);

  window.addEventListener('online', () => {
    void flushOutbox();
  });
  window.setInterval(() => {
    void flushOutbox();
  }, 20000);
}

ensureOutboxSyncLoop();

export async function getMyFarm(): Promise<Farm | null> {
  if (getDataMode() === 'demo') {
    return demoStore.getMyFarm();
  }

  const cachedId = getLastCachedFarmId();
  if (isOfflineNow()) {
    const cached = cachedId ? readFarmCache(cachedId)?.farm ?? null : null;
    if (cached) {
      setOfflineCachedState(true);
      return cached;
    }
  }

  try {
    const client = requireLiveClient();
    const { data: authData, error: authError } = await withTimeout(
      client.auth.getUser(),
      6000,
      'Auth check timed out',
    );
    if (authError) throw new Error(authError.message);
    if (!authData.user) return null;

    const { data, error } = await withTimeout(
      client
        .from('farms')
        .select('*')
        .eq('owner_id', authData.user.id)
        .limit(1)
        .maybeSingle(),
      6000,
      'Farm read timed out',
    );

    if (error) throw new Error(error.message);
    const farm = data as Farm | null;
    if (farm) {
      writeFarmCache(farm.id, { farm });
    }
    setOfflineCachedState(false);
    return farm;
  } catch (err) {
    if (isNetworkFailure(err) && cachedId) {
      const cached = readFarmCache(cachedId)?.farm ?? null;
      if (cached) {
        setOfflineCachedState(true);
        return cached;
      }
    }
    throw err;
  }
}

export async function getAnimals(farmId: string): Promise<Animal[]> {
  if (getDataMode() === 'demo') {
    return demoStore.getAnimals(farmId);
  }

  if (isOfflineNow()) {
    const cached = readFarmCache(farmId)?.animals;
    if (cached) {
      setOfflineCachedState(true);
      return cached;
    }
  }

  try {
    const client = requireLiveClient();
    const { data, error } = await client
      .from('animals')
      .select('*')
      .eq('farm_id', farmId)
      .order('tag', { ascending: true });

    if (error) throw new Error(error.message);
    const rows = (data ?? []) as Animal[];
    writeFarmCache(farmId, { animals: rows });
    setOfflineCachedState(false);
    return rows;
  } catch (err) {
    if (isNetworkFailure(err)) {
      const cached = readFarmCache(farmId)?.animals;
      if (cached) {
        setOfflineCachedState(true);
        return cached;
      }
    }
    throw err;
  }
}

export async function getRecentRecords(farmId: string, days = 31): Promise<FarmRecord[]> {
  if (getDataMode() === 'demo') {
    return demoStore.getRecentRecords(farmId, days);
  }

  if (isOfflineNow()) {
    const cached = readFarmCache(farmId)?.records;
    if (cached) {
      setOfflineCachedState(true);
      return cached;
    }
  }

  try {
    const client = requireLiveClient();
    const cutoff = new Date();
    cutoff.setDate(cutoff.getDate() - days);

    const { data, error } = await client
      .from('records')
      .select('*')
      .eq('farm_id', farmId)
      .gte('created_at', cutoff.toISOString())
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    const rows = (data ?? []) as FarmRecord[];
    writeFarmCache(farmId, { records: rows });
    setOfflineCachedState(false);
    return rows;
  } catch (err) {
    if (isNetworkFailure(err)) {
      const cached = readFarmCache(farmId)?.records;
      if (cached) {
        setOfflineCachedState(true);
        return cached;
      }
    }
    throw err;
  }
}

export async function getOpenAlerts(farmId: string): Promise<FarmAlert[]> {
  if (getDataMode() === 'demo') {
    return demoStore.getOpenAlerts(farmId);
  }

  if (isOfflineNow()) {
    const cached = readFarmCache(farmId)?.alerts;
    if (cached) {
      setOfflineCachedState(true);
      return cached;
    }
  }

  try {
    const client = requireLiveClient();
    const { data, error } = await client
      .from('alerts')
      .select('*')
      .eq('farm_id', farmId)
      .eq('resolved', false)
      .order('created_at', { ascending: false });

    if (error) throw new Error(error.message);
    const rows = (data ?? []) as FarmAlert[];
    writeFarmCache(farmId, { alerts: rows });
    setOfflineCachedState(false);
    return rows;
  } catch (err) {
    if (isNetworkFailure(err)) {
      const cached = readFarmCache(farmId)?.alerts;
      if (cached) {
        setOfflineCachedState(true);
        return cached;
      }
    }
    throw err;
  }
}

export async function getLoads(farmId: string): Promise<FarmLoad[]> {
  if (getDataMode() === 'demo') {
    return demoStore.getLoads(farmId);
  }

  if (isOfflineNow()) {
    const cached = readFarmCache(farmId)?.loads;
    if (cached) {
      setOfflineCachedState(true);
      return cached;
    }
  }

  try {
    const client = requireLiveClient();
    const { data, error } = await client
      .from('loads')
      .select('*')
      .eq('farm_id', farmId)
      .order('default_start', { ascending: true });

    if (error) throw new Error(error.message);
    const rows = (data ?? []) as FarmLoad[];
    writeFarmCache(farmId, { loads: rows });
    setOfflineCachedState(false);
    return rows;
  } catch (err) {
    if (isNetworkFailure(err)) {
      const cached = readFarmCache(farmId)?.loads;
      if (cached) {
        setOfflineCachedState(true);
        return cached;
      }
    }
    throw err;
  }
}

export async function resolveAlert(alertId: string): Promise<FarmAlert> {
  if (getDataMode() === 'demo') {
    return demoStore.resolveAlert(alertId);
  }

  const queueOffline = (): FarmAlert => {
    const farmId = getLastCachedFarmId() ?? '';
    const cache = farmId ? readFarmCache(farmId) : null;
    const existing = cache?.alerts?.find((a) => a.id === alertId);
    const optimistic: FarmAlert = existing
      ? { ...existing, resolved: true }
      : {
          id: alertId,
          farm_id: farmId,
          animal_id: null,
          kind: 'health',
          reason: '',
          source_phrase: null,
          resolved: true,
          created_at: new Date().toISOString(),
        };
    if (farmId && cache?.alerts) {
      writeFarmCache(farmId, {
        alerts: cache.alerts.filter((a) => a.id !== alertId),
      });
    }
    enqueueOutbox({
      id: `op-${Date.now()}`,
      op: 'resolveAlert',
      farmId,
      alertId,
      queuedAt: new Date().toISOString(),
    });
    return optimistic;
  };

  if (isOfflineNow()) {
    return queueOffline();
  }

  try {
    const client = requireLiveClient();
    const { data, error } = await client
      .from('alerts')
      .update({ resolved: true })
      .eq('id', alertId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    return data as FarmAlert;
  } catch (err) {
    if (isNetworkFailure(err)) {
      return queueOffline();
    }
    throw err;
  }
}

export async function updateRecord(id: string, patch: Partial<FarmRecord>): Promise<FarmRecord> {
  if (getDataMode() === 'demo') {
    return demoStore.updateRecord(id, patch);
  }
  const client = requireLiveClient();
  const { data, error } = await client
    .from('records')
    .update(patch)
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as FarmRecord;
}

export async function deleteRecord(id: string): Promise<void> {
  if (getDataMode() === 'demo') {
    return demoStore.deleteRecord(id);
  }
  const client = requireLiveClient();
  const { error } = await client.from('records').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

export async function reopenAlert(alertId: string): Promise<FarmAlert> {
  if (getDataMode() === 'demo') {
    return demoStore.reopenAlert(alertId);
  }
  const client = requireLiveClient();
  const { data, error } = await client
    .from('alerts')
    .update({ resolved: false })
    .eq('id', alertId)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as FarmAlert;
}

export async function archiveAnimal(
  id: string,
  reason: 'sold' | 'died' | 'moved',
): Promise<Animal> {
  if (getDataMode() === 'demo') {
    return demoStore.archiveAnimal(id, reason);
  }
  const client = requireLiveClient();
  const { data: current, error: fetchErr } = await client
    .from('animals')
    .select('*')
    .eq('id', id)
    .single();
  if (fetchErr) throw new Error(fetchErr.message);
  const animal = current as Animal;
  const nextMeta = {
    ...(animal.meta || {}),
    archived: true,
    archive_reason: reason,
    archived_on: new Date().toISOString(),
  };
  const { data, error } = await client
    .from('animals')
    .update({ meta: nextMeta })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Animal;
}

export async function restoreAnimal(id: string): Promise<Animal> {
  if (getDataMode() === 'demo') {
    return demoStore.restoreAnimal(id);
  }
  const client = requireLiveClient();
  const { data: current, error: fetchErr } = await client
    .from('animals')
    .select('*')
    .eq('id', id)
    .single();
  if (fetchErr) throw new Error(fetchErr.message);
  const animal = current as Animal;
  const nextMeta = {
    ...(animal.meta || {}),
    archived: false,
    archive_reason: undefined,
    archived_on: undefined,
  };
  const { data, error } = await client
    .from('animals')
    .update({ meta: nextMeta })
    .eq('id', id)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Animal;
}

export async function munshiUndoLast(code: string, pin: string): Promise<{ undone: number }> {
  if (getDataMode() === 'demo') {
    return demoStore.munshiUndoLast(code, pin);
  }
  const client = requireLiveClient();
  const { data, error } = await client.rpc('munshi_undo_last', {
    p_code: code.trim().toUpperCase(),
    p_pin: pin.trim(),
  });
  if (error) throw new Error(error.message);
  if (typeof data === 'number') return { undone: data };
  if (data && typeof data === 'object' && 'undone' in data) {
    return { undone: Number((data as { undone: number }).undone) || 1 };
  }
  return { undone: 1 };
}


export async function updateFarm(
  farmId: string,
  patch: Partial<Omit<Farm, 'id' | 'owner_id'>>,
): Promise<Farm> {
  if (getDataMode() === 'demo') {
    return demoStore.updateFarm(farmId, patch);
  }

  const queueOffline = (): Farm => {
    const cache = readFarmCache(farmId);
    const optimistic: Farm = {
      ...(cache?.farm ?? {
        id: farmId,
        owner_id: '',
        name: 'My Farm',
        district: 'Okara',
        code: '',
        munshi_pin: '1234',
        milk_price_pkr: 220,
        tariff_pkr: 55,
        solar_kw: 25,
        load_shedding: [],
        schedule: null,
        plan: 'farm',
        language: 'en',
      }),
      ...patch,
    };
    writeFarmCache(farmId, { farm: optimistic });
    enqueueOutbox({
      id: `op-${Date.now()}`,
      op: 'updateFarm',
      farmId,
      patch,
      queuedAt: new Date().toISOString(),
    });
    return optimistic;
  };

  if (isOfflineNow()) {
    return queueOffline();
  }

  try {
    const client = requireLiveClient();
    const { data, error } = await client
      .from('farms')
      .update(patch)
      .eq('id', farmId)
      .select('*')
      .single();

    if (error) throw new Error(error.message);
    const updated = data as Farm;
    writeFarmCache(farmId, { farm: updated });
    return updated;
  } catch (err) {
    if (isNetworkFailure(err)) {
      return queueOffline();
    }
    throw err;
  }
}

export type UpsertAnimalInput = {
  id?: string;
  farm_id: string;
  tag: string;
  name: string;
  breed: string;
  kind: 'cow' | 'buffalo';
  status: 'milking' | 'dry' | 'sick';
  milk_hold_until?: string | null;
  meta?: Animal['meta'] | null;
};

export async function upsertAnimal(input: UpsertAnimalInput): Promise<Animal> {
  if (getDataMode() === 'demo') {
    return demoStore.upsertAnimal(input);
  }

  const queueOffline = (): Animal => {
    const cache = readFarmCache(input.farm_id);
    const list = cache?.animals ? [...cache.animals] : [];
    const existing = input.id ? list.find((a) => a.id === input.id) : undefined;
    const optimistic: Animal = {
      id: input.id || `offline-animal-${Date.now()}`,
      farm_id: input.farm_id,
      tag: input.tag.trim(),
      name: input.name.trim(),
      breed: input.breed.trim(),
      kind: input.kind,
      status: input.status,
      milk_hold_until: input.milk_hold_until || null,
      meta: input.meta !== undefined ? input.meta : existing?.meta ?? null,
    };
    const idx = list.findIndex((a) => a.id === optimistic.id);
    if (idx === -1) list.push(optimistic);
    else list[idx] = optimistic;
    writeFarmCache(input.farm_id, { animals: list });
    enqueueOutbox({
      id: `op-${Date.now()}`,
      op: 'upsertAnimal',
      input,
      queuedAt: new Date().toISOString(),
    });
    return optimistic;
  };

  if (isOfflineNow()) {
    return queueOffline();
  }

  try {
    const client = requireLiveClient();
    const basePayload = {
      farm_id: input.farm_id,
      tag: input.tag.trim(),
      name: input.name.trim(),
      breed: input.breed.trim(),
      kind: input.kind,
      status: input.status,
      milk_hold_until: input.milk_hold_until || null,
    };
    const payload =
      input.meta !== undefined ? { ...basePayload, meta: input.meta } : basePayload;

    if (input.id) {
      const { data, error } = await client
        .from('animals')
        .update(payload)
        .eq('id', input.id)
        .select('*')
        .single();
      if (error) {
        if (error.message.toLowerCase().includes('meta') && input.meta !== undefined) {
          const { data: retryData, error: retryErr } = await client
            .from('animals')
            .update(basePayload)
            .eq('id', input.id)
            .select('*')
            .single();
          if (retryErr) throw new Error(retryErr.message);
          return { ...(retryData as Animal), meta: input.meta };
        }
        throw new Error(error.message);
      }
      return data as Animal;
    }

    const { data, error } = await client
      .from('animals')
      .insert(payload)
      .select('*')
      .single();
    if (error) {
      if (error.message.toLowerCase().includes('meta') && input.meta !== undefined) {
        const { data: retryData, error: retryErr } = await client
          .from('animals')
          .insert(basePayload)
          .select('*')
          .single();
        if (retryErr) throw new Error(retryErr.message);
        return { ...(retryData as Animal), meta: input.meta };
      }
      throw new Error(error.message);
    }
    return data as Animal;
  } catch (err) {
    if (isNetworkFailure(err)) {
      return queueOffline();
    }
    throw err;
  }
}

export type UpsertLoadInput = {
  id?: string;
  farm_id: string;
  name: string;
  kind: FarmLoad['kind'];
  kw: number;
  hours: number;
  flexible: boolean;
  default_start: string;
};

export async function upsertLoad(input: UpsertLoadInput): Promise<FarmLoad> {
  if (getDataMode() === 'demo') {
    return demoStore.upsertLoad(input);
  }

  const queueOffline = (): FarmLoad => {
    const optimistic: FarmLoad = {
      id: input.id || `offline-load-${Date.now()}`,
      farm_id: input.farm_id,
      name: input.name.trim(),
      kind: input.kind,
      kw: Number(input.kw),
      hours: Number(input.hours),
      flexible: Boolean(input.flexible),
      default_start: input.default_start,
    };
    const cache = readFarmCache(input.farm_id);
    const list = cache?.loads ? [...cache.loads] : [];
    const idx = list.findIndex((l) => l.id === optimistic.id);
    if (idx === -1) list.push(optimistic);
    else list[idx] = optimistic;
    writeFarmCache(input.farm_id, { loads: list });
    enqueueOutbox({
      id: `op-${Date.now()}`,
      op: 'upsertLoad',
      input,
      queuedAt: new Date().toISOString(),
    });
    return optimistic;
  };

  if (isOfflineNow()) {
    return queueOffline();
  }

  try {
    const client = requireLiveClient();
    const payload = {
      farm_id: input.farm_id,
      name: input.name.trim(),
      kind: input.kind,
      kw: Number(input.kw),
      hours: Number(input.hours),
      flexible: Boolean(input.flexible),
      default_start: input.default_start,
    };

    if (input.id) {
      const { data, error } = await client
        .from('loads')
        .update(payload)
        .eq('id', input.id)
        .select('*')
        .single();
      if (error) throw new Error(error.message);
      return data as FarmLoad;
    }

    const { data, error } = await client
      .from('loads')
      .insert(payload)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as FarmLoad;
  } catch (err) {
    if (isNetworkFailure(err)) {
      return queueOffline();
    }
    throw err;
  }
}

export async function deleteLoad(loadId: string): Promise<void> {
  if (getDataMode() === 'demo') {
    return demoStore.deleteLoad(loadId);
  }

  const queueOffline = () => {
    const farmId = getLastCachedFarmId() ?? '';
    if (farmId) {
      const cache = readFarmCache(farmId);
      if (cache?.loads) {
        writeFarmCache(farmId, {
          loads: cache.loads.filter((l) => l.id !== loadId),
        });
      }
    }
    enqueueOutbox({
      id: `op-${Date.now()}`,
      op: 'deleteLoad',
      farmId,
      loadId,
      queuedAt: new Date().toISOString(),
    });
  };

  if (isOfflineNow()) {
    queueOffline();
    return;
  }

  try {
    const client = requireLiveClient();
    const { error } = await client.from('loads').delete().eq('id', loadId);
    if (error) throw new Error(error.message);
  } catch (err) {
    if (isNetworkFailure(err)) {
      queueOffline();
      return;
    }
    throw err;
  }
}

export async function munshiJoin(code: string, pin: string): Promise<MunshiJoinResult> {
  if (getDataMode() === 'demo') {
    return demoStore.munshiJoin(code, pin);
  }

  const normalizedCode = code.trim().toUpperCase();
  if (isOfflineNow()) {
    const cached = readMunshiCache(normalizedCode);
    if (cached && cached.farm.munshi_pin === pin.trim()) {
      setOfflineCachedState(true);
      return cached;
    }
  }

  try {
    const client = requireLiveClient();
    const { data, error } = await withTimeout(
      client.rpc('munshi_join', {
        p_code: normalizedCode,
        p_pin: pin.trim(),
      }),
      6000,
      'Munshi join timed out',
    );

    if (error) {
      if (error.message.includes('WRONG_CODE_OR_PIN')) {
        throw new Error('WRONG_CODE_OR_PIN');
      }
      throw new Error(error.message);
    }

    if (!data || typeof data !== 'object') {
      throw new Error('WRONG_CODE_OR_PIN');
    }

    const payload = data as {
      farm?: Farm;
      animals?: Animal[];
      recent?: FarmRecord[];
      error?: string;
    };

    if (payload.error === 'WRONG_CODE_OR_PIN' || !payload.farm) {
      throw new Error('WRONG_CODE_OR_PIN');
    }

    const result: MunshiJoinResult = {
      farm: payload.farm,
      animals: Array.isArray(payload.animals) ? payload.animals : [],
      recent: Array.isArray(payload.recent) ? payload.recent : [],
    };
    writeMunshiCache(normalizedCode, result);
    setOfflineCachedState(false);
    return result;
  } catch (err) {
    if (isNetworkFailure(err)) {
      const cached = readMunshiCache(normalizedCode);
      if (cached && cached.farm.munshi_pin === pin.trim()) {
        setOfflineCachedState(true);
        return cached;
      }
      // Fall back to demo seed seamlessly if live munshi join cannot reach network and no cache exists
      if (normalizedCode === 'OKARA1') {
        return demoStore.munshiJoin(code, pin);
      }
    }
    throw err;
  }
}

export async function munshiSubmit(
  code: string,
  pin: string,
  sourceText: string,
  records: ParsedRecord[],
): Promise<{ saved: number }> {
  if (getDataMode() === 'demo') {
    return demoStore.munshiSubmit(code, pin, sourceText, records);
  }

  const queueOffline = (): { saved: number } => {
    applyOptimisticMunshiSubmit(code, sourceText, records);
    enqueueOutbox({
      id: `op-${Date.now()}`,
      op: 'munshiSubmit',
      code: code.trim().toUpperCase(),
      pin: pin.trim(),
      sourceText,
      records,
      queuedAt: new Date().toISOString(),
    });
    return { saved: records.length };
  };

  if (isOfflineNow()) {
    return queueOffline();
  }

  try {
    const client = requireLiveClient();
    const { data, error } = await withTimeout(
      client.rpc('munshi_submit', {
        p_code: code.trim().toUpperCase(),
        p_pin: pin.trim(),
        p_source_text: sourceText,
        p_records: records,
      }),
      8000,
      'Submit timed out',
    );

    if (error) {
      if (error.message.includes('WRONG_CODE_OR_PIN')) {
        throw new Error('WRONG_CODE_OR_PIN');
      }
      throw new Error(error.message);
    }

    if (typeof data === 'number') {
      return { saved: data };
    }

    if (data && typeof data === 'object' && 'saved' in data) {
      return { saved: Number((data as { saved: number }).saved) || records.length };
    }

    return { saved: records.length };
  } catch (err) {
    if (isNetworkFailure(err)) {
      return queueOffline();
    }
    throw err;
  }
}

export async function insertOwnerRecords(
  farmId: string,
  sourceText: string,
  records: ParsedRecord[],
): Promise<FarmRecord[]> {
  if (getDataMode() === 'demo') {
    return demoStore.insertOwnerRecords(farmId, sourceText, records);
  }

  const queueOffline = (): FarmRecord[] => {
    const optimistic = makeOfflineRecords(farmId, sourceText, records, 'owner');
    const cache = readFarmCache(farmId);
    if (cache) {
      writeFarmCache(farmId, {
        records: [...optimistic, ...(cache.records ?? [])],
      });
    }
    enqueueOutbox({
      id: `op-${Date.now()}`,
      op: 'insertOwnerRecords',
      farmId,
      sourceText,
      records,
      queuedAt: new Date().toISOString(),
    });
    return optimistic;
  };

  if (isOfflineNow()) {
    return queueOffline();
  }

  try {
    const client = requireLiveClient();
    const rows = records.map((rec) => ({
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
      ...(rec.extra ? { extra: rec.extra } : {}),
      created_by: 'owner' as const,
    }));

    const { data, error } = await client.from('records').insert(rows).select('*');
    if (error) throw new Error(error.message);
    return (data ?? []) as FarmRecord[];
  } catch (err) {
    if (isNetworkFailure(err)) {
      return queueOffline();
    }
    throw err;
  }
}

export interface LiveArrivalNotice {
  id: string;
  time: string;
  sourceLabel: 'munshi' | 'owner' | 'system';
  summary: string;
  animalIds: string[];
}

export interface FarmDataState {
  farm: Farm | null;
  animals: Animal[];
  records: FarmRecord[];
  alerts: FarmAlert[];
  loads: FarmLoad[];
  loading: boolean;
  error: string | null;
  latestArrival: LiveArrivalNotice | null;
  highlightedAnimalIds: string[];
  dismissArrival: () => void;
  refresh: () => Promise<void>;
  setFarmLocal: (farm: Farm) => void;
  removeAlertLocal: (alertId: string) => void;
  upsertAnimalLocal: (animal: Animal) => void;
  upsertLoadLocal: (load: FarmLoad) => void;
  removeLoadLocal: (loadId: string) => void;
  appendRecordsLocal: (newRecords: FarmRecord[]) => void;
}

function buildArrivalSummary(
  incomingRecords: FarmRecord[],
  incomingAlerts: FarmAlert[],
  animals: Animal[],
): string {
  const nameById = new Map<string, string>();
  for (const a of animals) nameById.set(a.id, a.name);

  const parts: string[] = [];

  for (const rec of incomingRecords) {
    const animalName = rec.animal_id ? nameById.get(rec.animal_id) : null;
    if (rec.type === 'milk' && rec.litres !== null) {
      parts.push(
        `${animalName ? `${animalName} ` : ''}${Number(rec.litres).toFixed(1).replace(/\.0$/, '')} L`,
      );
    } else if (rec.type === 'treatment' && rec.medicine) {
      parts.push(
        `${animalName ? `${animalName} ` : ''}${rec.medicine}${
          rec.withdrawal_days ? ` (${rec.withdrawal_days}d hold)` : ''
        }`,
      );
    } else if (rec.type === 'feed' || rec.type === 'expense') {
      const itemLabel = rec.item ?? rec.type;
      const amt = rec.amount_pkr ? ` Rs ${Math.round(rec.amount_pkr).toLocaleString('en-PK')}` : '';
      parts.push(`${itemLabel}${amt}`);
    } else if (rec.type === 'sale') {
      const litresStr = rec.litres ? `${rec.litres} L` : '';
      parts.push(`Sale ${litresStr}`.trim());
    } else if (rec.type === 'health' && rec.symptom && incomingAlerts.length === 0) {
      parts.push(`${animalName ? `${animalName} ` : ''}${rec.symptom}`);
    }
  }

  for (const al of incomingAlerts) {
    if (al.kind === 'health' || al.kind === 'milk_drop' || al.kind === 'treatment') {
      const label =
        al.reason.toLowerCase().includes('fever') || al.reason.toLowerCase().includes('bukhar')
          ? 'fever alert'
          : al.reason;
      parts.push(label);
    } else {
      parts.push(al.reason);
    }
  }

  return parts.slice(0, 4).join(', ') || 'Register updated';
}

export function useFarmData(): FarmDataState {
  const [farm, setFarm] = useState<Farm | null>(null);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [records, setRecords] = useState<FarmRecord[]>([]);
  const [alerts, setAlerts] = useState<FarmAlert[]>([]);
  const [loads, setLoads] = useState<FarmLoad[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [modeState, setModeState] = useState(() => getDataMode());

  const [latestArrival, setLatestArrival] = useState<LiveArrivalNotice | null>(null);
  const [highlightedAnimalIds, setHighlightedAnimalIds] = useState<string[]>([]);

  const animalsRef = useRef<Animal[]>([]);
  animalsRef.current = animals;

  const pendingRecordsRef = useRef<FarmRecord[]>([]);
  const pendingAlertsRef = useRef<FarmAlert[]>([]);
  const flushTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const triggerArrival = useCallback(
    (
      recBatch: FarmRecord[],
      alertBatch: FarmAlert[],
      sourceOverride?: 'munshi' | 'owner' | 'system',
    ) => {
      if (recBatch.length === 0 && alertBatch.length === 0) return;

      const now = new Date();
      const hh = String(now.getHours()).padStart(2, '0');
      const mm = String(now.getMinutes()).padStart(2, '0');
      const affectedIds = Array.from(
        new Set(
          [...recBatch.map((r) => r.animal_id), ...alertBatch.map((a) => a.animal_id)].filter(
            (id): id is string => Boolean(id),
          ),
        ),
      );

      const primarySource =
        sourceOverride ??
        recBatch.find((r) => r.created_by === 'munshi')?.created_by ??
        recBatch[0]?.created_by ??
        'munshi';

      const summary = buildArrivalSummary(recBatch, alertBatch, animalsRef.current);

      setLatestArrival({
        id: `${now.getTime()}-${Math.random().toString(36).slice(2, 6)}`,
        time: `${hh}:${mm}`,
        sourceLabel: primarySource,
        summary,
        animalIds: affectedIds,
      });

      if (affectedIds.length > 0) {
        setHighlightedAnimalIds(affectedIds);
        if (highlightTimerRef.current !== null) {
          window.clearTimeout(highlightTimerRef.current);
        }
        highlightTimerRef.current = window.setTimeout(() => {
          setHighlightedAnimalIds([]);
          highlightTimerRef.current = null;
        }, 5000);
      }
    },
    [],
  );

  const loadAll = useCallback(async () => {
    setError(null);
    try {
      const resolvedMode = await initDataSource();
      setModeState(resolvedMode);

      const currentFarm = await getMyFarm();
      setFarm(currentFarm);
      if (!currentFarm) {
        setAnimals([]);
        setRecords([]);
        setAlerts([]);
        setLoads([]);
        setLoading(false);
        return;
      }

      const [animalRows, recordRows, alertRows, loadRows] = await Promise.all([
        getAnimals(currentFarm.id),
        getRecentRecords(currentFarm.id, 400),
        getOpenAlerts(currentFarm.id),
        getLoads(currentFarm.id),
      ]);

      setAnimals(animalRows);
      setRecords(recordRows);
      setAlerts(alertRows);
      setLoads(loadRows);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load farm data.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  useEffect(() => {
    const unsubStatus = subscribeDataStatus((snap) => {
      if (snap.mode !== modeState) {
        setModeState(snap.mode);
        setLoading(true);
        void loadAll();
      }
    });
    const unsubSync = registerSyncRefreshListener(() => {
      void loadAll();
    });
    return () => {
      unsubStatus();
      unsubSync();
    };
  }, [loadAll, modeState]);

  useEffect(() => {
    if (!farm?.id) return;
    const farmId = farm.id;

    if (modeState === 'demo') {
      let prevRecordIds = new Set(records.map((r) => r.id));
      let prevAlertIds = new Set(alerts.map((a) => a.id));

      return demoStore.subscribeDemoEvents((evt) => {
        if (evt.farmId !== farmId) return;
        void Promise.all([
          demoStore.getMyFarm(),
          demoStore.getAnimals(farmId),
          demoStore.getRecentRecords(farmId, 400),
          demoStore.getOpenAlerts(farmId),
          demoStore.getLoads(farmId),
        ]).then(([f, a, r, al, l]) => {
          if (f) setFarm(f);
          setAnimals(a);
          setRecords(r);
          setAlerts(al);
          setLoads(l);

          const freshRecs =
            evt.newRecords.length > 0
              ? evt.newRecords
              : r.filter((item) => !prevRecordIds.has(item.id));
          const freshAlerts =
            evt.newAlerts.length > 0
              ? evt.newAlerts
              : al.filter((item) => !prevAlertIds.has(item.id));

          prevRecordIds = new Set(r.map((item) => item.id));
          prevAlertIds = new Set(al.map((item) => item.id));

          if (freshRecs.length > 0 || freshAlerts.length > 0) {
            triggerArrival(freshRecs, freshAlerts, evt.sourceLabel);
          }
        });
      });
    }

    const client = supabase;
    if (!client) return;

    const scheduleArrivalFlush = () => {
      if (flushTimerRef.current !== null) {
        window.clearTimeout(flushTimerRef.current);
      }
      flushTimerRef.current = window.setTimeout(() => {
        const recBatch = [...pendingRecordsRef.current];
        const alertBatch = [...pendingAlertsRef.current];
        pendingRecordsRef.current = [];
        pendingAlertsRef.current = [];
        flushTimerRef.current = null;
        triggerArrival(recBatch, alertBatch);
      }, 350);
    };

    const channel = client
      .channel(`sunbarn-farm-${farmId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'records', filter: `farm_id=eq.${farmId}` },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            pendingRecordsRef.current.push(payload.new as FarmRecord);
            scheduleArrivalFlush();
          }
          void getRecentRecords(farmId, 400).then(setRecords).catch(() => {});
          void getAnimals(farmId).then(setAnimals).catch(() => {});
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'alerts', filter: `farm_id=eq.${farmId}` },
        (payload) => {
          if (payload.eventType === 'INSERT' && payload.new) {
            pendingAlertsRef.current.push(payload.new as FarmAlert);
            scheduleArrivalFlush();
          }
          void getOpenAlerts(farmId).then(setAlerts).catch(() => {});
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'animals', filter: `farm_id=eq.${farmId}` },
        () => {
          void getAnimals(farmId).then(setAnimals).catch(() => {});
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'loads', filter: `farm_id=eq.${farmId}` },
        () => {
          void getLoads(farmId).then(setLoads).catch(() => {});
        },
      )
      .subscribe();

    return () => {
      if (flushTimerRef.current !== null) window.clearTimeout(flushTimerRef.current);
      if (highlightTimerRef.current !== null) window.clearTimeout(highlightTimerRef.current);
      void client.removeChannel(channel);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farm?.id, modeState, triggerArrival]);

  const dismissArrival = useCallback(() => {
    setLatestArrival(null);
  }, []);

  const setFarmLocal = useCallback((nextFarm: Farm) => {
    setFarm(nextFarm);
  }, []);

  const removeAlertLocal = useCallback((alertId: string) => {
    setAlerts((prev) => prev.filter((item) => item.id !== alertId));
  }, []);

  const upsertAnimalLocal = useCallback((saved: Animal) => {
    setAnimals((prev) => {
      const idx = prev.findIndex((item) => item.id === saved.id);
      if (idx === -1) {
        return [...prev, saved].sort((a, b) => a.tag.localeCompare(b.tag));
      }
      const next = [...prev];
      next[idx] = saved;
      return next;
    });
  }, []);

  const upsertLoadLocal = useCallback((saved: FarmLoad) => {
    setLoads((prev) => {
      const idx = prev.findIndex((item) => item.id === saved.id);
      if (idx === -1) {
        return [...prev, saved].sort((a, b) => a.default_start.localeCompare(b.default_start));
      }
      const next = [...prev];
      next[idx] = saved;
      return next;
    });
  }, []);

  const removeLoadLocal = useCallback((loadId: string) => {
    setLoads((prev) => prev.filter((item) => item.id !== loadId));
  }, []);

  const appendRecordsLocal = useCallback((newRecords: FarmRecord[]) => {
    if (newRecords.length === 0) return;
    setRecords((prev) => {
      const seen = new Set(newRecords.map((r) => r.id));
      const merged = [...newRecords, ...prev.filter((r) => !seen.has(r.id))];
      merged.sort((a, b) => b.created_at.localeCompare(a.created_at));
      return merged;
    });
  }, []);

  return {
    farm,
    animals,
    records,
    alerts,
    loads,
    loading,
    error,
    latestArrival,
    highlightedAnimalIds,
    dismissArrival,
    refresh: loadAll,
    setFarmLocal,
    removeAlertLocal,
    upsertAnimalLocal,
    upsertLoadLocal,
    removeLoadLocal,
    appendRecordsLocal,
  };
}
