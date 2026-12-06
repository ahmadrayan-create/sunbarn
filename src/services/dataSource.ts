import { useEffect, useState } from 'react';
import { isBackendConnected, supabase } from '../lib/supabase';

export type DataMode = 'live' | 'demo';
export type SyncIndicatorKind =
  | 'live'
  | 'demo'
  | 'offline_cached'
  | 'offline_outbox'
  | 'synced';

export interface DataStatusSnapshot {
  mode: DataMode;
  initialized: boolean;
  offlineCached: boolean;
  outboxCount: number;
  justSynced: boolean;
  browserOffline: boolean;
  kind: SyncIndicatorKind;
}

const MODE_KEY = 'sunbarn.mode';
const PINNED_KEY = 'sunbarn.mode.pinned';
const DEMO_SESSION_KEY = 'sunbarn.demo.session';

export interface DemoSession {
  farmId: string;
  email: string;
}

let currentMode: DataMode = readInitialStoredMode();
let initialized = false;
let offlineCached = false;
let outboxCount = 0;
let justSynced = false;
let browserOffline = typeof navigator !== 'undefined' ? !navigator.onLine : false;
let syncResetTimer: number | null = null;
let initPromise: Promise<DataMode> | null = null;

const listeners = new Set<(snap: DataStatusSnapshot) => void>();

function readInitialStoredMode(): DataMode {
  if (typeof window === 'undefined') return 'demo';
  const params = new URLSearchParams(window.location.search);
  if (params.get('demo') === '1') return 'demo';
  if (params.get('live') === '1') return 'live';
  try {
    const saved = window.localStorage.getItem(MODE_KEY);
    if (saved === 'demo' || saved === 'live') return saved;
  } catch {
    // ignore storage errors
  }
  return isBackendConnected() ? 'live' : 'demo';
}

function computeKind(): SyncIndicatorKind {
  if (currentMode === 'demo') return 'demo';
  if (justSynced) return 'synced';
  if (outboxCount > 0) return 'offline_outbox';
  if (offlineCached || browserOffline) return 'offline_cached';
  return 'live';
}

export function getDataStatusSnapshot(): DataStatusSnapshot {
  return {
    mode: currentMode,
    initialized,
    offlineCached,
    outboxCount,
    justSynced,
    browserOffline,
    kind: computeKind(),
  };
}

function emitStatus() {
  const snap = getDataStatusSnapshot();
  listeners.forEach((cb) => cb(snap));
}

export function subscribeDataStatus(cb: (snap: DataStatusSnapshot) => void): () => void {
  listeners.add(cb);
  return () => {
    listeners.delete(cb);
  };
}

export function useDataStatus(): DataStatusSnapshot {
  const [snap, setSnap] = useState<DataStatusSnapshot>(() => getDataStatusSnapshot());

  useEffect(() => {
    setSnap(getDataStatusSnapshot());
    return subscribeDataStatus(setSnap);
  }, []);

  return snap;
}

export function getDataMode(): DataMode {
  return currentMode;
}

export function isDemoMode(): boolean {
  return currentMode === 'demo';
}

export function setDataMode(next: DataMode, pinned = true) {
  currentMode = next;
  initialized = true;
  if (next === 'demo') {
    offlineCached = false;
  }
  try {
    window.localStorage.setItem(MODE_KEY, next);
    if (pinned) {
      window.localStorage.setItem(PINNED_KEY, '1');
    } else {
      window.localStorage.removeItem(PINNED_KEY);
    }
  } catch {
    // ignore storage errors
  }
  emitStatus();
}

export function setOfflineCachedState(cached: boolean) {
  if (offlineCached === cached) return;
  offlineCached = cached;
  emitStatus();
}

export function setOutboxCountState(count: number) {
  if (outboxCount === count) return;
  outboxCount = count;
  emitStatus();
}

export function triggerSyncedNotice() {
  justSynced = true;
  offlineCached = false;
  emitStatus();
  if (syncResetTimer !== null && typeof window !== 'undefined') {
    window.clearTimeout(syncResetTimer);
  }
  if (typeof window !== 'undefined') {
    syncResetTimer = window.setTimeout(() => {
      justSynced = false;
      syncResetTimer = null;
      emitStatus();
    }, 3500);
  }
}

export function withTimeout<T>(promise: PromiseLike<T>, ms: number, label = 'Request timed out'): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const timer = window.setTimeout(() => {
      reject(new Error(label));
    }, ms);
    Promise.resolve(promise).then(
      (val) => {
        window.clearTimeout(timer);
        resolve(val);
      },
      (err) => {
        window.clearTimeout(timer);
        reject(err);
      },
    );
  });
}

export async function checkLiveHealth(timeoutMs = 4000): Promise<boolean> {
  if (!supabase || !isBackendConnected()) return false;
  if (typeof navigator !== 'undefined' && !navigator.onLine) return false;
  try {
    const { data, error } = await withTimeout(
      supabase.rpc('munshi_join', { p_code: 'OKARA1', p_pin: '1234' }),
      timeoutMs,
      'Supabase health check timed out',
    );
    if (error || !data) return false;
    return true;
  } catch {
    return false;
  }
}

export async function initDataSource(): Promise<DataMode> {
  if (initialized) return currentMode;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const urlDemo = params.get('demo') === '1';
      const urlLive = params.get('live') === '1';

      if (urlDemo) {
        setDataMode('demo', true);
        return 'demo';
      }

      if (urlLive) {
        setDataMode('live', true);
        return 'live';
      }

      try {
        const pinned = window.localStorage.getItem(PINNED_KEY) === '1';
        const stored = window.localStorage.getItem(MODE_KEY);
        if (pinned && stored === 'demo') {
          currentMode = 'demo';
          initialized = true;
          emitStatus();
          return 'demo';
        }
      } catch {
        // ignore storage errors
      }
    }

    const healthy = await checkLiveHealth(4000);
    setDataMode(healthy ? 'live' : 'demo', false);
    return currentMode;
  })();

  try {
    return await initPromise;
  } finally {
    initPromise = null;
  }
}

export function getDemoSession(): DemoSession | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(DEMO_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<DemoSession>;
    if (typeof parsed.farmId === 'string' && typeof parsed.email === 'string') {
      return { farmId: parsed.farmId, email: parsed.email };
    }
    return null;
  } catch {
    return null;
  }
}

export function setDemoSession(farmId: string, email: string) {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.setItem(DEMO_SESSION_KEY, JSON.stringify({ farmId, email }));
  } catch {
    // ignore
  }
}

export function clearDemoSession() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(DEMO_SESSION_KEY);
  } catch {
    // ignore
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('online', () => {
    browserOffline = false;
    emitStatus();
  });
  window.addEventListener('offline', () => {
    browserOffline = true;
    emitStatus();
  });
}
