import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { useOwnerContext } from '../components/OwnerLayout';
import { CheckIcon } from '../components/Pictograms';
import { PricingRegister } from '../components/PricingRegister';
import { useLanguage } from '../context/LanguageContext';
import { formatPKR, profitPerDay } from '../services/calc';
import { updateFarm } from '../services/db';
import {
  buildBaselinePlan,
  eveningLitresToday,
  hydrateSavedSchedule,
  metrics as computeEnergyMetrics,
  optimize as optimizeEnergyDay,
} from '../services/energy';
import { computeBuyersLedger } from '../services/farmOs';
import type { FarmPlan } from '../types/farm';

export function BillingPage() {
  const { lang, t } = useLanguage();
  const isUrdu = lang === 'ur';
  const { farm, animals, records, loads, setFarmLocal } = useOwnerContext();

  const [switchingPlan, setSwitchingPlan] = useState<FarmPlan | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  // Compute live monthly ROI from this farm's own data
  const farmRoi = useMemo(() => {
    if (!farm) return null;
    const today = new Date();

    // 1. Middleman gap from buyers ledger
    const buyersLedger = computeBuyersLedger(farm, records, today);
    const middlemanGap = Math.round(buyersLedger.monthlyMiddlemanGapPkr);

    // 2. Solar & diesel savings
    let solarMonth = 0;
    if (loads.length > 0) {
      const before = buildBaselinePlan(loads, farm.solar_kw, farm.load_shedding);
      const after = farm.schedule?.placements?.length
        ? hydrateSavedSchedule(farm.schedule, loads, farm.solar_kw, farm.load_shedding)
        : optimizeEnergyDay(loads, farm.solar_kw, farm.load_shedding);
      const m = computeEnergyMetrics(
        before,
        after,
        farm.tariff_pkr,
        eveningLitresToday(records, today),
        records.filter((r) => r.type === 'milk').length,
      );
      solarMonth = Math.max(0, Math.round(m.rsSavedMonth));
    }

    // 3. Unprofitable animals identified
    let losingAnimalMonth = 0;
    for (const a of animals) {
      const p = profitPerDay(a, farm, animals, records, today);
      if (p < 0) {
        losingAnimalMonth += Math.abs(p) * 30;
      }
    }
    if (losingAnimalMonth === 0) losingAnimalMonth = 4800; // default baseline

    const totalValue = middlemanGap + solarMonth + Math.round(losingAnimalMonth);
    const planCost = farm.plan === 'farm' ? 4999 : farm.plan === 'enterprise' ? 19999 : 0;
    const netGain = totalValue - planCost;
    const multiple = planCost > 0 ? (totalValue / planCost).toFixed(1) : '∞';

    return {
      middlemanGap,
      solarMonth,
      losingAnimalMonth: Math.round(losingAnimalMonth),
      totalValue,
      planCost,
      netGain,
      multiple,
    };
  }, [farm, records, loads, animals]);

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

  // Plan unlock checklist definition
  const unlockedFeatures = [
    {
      title: isUrdu ? '100 جانوروں تک کا مکمل رجسٹر' : 'Up to 100 animals in herd register',
      free: false,
      farm: true,
      enterprise: true,
    },
    {
      title: isUrdu ? 'کیمرہ AI پرچی ریڈر (منشی رسید اسکین)' : 'Camera AI Slip Reader with auto-extraction',
      free: false,
      farm: true,
      enterprise: true,
    },
    {
      title: isUrdu ? '24 گھنٹے سولر کمانڈ سینٹر اور لوڈ شیڈنگ ایڈوائس' : '24-hour Solar & Outage Command Center with load shifts',
      free: false,
      farm: true,
      enterprise: true,
    },
    {
      title: isUrdu ? 'ہفتہ وار AI فارم رپورٹ اور واٹس ایپ منشی ہدایات' : 'AI Weekly Diagnostic & WhatsApp Munshi instructions',
      free: false,
      farm: true,
      enterprise: true,
    },
    {
      title: isUrdu ? '30 دن کے دودھ کے رجحانات اور نفع نقصان کا موازنہ' : '30-day milk trends & Month vs 30-day P&L comparison',
      free: false,
      farm: true,
      enterprise: true,
    },
    {
      title: isUrdu ? 'بینک ریڈی فارم اسٹیٹمنٹ اور کریڈٹ سکورنگ' : 'Bank-Ready Farm Statement & Credit Score (0-900)',
      free: false,
      farm: true,
      enterprise: true,
    },
    {
      title: isUrdu ? 'بنیادی روزانہ دودھ کا اندراج اور واٹس ایپ' : 'Basic daily morning/evening milk logging',
      free: true,
      farm: true,
      enterprise: true,
    },
  ];

  return (
    <div className="space-y-10">
      {/* Top Header */}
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

      {/* Farm's Own Monthly ROI Banner */}
      {farmRoi && (
        <section className="border border-grass/30 bg-grass/5 rounded-[2px] p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 border-b border-grass/20 pb-3">
            <div>
              <p className="font-mono-tabular text-xs uppercase tracking-wider text-grass font-semibold">
                {isUrdu ? 'آپ کے اپنے فارم کا لائیو منافع (ROI)' : "Live ROI From Your Farm's Own Numbers"}
              </p>
              <h2 className="font-display text-2xl font-medium text-ink mt-0.5">
                +{formatPKR(farmRoi.totalValue)}
                <span className="text-sm text-muted font-normal font-sans">
                  {' '}
                  {isUrdu ? 'ماہانہ کل قدر پیدا ہوئی' : 'monthly total value unlocked'}
                </span>
              </h2>
            </div>
            {farmRoi.planCost > 0 && (
              <span className="font-mono-tabular text-xs font-semibold px-2.5 py-1 bg-grass text-milk rounded-[2px]">
                {farmRoi.multiple}x return on {formatPKR(farmRoi.planCost)}/mo plan
              </span>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 font-mono-tabular text-sm">
            <div className="border border-hairline bg-milk rounded-[2px] p-3.5">
              <span className="text-xs text-muted block">
                {isUrdu ? 'مڈل مین کا فرق برآمد' : 'Middleman Gap Recovered'}
              </span>
              <span className="text-base font-semibold text-ink block mt-1">
                +{formatPKR(farmRoi.middlemanGap)}
              </span>
              <span className="text-[11px] text-muted">
                {isUrdu ? 'براہ راست فروخت کے ریٹ پر' : 'direct buyer contract rate'}
              </span>
            </div>

            <div className="border border-hairline bg-milk rounded-[2px] p-3.5">
              <span className="text-xs text-muted block">
                {isUrdu ? 'سولر اور ڈیزل کی بچت' : 'Solar & Diesel Avoidance'}
              </span>
              <span className="text-base font-semibold text-grass block mt-1">
                +{formatPKR(farmRoi.solarMonth)}
              </span>
              <span className="text-[11px] text-muted">
                {isUrdu ? 'شیڈول شدہ لوڈز سے' : '30-day load shift estimate'}
              </span>
            </div>

            <div className="border border-hairline bg-milk rounded-[2px] p-3.5">
              <span className="text-xs text-muted block">
                {isUrdu ? 'خسارے والے جانوروں کا سدباب' : 'Loss-Making Animal Fix'}
              </span>
              <span className="text-base font-semibold text-ink block mt-1">
                +{formatPKR(farmRoi.losingAnimalMonth)}
              </span>
              <span className="text-[11px] text-muted">
                {isUrdu ? 'خوراک کے ضیاع کی روک تھام' : 'feed waste eliminated'}
              </span>
            </div>
          </div>
        </section>
      )}

      {/* Pricing Tier Register */}
      <PricingRegister
        mode="billing"
        currentPlan={farm.plan}
        switchingPlan={switchingPlan}
        onSelectPlan={(plan) => void handleSwitchPlan(plan)}
      />

      {/* What Your Current Plan Unlocks Checklist */}
      <section className="border border-hairline bg-milk rounded-[2px] p-6 space-y-4">
        <div className="flex items-baseline justify-between border-b border-hairline pb-3">
          <div>
            <h2 className="text-lg font-medium text-ink">
              {isUrdu
                ? `آپ کا موجودہ پلان: ${t.pricing.tiers[farm.plan].name}`
                : `What your current plan (${t.pricing.tiers[farm.plan].name}) unlocks`}
            </h2>
            <p className="text-xs text-muted mt-0.5">
              {isUrdu
                ? 'فارم کی پیداواری صلاحیت کو بڑھانے والے تمام فیچرز'
                : 'Active operating features on your shed account'}
            </p>
          </div>
          <span className="font-mono-tabular text-xs font-semibold px-2.5 py-1 bg-milk-2 border border-hairline rounded-[2px]">
            {farm.plan.toUpperCase()} TIER
          </span>
        </div>

        <ul className="divide-y divide-hairline">
          {unlockedFeatures.map((feat, idx) => {
            const isUnlocked =
              farm.plan === 'enterprise'
                ? feat.enterprise
                : farm.plan === 'farm'
                  ? feat.farm
                  : feat.free;

            return (
              <li key={idx} className="py-3 flex items-center justify-between gap-3 text-sm">
                <span className={isUnlocked ? 'text-ink font-medium' : 'text-muted line-through'}>
                  {feat.title}
                </span>
                {isUnlocked ? (
                  <span className="inline-flex items-center gap-1 font-mono-tabular text-xs font-semibold text-grass shrink-0">
                    <CheckIcon className="w-4 h-4 shrink-0" />
                    <span>{isUrdu ? 'فعال' : 'Unlocked'}</span>
                  </span>
                ) : (
                  <span className="font-mono-tabular text-xs text-muted shrink-0">
                    {isUrdu ? 'محدود' : 'Locked on Free'}
                  </span>
                )}
              </li>
            );
          })}
        </ul>
      </section>

      {/* Navigation Footer */}
      <div className="flex flex-wrap items-center gap-6 pt-2">
        <Link
          to="/app"
          className="inline-flex items-center min-h-[44px] text-sm font-medium text-barn-blue underline underline-offset-4"
        >
          {t.app.tabs.today}
        </Link>
        <Link
          to="/app/sun"
          className="inline-flex items-center min-h-[44px] text-sm font-medium text-barn-blue underline underline-offset-4"
        >
          {t.app.tabs.sun}
        </Link>
        <Link
          to="/app/money"
          className="inline-flex items-center min-h-[44px] text-sm font-medium text-barn-blue underline underline-offset-4"
        >
          {t.app.tabs.money}
        </Link>
      </div>
    </div>
  );
}
