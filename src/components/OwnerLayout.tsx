import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate, useOutletContext } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DataStatusPill } from './DataStatusPill';
import { LanguageToggle } from './LanguageToggle';
import { BellIcon, SunBarnMark } from './Pictograms';
import { PresenterQrModal } from './PresenterQrModal';
import { PWAInstallButton } from './PWAInstallButton';
import { RegisterSkeleton } from './RegisterSkeleton';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import { formatLitres, formatPKR, litresToday, sellableRevenueToday, toLocalDateKey } from '../services/calc';
import { clearDemoSession, getDataMode, withTimeout } from '../services/dataSource';
import { resetDemo } from '../services/demo/demoStore';
import { updateFarm, useFarmData, type FarmDataState } from '../services/db';
import {
  buildBaselinePlan,
  eveningLitresToday,
  hydrateSavedSchedule,
  metrics as computeEnergyMetrics,
  optimize as optimizeEnergyDay,
} from '../services/energy';
import { computeVaccinationStatus, synthesizeOverdueVaccineAlerts } from '../services/farmOs';

function CountUpMetric({
  value,
  format,
}: {
  value: number;
  format: (n: number) => string;
}) {
  const prefersReducedMotion = useReducedMotion();
  const [display, setDisplay] = useState(value);
  const prevRef = useRef(value);

  useEffect(() => {
    const startVal = prevRef.current;
    prevRef.current = value;

    if (prefersReducedMotion || startVal === value) {
      setDisplay(value);
      return;
    }

    const duration = 550;
    const startTime = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - startTime;
      const t = Math.min(1, elapsed / duration);
      const eased = 1 - Math.pow(1 - t, 3);
      setDisplay(startVal + (value - startVal) * eased);
      if (t < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [value, prefersReducedMotion]);

  return <>{format(display)}</>;
}

export type OwnerSection = 'today' | 'herd' | 'money' | 'sun' | 'health' | 'settings';

export function useOwnerContext(): FarmDataState {
  return useOutletContext<FarmDataState>();
}

function formatClockDate(date: Date, lang: 'en' | 'ur'): string {
  const locale = lang === 'ur' ? 'ur-PK-u-nu-latn' : 'en-GB';
  return date.toLocaleDateString(locale, {
    weekday: 'short',
    day: '2-digit',
    month: 'short',
  });
}

function splitNavLabel(label: string): { time: string | null; title: string } {
  const match = label.match(/^(\d{2}:\d{2})\s+(.+)$/);
  if (!match) return { time: null, title: label };
  return { time: match[1], title: match[2] };
}

export function OwnerLayout() {
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const farmState = useFarmData();
  const [presenterOpen, setPresenterOpen] = useState(false);

  useEffect(() => {
    const handleKey = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (e.key.toLowerCase() !== 'p') return;
      const target = e.target as HTMLElement | null;
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return;
      }
      e.preventDefault();
      setPresenterOpen((prev) => !prev);
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, []);

  useEffect(() => {
    if (farmState.farm?.language && farmState.farm.language !== lang) {
      setLang(farmState.farm.language);
    }
    // Only sync initial loaded farm language once when farm loads
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [farmState.farm?.id]);

  const handleLanguageSwitch = async (next: 'en' | 'ur') => {
    if (!farmState.farm) return;
    try {
      const updated = await updateFarm(farmState.farm.id, { language: next });
      farmState.setFarmLocal(updated);
    } catch {
      // Language toggle still works locally even if offline
    }
  };

  const handleSignOut = async () => {
    clearDemoSession();
    if (supabase) {
      await withTimeout(supabase.auth.signOut(), 2500).catch(() => {});
    }
    navigate('/login');
  };

  const activeSection: OwnerSection | 'billing' = location.pathname.startsWith('/app/billing')
    ? 'billing'
    : location.pathname.startsWith('/app/settings')
      ? 'settings'
      : location.pathname.startsWith('/app/herd') || location.pathname.startsWith('/app/animals')
        ? 'herd'
        : location.pathname.startsWith('/app/money')
          ? 'money'
          : location.pathname.startsWith('/app/sun')
            ? 'sun'
            : location.pathname.startsWith('/app/health')
              ? 'health'
              : 'today';

  const isDemo =
    location.search.includes('demo=1') ||
    getDataMode() === 'demo';

  const today = new Date();
  const totalLitresToday = litresToday(farmState.records, today);
  const revenueToday = farmState.farm
    ? sellableRevenueToday(farmState.farm, farmState.animals, farmState.records, today)
    : 0;

  const overdueVaccineCount = useMemo(() => {
    if (!farmState.farm) return 0;
    const vacs = computeVaccinationStatus(farmState.records, today);
    return synthesizeOverdueVaccineAlerts(farmState.farm.id, vacs).length;
  }, [farmState.farm, farmState.records]);

  const openAlertsCount = farmState.alerts.length + overdueVaccineCount;

  const solarSavedMonth = useMemo(() => {
    if (!farmState.farm || farmState.loads.length === 0) return 0;
    const before = buildBaselinePlan(
      farmState.loads,
      farmState.farm.solar_kw,
      farmState.farm.load_shedding,
    );
    const hasSaved = Boolean(
      farmState.farm.schedule?.placements && farmState.farm.schedule.placements.length > 0,
    );
    const after = hasSaved
      ? hydrateSavedSchedule(
          farmState.farm.schedule!,
          farmState.loads,
          farmState.farm.solar_kw,
          farmState.farm.load_shedding,
        )
      : optimizeEnergyDay(
          farmState.loads,
          farmState.farm.solar_kw,
          farmState.farm.load_shedding,
        );
    const m = computeEnergyMetrics(
      before,
      after,
      farmState.farm.tariff_pkr,
      eveningLitresToday(farmState.records, today),
      totalLitresToday,
    );
    return Math.max(0, Math.round(m.rsSavedMonth));
  }, [farmState.farm, farmState.loads, farmState.records, totalLitresToday]);

  const todayKey = toLocalDateKey(today);
  const recordsTodayCount = useMemo(() => {
    return farmState.records.filter((r) => toLocalDateKey(r.created_at) === todayKey).length;
  }, [farmState.records, todayKey]);

  const navItems: { key: OwnerSection; label: string; to: string; count?: number }[] = [
    { key: 'today', label: t.app.tabs.today, to: '/app' },
    { key: 'herd', label: t.app.tabs.herd, to: '/app/herd', count: farmState.animals.length },
    { key: 'money', label: t.app.tabs.money, to: '/app/money' },
    { key: 'sun', label: t.app.tabs.sun, to: '/app/sun' },
    { key: 'health', label: t.app.tabs.health, to: '/app/health', count: openAlertsCount },
    { key: 'settings', label: t.app.tabs.settings, to: '/app/settings' },
  ];

  if (farmState.loading) {
    return (
      <div className="min-h-screen bg-milk text-ink px-4 sm:px-8 py-6">
        <div className="max-w-6xl mx-auto space-y-8">
          <div className="pb-4 border-b border-hairline flex items-center justify-between">
            <div className="h-7 w-40 bg-milk-2 rounded-[2px]" />
            <div className="h-9 w-28 bg-milk-2 rounded-[2px]" />
          </div>
          <RegisterSkeleton rows={6} label={t.app.loading} />
        </div>
      </div>
    );
  }

  if (farmState.error) {
    return (
      <div className="min-h-screen bg-milk text-ink flex items-center justify-center px-4">
        <div className="max-w-md w-full border border-hairline bg-milk-2 rounded-[2px] p-6">
          <p className="text-base text-alert-red font-medium mb-4">{farmState.error}</p>
          <button
            type="button"
            onClick={() => void farmState.refresh()}
            className="min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-sm font-medium cursor-pointer"
          >
            {t.app.retry}
          </button>
        </div>
      </div>
    );
  }

  if (!farmState.farm) {
    return (
      <div className="min-h-screen bg-milk text-ink px-4 sm:px-8 py-8">
        <header className="max-w-5xl mx-auto flex items-center justify-between pb-6 border-b border-hairline">
          <Link to="/" className="inline-flex items-center gap-2.5 font-display text-2xl font-medium">
            <SunBarnMark className="w-6 h-6 shrink-0" />
            <span>{t.brand}</span>
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <DataStatusPill />
            <LanguageToggle />
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[44px] px-4 py-2 border border-hairline rounded-[2px] text-sm cursor-pointer"
            >
              {t.nav.signOut}
            </button>
          </div>
        </header>
        <main className="max-w-lg mx-auto mt-16 border border-hairline bg-milk-2 rounded-[2px] p-6">
          <h1 className="text-display-sm font-medium mb-2">{t.app.noFarmTitle}</h1>
          <p className="text-sm text-muted mb-6">{t.app.noFarmBody}</p>
          <Link
            to="/signup"
            className="inline-flex items-center justify-center min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium"
          >
            {t.nav.startFree}
          </Link>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-milk text-ink pb-20 md:pb-12">
      {/* Calm register strip for interactive demo mode */}
      {isDemo && (
        <div className="bg-milk-2 border-b border-hairline px-4 sm:px-8 py-2 text-xs font-mono-tabular flex flex-wrap items-center justify-between gap-3 text-ink no-print">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-butter-sun border border-ink/40" />
            <span>Interactive Demo Mode (18-animal Okara farm · No login required)</span>
          </div>
          <div className="flex flex-wrap items-center gap-3 sm:gap-4">
            <button
              type="button"
              onClick={() => {
                resetDemo();
                void farmState.refresh();
              }}
              className="min-h-[44px] inline-flex items-center underline hover:text-barn-blue cursor-pointer font-medium"
            >
              Reset Demo Data
            </button>
            <Link to="/login" className="min-h-[44px] inline-flex items-center underline hover:text-barn-blue">
              Switch to Live Account
            </Link>
          </div>
        </div>
      )}

      {/* Top Bar: Brand / Farm — Date — Actions */}
      <header className="border-b border-hairline bg-milk no-print">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <Link
              to="/app"
              className="inline-flex items-center gap-2.5 font-display text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0"
            >
              <SunBarnMark className="w-6 h-6 shrink-0" />
              <span>{farmState.farm.name}</span>
            </Link>
            <span className="font-mono-tabular text-xs text-muted whitespace-nowrap">
              {farmState.farm.district}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2 sm:gap-3">
            <span className="hidden lg:inline font-display font-display-num text-xl text-ink whitespace-nowrap">
              {formatClockDate(today, lang)}
            </span>
            <DataStatusPill />
            <PWAInstallButton compact />
            <button
              type="button"
              onClick={() => setPresenterOpen(true)}
              className="min-h-[44px] inline-flex items-center gap-2 px-3 py-1.5 border border-ink bg-milk text-ink rounded-[2px] font-mono-tabular text-xs font-medium hover:bg-butter-sun transition-colors cursor-pointer whitespace-nowrap"
            >
              <span>{t.app.presenter.button}</span>
              <span className="hidden sm:inline px-1 border border-hairline bg-milk-2 rounded-[2px] text-[10px]">
                {t.app.presenter.shortcutHint}
              </span>
            </button>
            <Link
              to="/app/billing"
              className={`min-h-[44px] inline-flex items-center px-3 py-1.5 border rounded-[2px] font-mono-tabular text-xs font-medium whitespace-nowrap transition-colors ${
                activeSection === 'billing'
                  ? 'border-ink bg-ink text-milk'
                  : 'border-hairline bg-milk-2 text-ink hover:border-ink'
              }`}
            >
              {t.pricing.tiers[farmState.farm.plan].name}
              {farmState.farm.plan === 'free' ? ` · ${farmState.animals.length}/10` : ''}
            </Link>
            <Link
              to="/how-it-works"
              className="min-h-[44px] inline-flex items-center px-2.5 py-2 text-xs font-mono-tabular text-muted hover:text-ink hover:underline underline-offset-4 transition-colors whitespace-nowrap"
            >
              {t.nav.howItWorks}
            </Link>
            <LanguageToggle onAfterChange={(next) => void handleLanguageSwitch(next)} />
            <button
              type="button"
              onClick={handleSignOut}
              className="min-h-[44px] px-3 py-2 border border-hairline rounded-[2px] text-xs font-mono-tabular text-muted hover:text-ink hover:border-ink transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.nav.signOut}
            </button>
          </div>
        </div>

        {/* 4 Big Mono Headline Figures */}
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 border-t border-hairline grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-6">
          <div className="min-w-0">
            <p className="text-xs text-muted mb-1 truncate">{t.app.metrics.litresToday}</p>
            <p className="font-mono-tabular text-lg sm:text-2xl font-semibold text-ink truncate">
              <CountUpMetric value={totalLitresToday} format={formatLitres} />
            </p>
          </div>
          <div className="border-s border-hairline ps-3 sm:ps-6 min-w-0">
            <p className="text-xs text-muted mb-1 truncate">{t.app.metrics.sellableRevenue}</p>
            <p className="font-mono-tabular text-lg sm:text-2xl font-semibold text-grass truncate">
              <CountUpMetric value={revenueToday} format={formatPKR} />
            </p>
          </div>
          <div className="lg:border-s lg:border-hairline lg:ps-6 min-w-0">
            <p className="text-xs text-muted mb-1 truncate">{t.app.metrics.openAlerts}</p>
            <p
              className={`font-mono-tabular text-lg sm:text-2xl font-semibold ${
                openAlertsCount > 0 ? 'text-alert-red' : 'text-ink'
              }`}
            >
              <CountUpMetric value={openAlertsCount} format={(n) => String(Math.round(n))} />
            </p>
          </div>
          <div className="border-s border-hairline ps-3 sm:ps-6 min-w-0">
            <p className="text-xs text-muted mb-1 truncate">{t.app.metrics.solarSavedMonth}</p>
            <p className="font-mono-tabular text-lg sm:text-2xl font-semibold text-barn-blue truncate">
              <CountUpMetric value={solarSavedMonth} format={formatPKR} />
            </p>
          </div>
        </div>

        {/* Desktop Clock-Labeled OS Navigation */}
        <nav
          className="hidden md:flex max-w-6xl mx-auto px-4 sm:px-8 border-t border-hairline items-center gap-6 lg:gap-8 overflow-x-auto"
          aria-label="Owner workspace sections"
        >
          {navItems.map((item) => {
            const isActive = activeSection === item.key;
            return (
              <Link
                key={item.key}
                to={item.to}
                className={`py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-barn-blue text-ink'
                    : 'border-transparent text-muted hover:text-ink'
                }`}
              >
                {item.label}
                {typeof item.count === 'number' && (
                  <span className="ms-1.5 font-mono-tabular text-xs text-muted">
                    ({item.count})
                  </span>
                )}
              </Link>
            );
          })}
        </nav>
      </header>

      <main className="max-w-6xl mx-auto px-4 sm:px-8 py-8 space-y-6">
        <AnimatePresence>
          {farmState.latestArrival && (
            <motion.div
              key={farmState.latestArrival.id}
              initial={{ opacity: 0, y: -12 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              role="status"
              className="no-print border border-butter-sun bg-dawn rounded-[2px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
            >
              <div className="flex items-center gap-2.5 text-sm text-ink">
                <BellIcon className="w-4 h-4 text-barn-blue shrink-0" />
                <span>
                  <strong className="font-medium">
                    {farmState.latestArrival.sourceLabel === 'owner'
                      ? t.app.arrival.prefixOwner
                      : t.app.arrival.prefixMunshi}
                  </strong>{' '}
                  <span className="font-mono-tabular text-xs text-muted">
                    · {farmState.latestArrival.time} ·
                  </span>{' '}
                  <span>{farmState.latestArrival.summary}</span>
                </span>
              </div>
              <button
                type="button"
                onClick={farmState.dismissArrival}
                className="min-h-[44px] px-3 py-1.5 border border-hairline bg-milk rounded-[2px] text-xs font-mono-tabular text-muted hover:text-ink cursor-pointer"
              >
                {t.app.arrival.dismiss}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <Outlet context={farmState} />
      </main>

      {/* Mobile Bottom Tab Bar (6 clock-labeled tabs, 44px+ targets) */}
      <nav
        className="no-print md:hidden fixed bottom-0 inset-x-0 z-40 bg-milk border-t border-hairline grid grid-cols-6"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => {
          const isActive = activeSection === item.key;
          const parts = splitNavLabel(item.label);
          return (
            <Link
              key={item.key}
              to={item.to}
              className={`min-h-[54px] flex flex-col items-center justify-center px-1 py-1.5 text-[11px] leading-tight text-center font-medium ${
                isActive ? 'bg-milk-2 text-ink font-semibold' : 'text-muted'
              }`}
            >
              {parts.time && (
                <span className="font-mono-tabular text-[10px] opacity-75">
                  {parts.time}
                </span>
              )}
              <span className="truncate max-w-full">{parts.title}</span>
              {item.key === 'health' && typeof item.count === 'number' && item.count > 0 && (
                <span className="font-mono-tabular text-[10px] text-alert-red">
                  {item.count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <PresenterQrModal
        open={presenterOpen}
        farm={farmState.farm}
        litresToday={totalLitresToday}
        openAlertsCount={openAlertsCount}
        solarSavedMonth={solarSavedMonth}
        recordsTodayCount={recordsTodayCount}
        latestArrival={farmState.latestArrival}
        onDismissArrival={farmState.dismissArrival}
        onClose={() => setPresenterOpen(false)}
      />
    </div>
  );
}
