import { useEffect, useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { BackendNotice } from '../components/BackendNotice';
import { LanguageToggle } from '../components/LanguageToggle';
import { useLanguage } from '../context/LanguageContext';
import { isBackendConnected, supabase } from '../lib/supabase';

const DISTRICT_PRESETS = ['Okara', 'Sahiwal', 'Pattoki', 'Lahore'];

export function SignupPage() {
  const { t } = useLanguage();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [farmName, setFarmName] = useState('');
  const [district, setDistrict] = useState('Okara');
  const [milkPrice, setMilkPrice] = useState('180');
  const [solarKw, setSolarKw] = useState('25');
  const [tariff, setTariff] = useState('48');

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const client = supabase;
    if (!client || !isBackendConnected()) return;
    void client.auth.getSession().then(({ data }) => {
      if (data.session) {
        navigate('/app', { replace: true });
      }
    });
  }, [navigate]);

  if (!isBackendConnected()) {
    return <BackendNotice />;
  }

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError(null);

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

    if (!supabase) return;
    setLoading(true);

    try {
      const { data: signUpData, error: signUpError } = await supabase.auth.signUp({
        email: email.trim(),
        password,
      });

      if (signUpError) {
        setError(signUpError.message);
        setLoading(false);
        return;
      }

      if (!signUpData.session) {
        setError('Check your email to confirm your account, then sign in to finish creating your farm.');
        setLoading(false);
        return;
      }

      const { error: rpcError } = await supabase.rpc('create_farm', {
        p_name: farmName.trim(),
        p_district: district.trim(),
        p_milk_price: priceNum,
        p_solar_kw: solarNum,
        p_tariff: tariffNum,
      });

      if (rpcError) {
        setError(rpcError.message);
        setLoading(false);
        return;
      }

      navigate('/app');
    } catch {
      setError(t.auth.errors.generic);
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-milk text-ink flex flex-col justify-between px-4 sm:px-8 py-6">
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between gap-4 pb-6 border-b border-hairline">
        <Link
          to="/"
          className="font-display text-2xl font-medium tracking-tight text-ink whitespace-nowrap shrink-0"
        >
          {t.brand}
        </Link>
        <div className="flex items-center gap-3">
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
              <p className="text-sm text-alert-red font-medium" role="alert">
                {error}
              </p>
            )}

            <button
              type="submit"
              disabled={loading}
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
