import { useEffect, useRef, useState, type ClipboardEvent, type FormEvent, type KeyboardEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { DataStatusPill } from '../components/DataStatusPill';
import { LanguageToggle } from '../components/LanguageToggle';
import { MessageComposer } from '../components/MessageComposer';
import { SunBarnMark } from '../components/Pictograms';
import { RegisterSkeleton } from '../components/RegisterSkeleton';
import { useLanguage } from '../context/LanguageContext';
import { formatLitres, formatPKR } from '../services/calc';
import { initDataSource } from '../services/dataSource';
import { munshiJoin, munshiSubmit, registerSyncRefreshListener } from '../services/db';
import type { ParsedRecord } from '../services/ai';
import type { Animal, Farm, FarmRecord } from '../types/farm';

const MUNSHI_STORAGE_KEY = 'sunbarn_munshi_session';

interface StoredMunshiSession {
  code: string;
  pin: string;
}

function loadStoredSession(): StoredMunshiSession | null {
  try {
    const raw = window.localStorage.getItem(MUNSHI_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<StoredMunshiSession>;
    if (typeof parsed.code === 'string' && typeof parsed.pin === 'string') {
      return { code: parsed.code.toUpperCase(), pin: parsed.pin };
    }
    return null;
  } catch {
    return null;
  }
}

function saveStoredSession(code: string, pin: string) {
  try {
    window.localStorage.setItem(
      MUNSHI_STORAGE_KEY,
      JSON.stringify({ code: code.toUpperCase(), pin }),
    );
  } catch {
    // ignore storage errors
  }
}

function clearStoredSession() {
  try {
    window.localStorage.removeItem(MUNSHI_STORAGE_KEY);
  } catch {
    // ignore
  }
}

export function MunshiPage() {
  const { farmCode = '' } = useParams<{ farmCode: string }>();
  const normalizedCode = farmCode.trim().toUpperCase();
  const { lang, t } = useLanguage();

  const [digits, setDigits] = useState<[string, string, string, string]>(['', '', '', '']);
  const [joining, setJoining] = useState(false);
  const [autoChecking, setAutoChecking] = useState(true);
  const [pinError, setPinError] = useState<string | null>(null);

  const [activePin, setActivePin] = useState<string | null>(null);
  const [farm, setFarm] = useState<Farm | null>(null);
  const [animals, setAnimals] = useState<Animal[]>([]);
  const [recent, setRecent] = useState<FarmRecord[]>([]);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  const attemptJoin = async (code: string, pin: string, silent = false) => {
    if (!silent) {
      setJoining(true);
      setPinError(null);
    }
    try {
      const res = await munshiJoin(code, pin);
      saveStoredSession(code, pin);
      setActivePin(pin);
      setFarm(res.farm);
      setAnimals(res.animals);
      setRecent(res.recent);
      setPinError(null);
    } catch (err) {
      clearStoredSession();
      setActivePin(null);
      setFarm(null);
      if (!silent) {
        const msg = err instanceof Error ? err.message : '';
        setPinError(
          msg.includes('WRONG_CODE_OR_PIN')
            ? t.munshi.wrongPinError
            : msg || t.munshi.wrongPinError,
        );
      }
    } finally {
      setJoining(false);
      setAutoChecking(false);
    }
  };

  useEffect(() => {
    if (!normalizedCode) {
      setAutoChecking(false);
      return;
    }
    let active = true;
    void initDataSource()
      .catch(() => 'demo')
      .then(() => {
        if (!active) return;
        const stored = loadStoredSession();
        if (stored && stored.code === normalizedCode && stored.pin.length === 4) {
          void attemptJoin(stored.code, stored.pin, true);
        } else {
          setAutoChecking(false);
        }
      });

    return () => {
      active = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalizedCode]);

  useEffect(() => {
    if (!activePin || !normalizedCode) return;
    return registerSyncRefreshListener(() => {
      void munshiJoin(normalizedCode, activePin)
        .then((refreshed) => {
          setFarm(refreshed.farm);
          setAnimals(refreshed.animals);
          setRecent(refreshed.recent);
        })
        .catch(() => {
          // ignore silent sync refresh failures
        });
    });
  }, [activePin, normalizedCode]);

  const handleDigitChange = (idx: number, raw: string) => {
    const clean = raw.replace(/\D/g, '').slice(-1);
    const next: [string, string, string, string] = [...digits] as [
      string,
      string,
      string,
      string,
    ];
    next[idx] = clean;
    setDigits(next);
    setPinError(null);

    if (clean && idx < 3) {
      inputRefs.current[idx + 1]?.focus();
    }

    const combined = next.join('');
    if (combined.length === 4 && next.every((d) => d.length === 1)) {
      void attemptJoin(normalizedCode, combined);
    }
  };

  const handleDigitKeyDown = (idx: number, e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !digits[idx] && idx > 0) {
      inputRefs.current[idx - 1]?.focus();
    }
  };

  const handleDigitPaste = (e: ClipboardEvent<HTMLInputElement>) => {
    const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 4);
    if (pasted.length === 4) {
      e.preventDefault();
      const next: [string, string, string, string] = [
        pasted[0],
        pasted[1],
        pasted[2],
        pasted[3],
      ];
      setDigits(next);
      inputRefs.current[3]?.focus();
      void attemptJoin(normalizedCode, pasted);
    }
  };

  const handlePinSubmit = (e: FormEvent) => {
    e.preventDefault();
    const combined = digits.join('');
    if (combined.length < 4) {
      setPinError(t.munshi.wrongPinError);
      return;
    }
    void attemptJoin(normalizedCode, combined);
  };

  const handleLock = () => {
    clearStoredSession();
    setActivePin(null);
    setFarm(null);
    setAnimals([]);
    setRecent([]);
    setDigits(['', '', '', '']);
    setPinError(null);
  };

  const handleSaveRecords = async (sourceText: string, recordsToSave: ParsedRecord[]) => {
    if (!activePin) throw new Error(t.munshi.wrongPinError);
    const result = await munshiSubmit(normalizedCode, activePin, sourceText, recordsToSave);
    // Refresh animals and recent entries right away
    try {
      const refreshed = await munshiJoin(normalizedCode, activePin);
      setFarm(refreshed.farm);
      setAnimals(refreshed.animals);
      setRecent(refreshed.recent);
    } catch {
      // ignore refresh hiccup if save succeeded
    }
    return result.saved;
  };

  if (autoChecking) {
    return (
      <div className="min-h-screen bg-milk text-ink px-4 py-8">
        <div className="max-w-lg mx-auto">
          <RegisterSkeleton rows={5} label={t.munshi.checkingPin} />
        </div>
      </div>
    );
  }

  // PIN ENTRY SCREEN
  if (!farm || !activePin) {
    return (
      <div className="min-h-screen bg-milk text-ink flex flex-col justify-between px-4 py-6">
        <header className="max-w-md w-full mx-auto flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-hairline">
          <Link to="/" className="inline-flex items-center gap-2 font-display text-2xl font-medium tracking-tight text-ink">
            <SunBarnMark className="w-6 h-6 shrink-0" />
            <span>{t.brand}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-2">
            <DataStatusPill />
            <LanguageToggle />
          </div>
        </header>

        <main className="max-w-md w-full mx-auto my-auto py-10">
          <div className="border border-hairline bg-milk rounded-[2px] p-6 space-y-6">
            <div>
              <p className="font-mono-tabular text-xs text-muted mb-1">
                {t.munshi.farmCodeLabel}:{' '}
                <span className="text-ink font-semibold">{normalizedCode}</span>
              </p>
              <h1 className="text-display-sm font-medium">{t.munshi.pinTitle}</h1>
              <p className="text-sm text-muted mt-2">{t.munshi.pinSubtitle}</p>
            </div>

            <form onSubmit={handlePinSubmit} className="space-y-5">
              <div dir="ltr" className="grid grid-cols-4 gap-3">
                {digits.map((digit, idx) => (
                  <input
                    key={idx}
                    ref={(el) => {
                      inputRefs.current[idx] = el;
                    }}
                    type="text"
                    inputMode="numeric"
                    pattern="[0-9]*"
                    maxLength={1}
                    autoComplete="one-time-code"
                    aria-label={`PIN digit ${idx + 1}`}
                    value={digit}
                    onChange={(e) => handleDigitChange(idx, e.target.value)}
                    onKeyDown={(e) => handleDigitKeyDown(idx, e)}
                    onPaste={handleDigitPaste}
                    className="h-16 w-full text-center font-mono-tabular text-2xl font-semibold bg-milk border border-ink rounded-[2px] focus:outline-none focus:bg-milk-2"
                  />
                ))}
              </div>

              <div className="flex items-center justify-between text-xs font-mono-tabular pt-1">
                <span className="text-muted">Demo PIN: 1234</span>
                <button
                  type="button"
                  onClick={() => {
                    const d: [string, string, string, string] = ['1', '2', '3', '4'];
                    setDigits(d);
                    setPinError(null);
                    void attemptJoin(normalizedCode, '1234');
                  }}
                  className="min-h-[44px] px-2 inline-flex items-center text-barn-blue underline hover:text-ink cursor-pointer font-medium"
                >
                  Fill Demo PIN (1234)
                </button>
              </div>

              {pinError && (
                <p className="text-sm text-alert-red font-medium" role="alert">
                  {pinError}
                </p>
              )}

              <button
                type="submit"
                disabled={joining}
                className="w-full min-h-[48px] px-5 py-3 bg-ink text-milk rounded-[2px] text-base font-medium hover:bg-barn-blue transition-colors cursor-pointer disabled:opacity-60"
              >
                {joining ? t.munshi.checkingPin : t.munshi.enterPinBtn}
              </button>
            </form>
          </div>
        </main>

        <footer className="max-w-md w-full mx-auto pt-4 border-t border-hairline text-xs font-mono-tabular text-muted flex items-center justify-between">
          <span>{t.brand}</span>
          <Link to="/" className="min-h-[44px] inline-flex items-center hover:underline">
            {t.nav.backHome}
          </Link>
        </footer>
      </div>
    );
  }

  // MAIN MUNSHI REGISTER SCREEN (one column, thumb-friendly)
  const animalNameMap = new Map(animals.map((a) => [a.id, a.name]));
  const briefTasks = Array.isArray(farm.schedule?.brief?.actions)
    ? farm.schedule.brief.actions.filter((task): task is string => typeof task === 'string' && task.trim().length > 0)
    : [];

  return (
    <div className="min-h-screen bg-milk text-ink px-4 py-5">
      <div className="max-w-lg mx-auto space-y-8">
        <header className="pb-4 border-b border-hairline flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 min-w-0">
            <SunBarnMark className="w-6 h-6 shrink-0" />
            <div className="min-w-0">
              <h1 className="font-display text-2xl font-medium text-ink truncate">
                {farm.name}
              </h1>
              <p className="font-mono-tabular text-xs text-muted">
                {farm.code} · {farm.district}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 shrink-0">
            <DataStatusPill />
            <LanguageToggle />
            <button
              type="button"
              onClick={handleLock}
              className="min-h-[44px] px-3 py-2 border border-hairline rounded-[2px] text-xs font-mono-tabular text-muted hover:text-ink cursor-pointer whitespace-nowrap"
            >
              {t.munshi.switchFarm}
            </button>
          </div>
        </header>

        <section>
          <MessageComposer
            animals={animals}
            prominentMic
            onSaveRecords={handleSaveRecords}
          />
        </section>

        {briefTasks.length > 0 && (
          <section className="border border-hairline bg-milk-2 rounded-[2px] p-5 space-y-3">
            <h2 className="text-base font-medium text-ink">{t.munshi.tasksHeading}</h2>
            <ol className="border-t border-hairline divide-y divide-hairline">
              {briefTasks.map((task, idx) => (
                <li key={idx} className="py-2.5 flex items-baseline gap-3 text-sm text-ink">
                  <span className="font-mono-tabular text-xs font-semibold text-barn-blue shrink-0">
                    {idx + 1}.
                  </span>
                  <span>{task}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section className="space-y-3 pt-2 border-t border-hairline">
          <h2 className="text-base font-medium text-ink">{t.munshi.recentHeading}</h2>
          {recent.length === 0 ? (
            <p className="text-sm text-muted border border-hairline bg-milk-2 rounded-[2px] p-4">
              {t.munshi.noRecent}
            </p>
          ) : (
            <div className="border-t border-hairline divide-y divide-hairline">
              {recent.map((rec) => {
                const animalName = rec.animal_id ? animalNameMap.get(rec.animal_id) : null;
                const timeStr = new Date(rec.created_at).toLocaleTimeString(
                  lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB',
                  { hour: '2-digit', minute: '2-digit' },
                );
                const sessionLabel =
                  rec.session === 'morning'
                    ? t.composer.morning
                    : rec.session === 'evening'
                      ? t.composer.evening
                      : '';
                return (
                  <div
                    key={rec.id}
                    className="py-3 flex items-baseline justify-between gap-3 text-sm"
                  >
                    <div className="min-w-0">
                      <span className="font-mono-tabular text-xs text-muted me-2">
                        {t.composer.types[rec.type]}
                      </span>
                      {animalName && (
                        <span className="font-medium text-ink me-2">{animalName}</span>
                      )}
                      <span className="text-ink">
                        {rec.type === 'milk' &&
                          `${formatLitres(Number(rec.litres ?? 0))}${
                            sessionLabel ? ` · ${sessionLabel}` : ''
                          }`}
                        {rec.type === 'health' && (rec.symptom ?? '')}
                        {rec.type === 'treatment' &&
                          `${rec.medicine ?? ''}${
                            rec.withdrawal_days
                              ? ` (${t.composer.milkHoldDaysPrefix} ${rec.withdrawal_days} ${t.composer.milkHoldDaysSuffix})`
                              : ''
                          }`}
                        {(rec.type === 'feed' || rec.type === 'expense') &&
                          `${rec.item ?? ''}${
                            rec.amount_pkr ? ` · ${formatPKR(rec.amount_pkr)}` : ''
                          }`}
                        {rec.type === 'sale' &&
                          `${rec.litres ? `${formatLitres(Number(rec.litres))} · ` : ''}${
                            rec.item ?? ''
                          }${rec.amount_pkr ? ` · ${formatPKR(rec.amount_pkr)}` : ''}`}
                        {(rec.type === 'payment' ||
                          rec.type === 'vaccination' ||
                          rec.type === 'breeding') &&
                          `${rec.item ?? ''}${
                            rec.amount_pkr ? ` · ${formatPKR(rec.amount_pkr)}` : ''
                          }`}
                      </span>
                    </div>
                    <span className="font-mono-tabular text-xs text-muted shrink-0">
                      {timeStr}
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
