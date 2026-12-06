import { useCallback, useEffect, useRef, useState } from 'react';
import { isBackendConnected, supabase } from '../lib/supabase';
import type { Animal, Farm, FarmAlert, FarmLoad, FarmRecord } from '../types/farm';
import type { ParsedRecord } from './ai';

function requireClient() {
  if (!supabase || !isBackendConnected()) {
    throw new Error('Backend not connected yet.');
  }
  return supabase;
}

export async function getMyFarm(): Promise<Farm | null> {
  const client = requireClient();
  const { data: authData, error: authError } = await client.auth.getUser();
  if (authError) throw new Error(authError.message);
  if (!authData.user) return null;

  const { data, error } = await client
    .from('farms')
    .select('*')
    .eq('owner_id', authData.user.id)
    .limit(1)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as Farm | null;
}

export async function getAnimals(farmId: string): Promise<Animal[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('animals')
    .select('*')
    .eq('farm_id', farmId)
    .order('tag', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as Animal[];
}

export async function getRecentRecords(farmId: string, days = 8): Promise<FarmRecord[]> {
  const client = requireClient();
  const cutoff = new Date();
  cutoff.setDate(cutoff.getDate() - days);

  const { data, error } = await client
    .from('records')
    .select('*')
    .eq('farm_id', farmId)
    .gte('created_at', cutoff.toISOString())
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as FarmRecord[];
}

export async function getOpenAlerts(farmId: string): Promise<FarmAlert[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('alerts')
    .select('*')
    .eq('farm_id', farmId)
    .eq('resolved', false)
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return (data ?? []) as FarmAlert[];
}

export async function getLoads(farmId: string): Promise<FarmLoad[]> {
  const client = requireClient();
  const { data, error } = await client
    .from('loads')
    .select('*')
    .eq('farm_id', farmId)
    .order('default_start', { ascending: true });

  if (error) throw new Error(error.message);
  return (data ?? []) as FarmLoad[];
}

export async function resolveAlert(alertId: string): Promise<FarmAlert> {
  const client = requireClient();
  const { data, error } = await client
    .from('alerts')
    .update({ resolved: true })
    .eq('id', alertId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as FarmAlert;
}

export async function updateFarm(
  farmId: string,
  patch: Partial<Omit<Farm, 'id' | 'owner_id'>>,
): Promise<Farm> {
  const client = requireClient();
  const { data, error } = await client
    .from('farms')
    .update(patch)
    .eq('id', farmId)
    .select('*')
    .single();

  if (error) throw new Error(error.message);
  return data as Farm;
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
};

export async function upsertAnimal(input: UpsertAnimalInput): Promise<Animal> {
  const client = requireClient();
  const payload = {
    farm_id: input.farm_id,
    tag: input.tag.trim(),
    name: input.name.trim(),
    breed: input.breed.trim(),
    kind: input.kind,
    status: input.status,
    milk_hold_until: input.milk_hold_until || null,
  };

  if (input.id) {
    const { data, error } = await client
      .from('animals')
      .update(payload)
      .eq('id', input.id)
      .select('*')
      .single();
    if (error) throw new Error(error.message);
    return data as Animal;
  }

  const { data, error } = await client
    .from('animals')
    .insert(payload)
    .select('*')
    .single();
  if (error) throw new Error(error.message);
  return data as Animal;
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
  const client = requireClient();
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
}

export async function deleteLoad(loadId: string): Promise<void> {
  const client = requireClient();
  const { error } = await client.from('loads').delete().eq('id', loadId);
  if (error) throw new Error(error.message);
}

export interface MunshiJoinResult {
  farm: Farm;
  animals: Animal[];
  recent: FarmRecord[];
}

export async function munshiJoin(code: string, pin: string): Promise<MunshiJoinResult> {
  const client = requireClient();
  const { data, error } = await client.rpc('munshi_join', {
    p_code: code.trim().toUpperCase(),
    p_pin: pin.trim(),
  });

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

  return {
    farm: payload.farm,
    animals: Array.isArray(payload.animals) ? payload.animals : [],
    recent: Array.isArray(payload.recent) ? payload.recent : [],
  };
}

export async function munshiSubmit(
  code: string,
  pin: string,
  sourceText: string,
  records: ParsedRecord[],
): Promise<{ saved: number }> {
  const client = requireClient();
  const { data, error } = await client.rpc('munshi_submit', {
    p_code: code.trim().toUpperCase(),
    p_pin: pin.trim(),
    p_source_text: sourceText,
    p_records: records,
  });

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
}

export async function insertOwnerRecords(
  farmId: string,
  sourceText: string,
  records: ParsedRecord[],
): Promise<FarmRecord[]> {
  const client = requireClient();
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
    created_by: 'owner' as const,
  }));

  const { data, error } = await client.from('records').insert(rows).select('*');
  if (error) throw new Error(error.message);
  return (data ?? []) as FarmRecord[];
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
    } else if (rec.type === 'health' && rec.symptom && incomingAlerts.length === 0) {
      parts.push(`${animalName ? `${animalName} ` : ''}${rec.symptom}`);
    }
  }

  for (const al of incomingAlerts) {
    if (al.kind === 'health' || al.kind === 'milk_drop' || al.kind === 'treatment') {
      const label = al.reason.toLowerCase().includes('fever') || al.reason.toLowerCase().includes('bukhar')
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

  const [latestArrival, setLatestArrival] = useState<LiveArrivalNotice | null>(null);
  const [highlightedAnimalIds, setHighlightedAnimalIds] = useState<string[]>([]);

  const animalsRef = useRef<Animal[]>([]);
  animalsRef.current = animals;

  const pendingRecordsRef = useRef<FarmRecord[]>([]);
  const pendingAlertsRef = useRef<FarmAlert[]>([]);
  const flushTimerRef = useRef<number | null>(null);
  const highlightTimerRef = useRef<number | null>(null);

  const loadAll = useCallback(async () => {
    if (!isBackendConnected() || !supabase) {
      setLoading(false);
      return;
    }

    setError(null);
    try {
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
        getRecentRecords(currentFarm.id, 8),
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
    const client = supabase;
    if (!client || !farm?.id) return;

    const farmId = farm.id;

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
          void getRecentRecords(farmId, 8).then(setRecords).catch(() => {});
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
  }, [farm?.id]);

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
  };
}
