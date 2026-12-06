import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useOwnerContext } from '../components/OwnerLayout';
import { CheckIcon } from '../components/Pictograms';
import { PricingRegister } from '../components/PricingRegister';
import { useLanguage } from '../context/LanguageContext';
import { updateFarm } from '../services/db';
import type { FarmPlan } from '../types/farm';

export function BillingPage() {
  const { t } = useLanguage();
  const { farm, animals, setFarmLocal } = useOwnerContext();

  const [switchingPlan, setSwitchingPlan] = useState<FarmPlan | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  if (!farm) return null;

  const limitLabel =
    farm.plan === 'free'
      ? `${animals.length} / 10 ${t.app.herd.animalsUnit}`
      : farm.plan === 'farm'
        ? `${animals.length} / 100 ${t.app.herd.animalsUnit}`
        : `${animals.length} ${t.app.herd.animalsUnit}`;

  const handleSwitchPlan = async (nextPlan: FarmPlan) => {
    if (nextPlan === farm.plan) return;
    setErrorMsg(null);
    setStatusMessage(null);
    setSwitchingPlan(nextPlan);
    try {
      const updated = await updateFarm(farm.id, { plan: nextPlan });
      setFarmLocal(updated);
      setStatusMessage(`${t.pricing.switchedPrefix} ${t.pricing.tiers[nextPlan].name}`);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setSwitchingPlan(null);
    }
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="font-mono-tabular text-xs text-muted mb-1">{t.pricing.testModeNote}</p>
          <h1 className="text-display-sm font-medium text-ink">{t.pricing.billingHeading}</h1>
          <p className="text-sm text-muted mt-1">{t.pricing.billingSubtitle}</p>
        </div>

        <div className="border border-hairline bg-milk-2 rounded-[2px] px-4 py-3 shrink-0">
          <p className="text-xs text-muted">{t.pricing.herdUsageLabel}</p>
          <p className="font-mono-tabular text-base font-semibold text-ink">{limitLabel}</p>
        </div>
      </div>

      {statusMessage && (
        <div
          role="status"
          className="border border-grass bg-milk-2 rounded-[2px] px-4 py-3 flex items-center gap-2 text-sm text-grass font-medium"
        >
          <CheckIcon className="w-4 h-4 shrink-0" />
          <span>{statusMessage}</span>
        </div>
      )}

      {errorMsg && (
        <p role="alert" className="text-sm text-alert-red font-medium">
          {errorMsg}
        </p>
      )}

      <PricingRegister
        mode="billing"
        currentPlan={farm.plan}
        switchingPlan={switchingPlan}
        onSelectPlan={(plan) => void handleSwitchPlan(plan)}
      />

      <div className="flex flex-wrap items-center gap-4 pt-2">
        <Link
          to="/app"
          className="inline-flex items-center min-h-[44px] text-sm font-medium text-barn-blue underline underline-offset-4"
        >
          {t.app.tabs.today}
        </Link>
        <Link
          to="/app?tab=sun"
          className="inline-flex items-center min-h-[44px] text-sm font-medium text-barn-blue underline underline-offset-4"
        >
          {t.app.tabs.sun}
        </Link>
      </div>
    </div>
  );
}
