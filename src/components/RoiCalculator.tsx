import { useState } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { formatPKR } from '../services/calc';

interface RoiCalculatorProps {
  nightMode?: boolean;
}

export function RoiCalculator({ nightMode = false }: RoiCalculatorProps) {
  const { t, lang } = useLanguage();
  const bc = t.landing.businessCase;
  const isUrdu = lang === 'ur';

  const [animals, setAnimals] = useState(40);

  // Pure unit-economics math: Rs 1,350/animal/mo recovered (Rs 54,000/mo at 40 animals)
  const monthlyLossStopped = animals * 1350;
  const planCost = animals <= 10 ? 0 : animals > 100 ? 12999 : 4999;
  const planTierLabel =
    animals <= 10 ? bc.freePlanLabel : animals > 100 ? bc.enterprisePlanLabel : bc.farmPlanLabel;
  const netMonthlyProfit = monthlyLossStopped - planCost;
  const returnMultiple = planCost > 0 ? (monthlyLossStopped / planCost).toFixed(1) : null;
  const paybackDays =
    planCost > 0 ? Math.max(1, Math.round((planCost / monthlyLossStopped) * 30)) : 0;

  const ruleBorder = nightMode ? 'border-muted' : 'border-hairline';
  const divideRule = nightMode ? 'divide-muted' : 'divide-hairline';
  const textSecondary = nightMode ? 'text-milk-2' : 'text-muted';
  const ledgerBg = nightMode ? 'bg-ink border-muted text-milk' : 'bg-milk border-hairline text-ink';
  const netGainColor = nightMode ? 'text-butter-sun' : 'text-grass';

  return (
    <div className="space-y-10">
      {/* Header */}
      <div className="space-y-2">
        <p className={`font-mono-tabular text-xs uppercase tracking-wider ${textSecondary}`}>
          {bc.kicker}
        </p>
        <h2 className="text-display-sm font-medium">{bc.heading}</h2>
        <p className={`text-base leading-relaxed max-w-2xl ${textSecondary}`}>{bc.subtitle}</p>
      </div>

      {/* 1-Slider Editorial Ledger */}
      <div className={`border ${ledgerBg} rounded-[2px] p-5 sm:p-7 space-y-6 transition-colors`}>
        <div className={`pb-5 border-b ${ruleBorder} space-y-3`}>
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <label htmlFor="roi-herd-slider" className="text-base font-medium cursor-pointer">
              {bc.sliderLabel}
            </label>
            <span className="font-display text-3xl font-medium tabular-nums">
              {animals}{' '}
              <span className={`font-mono-tabular text-xs font-normal ${textSecondary}`}>
                {bc.animalsUnit}
              </span>
            </span>
          </div>
          <input
            id="roi-herd-slider"
            type="range"
            min={10}
            max={150}
            step={1}
            value={animals}
            onChange={(e) => setAnimals(Number(e.target.value))}
            className="w-full h-2 accent-azure-barn cursor-pointer"
          />
          <div className={`flex items-center justify-between font-mono-tabular text-[11px] ${textSecondary}`}>
            <span>10 {bc.animalsUnit}</span>
            <span>40 {bc.animalsUnit}</span>
            <span>100 {bc.animalsUnit}</span>
            <span>150 {bc.animalsUnit}</span>
          </div>
        </div>

        {/* 3 Crisp Ledger Figures */}
        <dl className={`divide-y ${divideRule}`}>
          <div className="py-3.5 flex flex-wrap items-baseline justify-between gap-2">
            <dt className={`text-sm sm:text-base ${textSecondary}`}>{bc.lossStoppedLabel}</dt>
            <dd className="font-mono-tabular text-base sm:text-lg font-semibold whitespace-nowrap">
              +{formatPKR(monthlyLossStopped)}
              {bc.perMonth}
            </dd>
          </div>

          <div className="py-3.5 flex flex-wrap items-baseline justify-between gap-2">
            <dt className={`text-sm sm:text-base ${textSecondary}`}>
              {bc.subscriptionLabel}{' '}
              <span className="font-mono-tabular text-xs">({planTierLabel})</span>
            </dt>
            <dd className="font-mono-tabular text-base sm:text-lg font-medium whitespace-nowrap">
              {planCost === 0 ? `${formatPKR(0)}${bc.perMonth}` : `−${formatPKR(planCost)}${bc.perMonth}`}
            </dd>
          </div>

          <div className="pt-4 flex flex-col sm:flex-row sm:items-baseline justify-between gap-2">
            <dt className="text-sm sm:text-base font-medium">{bc.netGainLabel}</dt>
            <dd className="text-start sm:text-end">
              <span className={`font-display text-2xl sm:text-3xl font-medium ${netGainColor}`}>
                +{formatPKR(netMonthlyProfit)}
                {bc.perMonth}
              </span>
              {returnMultiple && (
                <p className={`font-mono-tabular text-xs mt-1 ${textSecondary}`}>
                  {returnMultiple}× {bc.paybackSuffix} {paybackDays} {bc.daysUnit}
                </p>
              )}
              {!returnMultiple && (
                <p className={`font-mono-tabular text-xs mt-1 ${textSecondary}`}>
                  {isUrdu ? 'مفت پلان — 100% بچت فارم کے پاس' : 'Free tier — 100% kept by the farm'}
                </p>
              )}
            </dd>
          </div>
        </dl>
      </div>

      {/* 3-Column Ruled Venture Scale Strip */}
      <div className="space-y-4">
        <p className={`font-mono-tabular text-xs uppercase tracking-wider ${textSecondary}`}>
          {bc.scaleKicker}
        </p>
        <div className={`grid grid-cols-1 md:grid-cols-3 border-t border-b ${ruleBorder} divide-y md:divide-y-0 md:divide-x ${divideRule}`}>
          <div className="py-5 md:pe-6 space-y-1.5">
            <h3 className="text-base font-medium">{bc.scaleCols.wedgeTitle}</h3>
            <p className={`text-sm leading-relaxed ${textSecondary}`}>{bc.scaleCols.wedgeBody}</p>
          </div>
          <div className="py-5 md:px-6 space-y-1.5">
            <h3 className="text-base font-medium">{bc.scaleCols.roiTitle}</h3>
            <p className={`text-sm leading-relaxed ${textSecondary}`}>{bc.scaleCols.roiBody}</p>
          </div>
          <div className="py-5 md:ps-6 space-y-1.5">
            <h3 className="text-base font-medium">{bc.scaleCols.expansionTitle}</h3>
            <p className={`text-sm leading-relaxed ${textSecondary}`}>{bc.scaleCols.expansionBody}</p>
          </div>
        </div>
      </div>
    </div>
  );
}
