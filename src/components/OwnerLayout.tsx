import { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation, useNavigate, useOutletContext, useSearchParams } from 'react-router-dom';
import { AnimatePresence, motion, useReducedMotion } from 'motion/react';
import { DataStatusPill } from './DataStatusPill';
import { LanguageToggle } from './LanguageToggle';
import { BellIcon } from './Pictograms';
import { PresenterQrModal } from './PresenterQrModal';
import { RegisterSkeleton } from './RegisterSkeleton';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import { formatLitres, formatPKR, litresToday, sellableRevenueToday } from '../services/calc';
import { clearDemoSession, withTimeout } from '../services/dataSource';
import { updateFarm, useFarmData, type FarmDataState } from '../services/db';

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

export type OwnerTab = 'today' | 'alerts' | 'herd' | 'sun' | 'settings';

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

export function OwnerLayout() {
  const { lang, setLang, t } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const farmState = useFarmData();
  const [qrOpen, setQrOpen] = useState(false);
  const qrBaselineArrivalIdRef = useRef<string | null>(null);

  useEffect(() => {
    if (
      qrOpen &&
      farmState.latestArrival &&
      farmState.latestArrival.id !== qrBaselineArrivalIdRef.current &&
      farmState.latestArrival.sourceLabel === 'munshi'
    ) {
      setQrOpen(false);
    }
  }, [qrOpen, farmState.latestArrival]);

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

  const activeTab: OwnerTab | 'billing' = location.pathname.startsWith('/app/billing')
    ? 'billing'
    : location.pathname.startsWith('/app/settings')
      ? 'settings'
      : location.pathname.startsWith('/app/animals')
        ? 'herd'
        : ((searchParams.get('tab') as OwnerTab) || 'today');

  const today = new Date();
  const totalLitresToday = litresToday(farmState.records, today);
  const revenueToday = farmState.farm
    ? sellableRevenueToday(farmState.farm, farmState.animals, farmState.records, today)
    : 0;
  const openAlertsCount = farmState.alerts.length;

  const navItems: { key: OwnerTab; label: string; to: string; count?: number }[] = [
    { key: 'today', label: t.app.tabs.today, to: '/app' },
    { key: 'alerts', label: t.app.tabs.alerts, to: '/app?tab=alerts', count: openAlertsCount },
    { key: 'herd', label: t.app.tabs.herd, to: '/app?tab=herd', count: farmState.animals.length },
    { key: 'sun', label: t.app.tabs.sun, to: '/app?tab=sun' },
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
          <Link to="/" className="font-display text-2xl font-medium">
            {t.brand}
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
      {/* Top Bar: Brand / Farm — Date — Actions */}
      <header className="border-b border-hairline bg-milk">
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-baseline gap-3 min-w-0">
            <Link
              to="/app"
              className="font-display text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0"
            >
              {farmState.farm.name}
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
            <button
              type="button"
              onClick={() => {
                qrBaselineArrivalIdRef.current = farmState.latestArrival?.id ?? null;
                setQrOpen(true);
              }}
              className="min-h-[44px] inline-flex items-center px-3 py-1.5 border border-ink bg-milk text-ink rounded-[2px] font-mono-tabular text-xs font-medium hover:bg-butter-sun transition-colors cursor-pointer whitespace-nowrap"
            >
              {t.app.qr.button}
            </button>
            <Link
              to="/app/billing"
              className={`min-h-[44px] inline-flex items-center px-3 py-1.5 border rounded-[2px] font-mono-tabular text-xs font-medium whitespace-nowrap transition-colors ${
                activeTab === 'billing'
                  ? 'border-ink bg-ink text-milk'
                  : 'border-hairline bg-milk-2 text-ink hover:border-ink'
              }`}
            >
              {t.pricing.tiers[farmState.farm.plan].name}
              {farmState.farm.plan === 'free' ? ` · ${farmState.animals.length}/10` : ''}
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

        {/* 3 Big Mono Headline Figures + Mobile Date */}
        <div className="max-w-6xl mx-auto px-4 sm:px-8 py-4 border-t border-hairline grid grid-cols-3 gap-2.5 sm:gap-8">
          <div className="min-w-0">
            <p className="text-xs text-muted mb-1 truncate">{t.app.metrics.litresToday}</p>
            <p className="font-mono-tabular text-lg sm:text-3xl font-semibold text-ink truncate">
              <CountUpMetric value={totalLitresToday} format={formatLitres} />
            </p>
          </div>
          <div className="border-s border-hairline ps-2.5 sm:ps-8 min-w-0">
            <p className="text-xs text-muted mb-1 truncate">{t.app.metrics.sellableRevenue}</p>
            <p className="font-mono-tabular text-lg sm:text-3xl font-semibold text-grass truncate">
              <CountUpMetric value={revenueToday} format={formatPKR} />
            </p>
          </div>
          <div className="border-s border-hairline ps-2.5 sm:ps-8 min-w-0">
            <p className="text-xs text-muted mb-1 truncate">{t.app.metrics.openAlerts}</p>
            <p
              className={`font-mono-tabular text-lg sm:text-3xl font-semibold ${
                openAlertsCount > 0 ? 'text-alert-red' : 'text-ink'
              }`}
            >
              <CountUpMetric value={openAlertsCount} format={(n) => String(Math.round(n))} />
            </p>
          </div>
        </div>

        {/* Desktop Slim Section Switcher */}
        <nav
          className="hidden md:flex max-w-6xl mx-auto px-4 sm:px-8 border-t border-hairline items-center gap-8"
          aria-label="Owner workspace sections"
        >
          {navItems.map((item) => {
            const isActive = activeTab === item.key;
            return (
              <Link
                key={item.key}
                to={item.to}
                className={`py-3 text-sm font-medium border-b-2 transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'border-ink text-ink'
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
              className="border border-butter-sun bg-dawn rounded-[2px] px-4 py-3.5 flex flex-wrap items-center justify-between gap-3"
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
                className="min-h-[36px] px-2.5 py-1 border border-hairline bg-milk rounded-[2px] text-xs font-mono-tabular text-muted hover:text-ink cursor-pointer"
              >
                {t.app.arrival.dismiss}
              </button>
            </motion.div>
          )}
        </AnimatePresence>

        <Outlet context={farmState} />
      </main>

      {/* Mobile Bottom Tab Bar (<= 15% height, 44px+ targets) */}
      <nav
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-milk border-t border-hairline grid grid-cols-5"
        aria-label="Mobile navigation"
      >
        {navItems.map((item) => {
          const isActive = activeTab === item.key;
          return (
            <Link
              key={item.key}
              to={item.to}
              className={`min-h-[52px] flex flex-col items-center justify-center px-2 py-1.5 text-xs font-medium whitespace-nowrap ${
                isActive ? 'bg-milk-2 text-ink font-semibold' : 'text-muted'
              }`}
            >
              <span>{item.label}</span>
              {typeof item.count === 'number' && item.key === 'alerts' && item.count > 0 && (
                <span className="font-mono-tabular text-[11px] text-alert-red">
                  {item.count}
                </span>
              )}
            </Link>
          );
        })}
      </nav>

      <PresenterQrModal
        open={qrOpen}
        farm={farmState.farm}
        onClose={() => setQrOpen(false)}
      />
    </div>
  );
}
