import { useCallback, useEffect, useState } from 'react';
import { isBackendConnected, supabase } from '../lib/supabase';
import type { Animal, Farm, FarmAlert, FarmLoad, FarmRecord } from '../types/farm';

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

export interface FarmDataState {
  farm: Farm | null;
  animals: Animal[];
  records: FarmRecord[];
  alerts: FarmAlert[];
  loads: FarmLoad[];
  loading: boolean;
  error: string | null;
  refresh: () => Promise<void>;
  setFarmLocal: (farm: Farm) => void;
  removeAlertLocal: (alertId: string) => void;
  upsertAnimalLocal: (animal: Animal) => void;
}

export function useFarmData(): FarmDataState {
  const [farm, setFarm] = useState<Farm | null>(null);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [records, setRecords] = useState<FarmRecord[]>([]);
  const [alerts, setAlerts] = useState<FarmAlert[]>([]);
  const [loads, setLoads] = useState<FarmLoad[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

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
    const channel = client
      .channel(`sunbarn-farm-${farmId}`)
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'records', filter: `farm_id=eq.${farmId}` },
        () => {
          void getRecentRecords(farmId, 8).then(setRecords).catch(() => {});
        },
      )
      .on(
        'postgres_changes',
        { event: '*', schema: 'public', table: 'alerts', filter: `farm_id=eq.${farmId}` },
        () => {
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
      .subscribe();

    return () => {
      void client.removeChannel(channel);
    };
  }, [farm?.id]);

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

  return {
    farm,
    animals,
    records,
    alerts,
    loads,
    loading,
    error,
    refresh: loadAll,
    setFarmLocal,
    removeAlertLocal,
    upsertAnimalLocal,
  };
}
