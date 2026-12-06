import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { DataStatusPill } from '../components/DataStatusPill';
import { LanguageToggle } from '../components/LanguageToggle';
import { SunBarnMark } from '../components/Pictograms';
import { useLanguage } from '../context/LanguageContext';
import { supabase } from '../lib/supabase';
import {
  clearDemoSession,
  getDataMode,
  getDemoSession,
  initDataSource,
  setDataMode,
  setDemoSession,
  withTimeout,
} from '../services/dataSource';

export function LoginPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [demoLoading, setDemoLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let mounted = true;
    void initDataSource().catch(() => 'demo');

    if (getDemoSession()) {
      navigate('/app', { replace: true });
      return;
    }

    const client = supabase;
    if (!client) return;
    void withTimeout(client.auth.getSession(), 4000)
      .then(({ data }) => {
        if (mounted && data.session) {
          navigate('/app', { replace: true });
        }
      })
      .catch(() => {
        // stay on login page
      });

    return () => {
      mounted = false;
    };
  }, [navigate]);

  const openLocalDemo = () => {
    setDataMode('demo', false);
    setDemoSession('demo-farm-okara1', 'demo@sunbarn.pk');
    navigate('/app');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError(t.auth.errors.requiredFields);
      return;
    }

    if (!supabase || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
      setError(t.auth.errors.offlineLoginHint);
      return;
    }

    setLoading(true);
    try {
      const { error: authError } = await withTimeout(
        supabase.auth.signInWithPassword({
          email: email.trim(),
          password,
        }),
        6000,
        'Sign-in timed out',
      );
      if (authError) {
        const msg = authError.message.toLowerCase();
        setError(
          msg.includes('invalid')
            ? t.auth.errors.invalidCredentials
            : msg.includes('fetch') || msg.includes('network')
              ? t.auth.errors.offlineLoginHint
              : authError.message,
        );
        setLoading(false);
        return;
      }
      clearDemoSession();
      setDataMode('live', false);
      navigate('/app');
    } catch {
      setError(t.auth.errors.offlineLoginHint);
      setLoading(false);
    }
  };

  const handleDemo = async () => {
    setError(null);
    setDemoLoading(true);

    if (
      !supabase ||
      getDataMode() === 'demo' ||
      (typeof navigator !== 'undefined' && navigator.onLine === false)
    ) {
      openLocalDemo();
      setDemoLoading(false);
      return;
    }

    try {
      const { error: authError } = await withTimeout(
        supabase.auth.signInWithPassword({
          email: 'demo@sunbarn.pk',
          password: 'sunbarn-demo-2026',
        }),
        5000,
        'Demo sign-in timed out',
      );
      if (authError) {
        openLocalDemo();
        return;
      }
      clearDemoSession();
      setDataMode('live', false);
      navigate('/app');
    } catch {
      openLocalDemo();
    } finally {
      setDemoLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-milk text-ink flex flex-col justify-between px-4 sm:px-8 py-6">
      <header className="max-w-5xl w-full mx-auto flex flex-wrap items-center justify-between gap-4 pb-6 border-b border-hairline">
        <Link
          to="/"
          className="inline-flex items-center gap-2.5 font-display text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0"
        >
          <SunBarnMark className="w-6 h-6 shrink-0" />
          <span>{t.brand}</span>
        </Link>
        <div className="flex flex-wrap items-center gap-3">
          <DataStatusPill />
          <LanguageToggle />
          <Link
            to="/"
            className="text-sm text-muted hover:text-ink transition-colors whitespace-nowrap"
          >
            {t.nav.backHome}
          </Link>
        </div>
      </header>

      <main className="max-w-md w-full mx-auto my-auto py-12">
        <div className="border border-hairline bg-milk rounded-[2px] p-6 sm:p-8">
          <h1 className="text-display-sm font-medium mb-2">{t.auth.loginTitle}</h1>
          <p className="text-sm text-muted mb-6">{t.auth.loginSubtitle}</p>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label htmlFor="login-email" className="block text-sm font-medium mb-1.5">
                {t.auth.email}
              </label>
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="bilal@okarafarm.pk"
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-base focus:outline-none focus:border-ink"
              />
            </div>

            <div>
              <label htmlFor="login-password" className="block text-sm font-medium mb-1.5">
                {t.auth.password}
              </label>
              <input
                id="login-password"
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-base focus:outline-none focus:border-ink"
              />
            </div>

            {error && (
              <p className="text-sm text-alert-red font-medium" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading || demoLoading}
              className="w-full min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-base font-medium hover:bg-barn-blue transition-colors duration-200 cursor-pointer disabled:opacity-60"
            >
              {loading ? t.auth.signingIn : t.auth.signInBtn}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-hairline space-y-3">
            <button
              type="button"
              onClick={handleDemo}
              disabled={loading || demoLoading}
              className="w-full min-h-[44px] px-5 py-2.5 border border-ink bg-milk-2 text-ink rounded-[2px] text-base font-medium hover:bg-butter-sun transition-colors duration-200 cursor-pointer disabled:opacity-60"
            >
              {demoLoading ? t.landing.closing.enteringDemo : t.auth.enterDemoBtn}
            </button>
            <p className="text-xs text-muted">{t.auth.demoNote}</p>
          </div>

          <p className="mt-6 text-sm text-muted">
            {t.auth.noAccount}{' '}
            <Link to="/signup" className="text-ink font-medium underline underline-offset-4">
              {t.auth.goSignup}
            </Link>
          </p>
        </div>
      </main>

      <footer className="max-w-5xl w-full mx-auto pt-6 border-t border-hairline text-xs text-muted font-mono-tabular">
        {t.brand} · {t.landing.kicker}
      </footer>
    </div>
  );
}
