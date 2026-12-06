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
import { createDemoFarm } from '../services/demo/demoStore';

const DISTRICT_PRESETS = ['Okara', 'Sahiwal', 'Pattoki', 'Lahore'];

export function SignupPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [farmName, setFarmName] = useState('');
  const [district, setDistrict] = useState('Okara');
  const [milkPrice, setMilkPrice] = useState('220');
  const [solarKw, setSolarKw] = useState('25');
  const [tariff, setTariff] = useState('55');

  const [loading, setLoading] = useState(false);
  const [demoFallbackLoading, setDemoFallbackLoading] = useState(false);
  const [showDemoFallback, setShowDemoFallback] = useState(false);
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
        // stay on signup
      });

    return () => {
      mounted = false;
    };
  }, [navigate]);

  const handleContinueDemoNow = async () => {
    setError(null);
    setDemoFallbackLoading(true);
    try {
      const priceNum = Number(milkPrice) > 0 ? Number(milkPrice) : 220;
      const solarNum = Number(solarKw) >= 0 ? Number(solarKw) : 25;
      const tariffNum = Number(tariff) >= 0 ? Number(tariff) : 55;
      const created = await createDemoFarm({
        name: farmName.trim() || 'Ravi Dairy',
        district: district.trim() || 'Okara',
        milkPrice: priceNum,
        solarKw: solarNum,
        tariff: tariffNum,
      });
      setDataMode('demo', true);
      setDemoSession(created.id, email.trim() || 'owner@sunbarn.pk');
      navigate('/app');
    } finally {
      setDemoFallbackLoading(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    setShowDemoFallback(false);

    const priceNum = Number(milkPrice);
    const solarNum = Number(solarKw);
    const tariffNum = Number(tariff);

    if (
      !email.trim() ||
      password.length < 6 ||
      !farmName.trim() ||
      !district.trim() ||
      !Number.isFinite(priceNum) ||
      priceNum <= 0 ||
      !Number.isFinite(solarNum) ||
      solarNum < 0 ||
      !Number.isFinite(tariffNum) ||
      tariffNum < 0
    ) {
      setError(t.auth.errors.requiredFields);
      return;
    }

    setLoading(true);

    if (
      !supabase ||
      getDataMode() === 'demo' ||
      (typeof navigator !== 'undefined' && navigator.onLine === false)
    ) {
      await handleContinueDemoNow();
      setLoading(false);
      return;
    }

    try {
      const { data: signUpData, error: signUpError } = await withTimeout(
        supabase.auth.signUp({
          email: email.trim(),
          password,
        }),
        6000,
        'Signup request timed out',
      );

      let activeSession = signUpData?.session ?? null;

      if (signUpError) {
        // If user already exists or confirmation prevents immediate session, try sign in
        const { data: retryData } = await withTimeout(
          supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          }),
          5000,
        ).catch(() => ({ data: { session: null } }));

        if (!retryData?.session) {
          setError(signUpError.message);
          setShowDemoFallback(true);
          setLoading(false);
          return;
        }
        activeSession = retryData.session;
      }

      if (!activeSession) {
        const { data: signInData } = await withTimeout(
          supabase.auth.signInWithPassword({
            email: email.trim(),
            password,
          }),
          5000,
        ).catch(() => ({ data: { session: null } }));

        activeSession = signInData?.session ?? null;
      }

      if (!activeSession) {
        setError(t.auth.errors.confirmEmail);
        setShowDemoFallback(true);
        setLoading(false);
        return;
      }

      const { error: rpcError } = await withTimeout(
        supabase.rpc('create_farm', {
          p_name: farmName.trim(),
          p_district: district.trim(),
          p_milk_price: priceNum,
          p_solar_kw: solarNum,
          p_tariff: tariffNum,
        }),
        6000,
        'Farm setup timed out',
      );

      if (rpcError) {
        setError(rpcError.message);
        setShowDemoFallback(true);
        setLoading(false);
        return;
      }

      clearDemoSession();
      setDataMode('live', false);
      navigate('/app');
    } catch {
      setError(t.auth.errors.generic);
      setShowDemoFallback(true);
      setLoading(false);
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

      <main className="max-w-xl w-full mx-auto my-auto py-10">
        <div className="border border-hairline bg-milk rounded-[2px] p-6 sm:p-8">
          <h1 className="text-display-sm font-medium mb-2">{t.auth.signupTitle}</h1>
          <p className="text-sm text-muted mb-6">{t.auth.signupSubtitle}</p>

          <form onSubmit={handleSubmit} className="space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label htmlFor="signup-email" className="block text-sm font-medium mb-1.5">
                  {t.auth.email}
                </label>
                <input
                  id="signup-email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-base focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label htmlFor="signup-password" className="block text-sm font-medium mb-1.5">
                  {t.auth.password}
                </label>
                <input
                  id="signup-password"
                  type="password"
                  autoComplete="new-password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-base focus:outline-none focus:border-ink"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-hairline">
              <div>
                <label htmlFor="signup-farm" className="block text-sm font-medium mb-1.5">
                  {t.auth.farmName}
                </label>
                <input
                  id="signup-farm"
                  type="text"
                  required
                  value={farmName}
                  onChange={(e) => setFarmName(e.target.value)}
                  placeholder="Ravi Dairy"
                  className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-base focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label htmlFor="signup-district" className="block text-sm font-medium mb-1.5">
                  {t.auth.district}
                </label>
                <input
                  id="signup-district"
                  type="text"
                  required
                  value={district}
                  onChange={(e) => setDistrict(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-base focus:outline-none focus:border-ink"
                />
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span className="text-xs text-muted">{t.auth.districtPresets}</span>
                  {DISTRICT_PRESETS.map((city) => (
                    <button
                      key={city}
                      type="button"
                      onClick={() => setDistrict(city)}
                      className={`px-2 py-1 text-xs font-mono-tabular border rounded-[2px] cursor-pointer transition-colors ${
                        district === city
                          ? 'border-ink bg-milk-2 text-ink'
                          : 'border-hairline text-muted hover:text-ink'
                      }`}
                    >
                      {city}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pt-2 border-t border-hairline">
              <div>
                <label htmlFor="signup-price" className="block text-sm font-medium mb-1.5">
                  {t.auth.milkPrice}
                </label>
                <input
                  id="signup-price"
                  type="number"
                  min="1"
                  step="1"
                  required
                  value={milkPrice}
                  onChange={(e) => setMilkPrice(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-base focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label htmlFor="signup-solar" className="block text-sm font-medium mb-1.5">
                  {t.auth.solarKw}
                </label>
                <input
                  id="signup-solar"
                  type="number"
                  min="0"
                  step="0.5"
                  required
                  value={solarKw}
                  onChange={(e) => setSolarKw(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-base focus:outline-none focus:border-ink"
                />
              </div>

              <div>
                <label htmlFor="signup-tariff" className="block text-sm font-medium mb-1.5">
                  {t.auth.tariff}
                </label>
                <input
                  id="signup-tariff"
                  type="number"
                  min="0"
                  step="1"
                  required
                  value={tariff}
                  onChange={(e) => setTariff(e.target.value)}
                  className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-base focus:outline-none focus:border-ink"
                />
              </div>
            </div>

            {error && (
              <div className="space-y-3 border border-hairline bg-milk-2 rounded-[2px] p-4" role="alert">
                <p className="text-sm text-alert-red font-medium">{error}</p>
                {showDemoFallback && (
                  <button
                    type="button"
                    onClick={() => void handleContinueDemoNow()}
                    disabled={demoFallbackLoading}
                    className="w-full min-h-[44px] px-4 py-2.5 border border-ink bg-milk text-ink rounded-[2px] text-sm font-medium hover:bg-butter-sun transition-colors cursor-pointer disabled:opacity-60"
                  >
                    {demoFallbackLoading ? t.auth.creatingFarm : t.auth.continueDemoBtn}
                  </button>
                )}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || demoFallbackLoading}
              className="w-full min-h-[44px] px-5 py-2.5 bg-ink text-milk rounded-[2px] text-base font-medium hover:bg-barn-blue transition-colors duration-200 cursor-pointer disabled:opacity-60"
            >
              {loading ? t.auth.creatingFarm : t.auth.createFarmBtn}
            </button>
          </form>

          <p className="mt-6 text-sm text-muted">
            {t.auth.haveAccount}{' '}
            <Link to="/login" className="text-ink font-medium underline underline-offset-4">
              {t.auth.goLogin}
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
