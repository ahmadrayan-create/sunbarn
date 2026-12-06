import { Link } from 'react-router-dom';
import { useLanguage } from '../context/LanguageContext';
import type { FarmPlan } from '../types/farm';

interface PricingRegisterProps {
  mode: 'landing' | 'billing';
  nightMode?: boolean;
  currentPlan?: FarmPlan;
  switchingPlan?: FarmPlan | null;
  onSelectPlan?: (plan: FarmPlan) => void;
}

const PLANS: FarmPlan[] = ['free', 'farm', 'enterprise'];

export function PricingRegister({
  mode,
  nightMode = false,
  currentPlan,
  switchingPlan,
  onSelectPlan,
}: PricingRegisterProps) {
  const { t } = useLanguage();

  const borderRule = nightMode ? 'border-milk/25 divide-milk/20' : 'border-hairline divide-hairline';
  const nameColor = nightMode ? 'text-milk' : 'text-ink';
  const priceColor = nightMode ? 'text-butter-sun' : 'text-ink';
  const descColor = nightMode ? 'text-milk/80' : 'text-muted';

  return (
    <div className={`border-y ${borderRule} divide-y`}>
      {PLANS.map((planKey) => {
        const tier = t.pricing.tiers[planKey];
        const isCurrent = mode === 'billing' && currentPlan === planKey;
        const isBusy = mode === 'billing' && switchingPlan === planKey;

        return (
          <div
            key={planKey}
            className="py-5 sm:py-6 grid grid-cols-1 md:grid-cols-12 items-baseline gap-3 md:gap-6"
          >
            <div className="md:col-span-3 flex items-baseline justify-between md:block">
              <h3 className={`font-display text-2xl font-medium ${nameColor}`}>{tier.name}</h3>
              <span className={`md:hidden font-mono-tabular text-base font-semibold ${priceColor}`}>
                {tier.price}
              </span>
            </div>

            <div className="hidden md:block md:col-span-3">
              <span className={`font-mono-tabular text-base font-semibold ${priceColor}`}>
                {tier.price}
              </span>
            </div>

            <div className={`md:col-span-4 text-sm leading-relaxed ${descColor}`}>
              {tier.features}
            </div>

            <div className="md:col-span-2 flex md:justify-end pt-1 md:pt-0">
              {mode === 'landing' ? (
                <Link
                  to="/signup"
                  className={`inline-flex items-center justify-center min-h-[44px] px-4 py-2 rounded-[2px] text-sm font-medium transition-colors whitespace-nowrap ${
                    planKey === 'farm'
                      ? nightMode
                        ? 'bg-butter-sun text-ink hover:bg-milk'
                        : 'bg-ink text-milk hover:bg-barn-blue'
                      : nightMode
                        ? 'border border-milk/30 text-milk hover:border-milk'
                        : 'border border-hairline text-ink hover:border-ink'
                  }`}
                >
                  {tier.landingCta}
                </Link>
              ) : isCurrent ? (
                <span className="inline-flex items-center min-h-[44px] px-3 font-mono-tabular text-xs font-semibold text-grass whitespace-nowrap">
                  {t.pricing.currentPlan}
                </span>
              ) : (
                <button
                  type="button"
                  disabled={Boolean(switchingPlan)}
                  onClick={() => onSelectPlan?.(planKey)}
                  className="min-h-[44px] px-4 py-2 border border-ink bg-milk text-ink rounded-[2px] text-sm font-medium hover:bg-ink hover:text-milk transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap"
                >
                  {isBusy ? t.pricing.switching : t.pricing.switchPlan}
                </button>
              )}
            </div>
          </div>
        );
      })}
    </div>
  );
}
