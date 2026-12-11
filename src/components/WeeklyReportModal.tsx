import { useState, useEffect, useMemo } from 'react';
import { useLanguage } from '../context/LanguageContext';
import { getFarmInsight, type FarmInsightResult } from '../services/ai';
import {
  formatPKR,
  formatLitres,
  profitPerDay,
  toLocalDateKey,
} from '../services/calc';
import {
  buildBaselinePlan,
  eveningLitresToday,
  hydrateSavedSchedule,
  metrics as computeEnergyMetrics,
  optimize as optimizeEnergyDay,
  parseOutages,
} from '../services/energy';
import {
  computeBuyersLedger,
  computeVaccinationStatus,
  synthesizeOverdueVaccineAlerts,
} from '../services/farmOs';
import type { Animal, Farm, FarmAlert, FarmLoad, FarmRecord } from '../types/farm';
import { buildWhatsAppUrl } from '../utils/whatsapp';

interface WeeklyReportModalProps {
  open: boolean;
  onClose: () => void;
  farm: Farm;
  animals: Animal[];
  records: FarmRecord[];
  alerts: FarmAlert[];
  loads: FarmLoad[];
}

export function WeeklyReportModal({
  open,
  onClose,
  farm,
  animals,
  records,
  alerts,
  loads,
}: WeeklyReportModalProps) {
  const { lang } = useLanguage();
  const [report, setReport] = useState<FarmInsightResult | null>(null);
  const [loading, setLoading] = useState(false);

  const today = useMemo(() => new Date(), []);
  const todayKey = toLocalDateKey(today);

  // Split records into this week (0..6 days ago) and last week (7..13 days ago)
  const { thisWeek, lastWeek, losingAnimals, openAlertsCount, overdueVaxCount, upcomingCalvings, solarRsSavedMonth, gawalaOwed, middlemanGapMonth } =
    useMemo(() => {
      const msDay = 24 * 60 * 60 * 1000;
      const nowMs = today.getTime();

      const recsThisWeek = records.filter((r) => {
        const diff = (nowMs - new Date(r.created_at).getTime()) / msDay;
        return diff >= 0 && diff < 7;
      });

      const recsLastWeek = records.filter((r) => {
        const diff = (nowMs - new Date(r.created_at).getTime()) / msDay;
        return diff >= 7 && diff < 14;
      });

      const calcStats = (subset: FarmRecord[]) => {
        const litres = subset
          .filter((r) => r.type === 'milk' && r.litres !== null)
          .reduce((sum, r) => sum + Number(r.litres), 0);
        const revenue = litres * farm.milk_price_pkr;
        const feedCost = subset
          .filter((r) => r.type === 'feed' && r.amount_pkr)
          .reduce((sum, r) => sum + Number(r.amount_pkr), 0);
        const expenses = subset
          .filter((r) => r.type === 'expense' && r.amount_pkr)
          .reduce((sum, r) => sum + Number(r.amount_pkr), 0);
        const profit = revenue - (feedCost + expenses);
        const costPerLitre = litres > 0 ? (feedCost + expenses) / litres : 0;
        return { litres, revenue, feedCost, expenses, profit, costPerLitre };
      };

      const tw = calcStats(recsThisWeek);
      const lw = calcStats(recsLastWeek);

      const losing = animals
        .map((a) => ({
          name: a.name,
          profit: profitPerDay(a, farm, animals, records, today),
        }))
        .filter((a) => a.profit < 0)
        .sort((a, b) => a.profit - b.profit)
        .map((a) => ({ name: a.name, rsPerDay: Math.abs(a.profit) }));

      const vacs = computeVaccinationStatus(records, today);
      const overdueVax = synthesizeOverdueVaccineAlerts(farm.id, vacs).length;

      const upcomingCalv = animals.filter((a) => {
        if (a.meta?.stage === 'pregnant') return true;
        if (a.meta?.due_date) {
          const diffDays =
            (new Date(`${a.meta.due_date}T12:00:00`).getTime() - nowMs) / msDay;
          return diffDays >= 0 && diffDays <= 30;
        }
        return false;
      }).length;

      let solarSaved = 0;
      if (loads.length > 0) {
        const before = buildBaselinePlan(loads, farm.solar_kw, farm.load_shedding);
        const hasSaved = Boolean(
          farm.schedule?.placements && farm.schedule.placements.length > 0,
        );
        const after = hasSaved
          ? hydrateSavedSchedule(farm.schedule!, loads, farm.solar_kw, farm.load_shedding)
          : optimizeEnergyDay(loads, farm.solar_kw, farm.load_shedding);
        const m = computeEnergyMetrics(
          before,
          after,
          farm.tariff_pkr,
          eveningLitresToday(records, today),
          tw.litres / 7,
        );
        solarSaved = Math.max(0, Math.round(m.rsSavedMonth));
      }

      const buyers = computeBuyersLedger(farm, records, today);

      return {
        thisWeek: tw,
        lastWeek: lw,
        losingAnimals: losing,
        openAlertsCount: alerts.length,
        overdueVaxCount: overdueVax,
        upcomingCalvings: upcomingCalv,
        solarRsSavedMonth: solarSaved,
        gawalaOwed: buyers?.totalOwed ?? 0,
        middlemanGapMonth: Math.round(buyers?.monthlyMiddlemanGapPkr ?? 0),
      };
    }, [farm, animals, records, alerts, loads, today]);

  useEffect(() => {
    if (open) {
      setLoading(true);
      void getFarmInsight(
        'weekly_report',
        {
          thisWeek,
          lastWeek,
          losingAnimals,
          openAlertsCount,
          overdueVaccinesCount: overdueVaxCount,
          upcomingCalvingsCount: upcomingCalvings,
          solarRsSavedMonth,
          gawalaOwed,
          middlemanGapMonth,
        },
        lang,
      )
        .then((res) => setReport(res))
        .finally(() => setLoading(false));
    }
  }, [
    open,
    lang,
    thisWeek,
    lastWeek,
    losingAnimals,
    openAlertsCount,
    overdueVaxCount,
    upcomingCalvings,
    solarRsSavedMonth,
    gawalaOwed,
    middlemanGapMonth,
  ]);

  if (!open) return null;

  const handlePrint = () => {
    window.print();
  };

  const shareText = report
    ? `${report.title}\n\n` +
      report.points.map((p, i) => `${i + 1}. ${p}`).join('\n\n') +
      `\n\n— SunBarn Farm OS`
    : '';

  const munshiText = report ? report.urdu_message : '';

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-ink/60 backdrop-blur-[2px] overflow-y-auto"
      onClick={onClose}
    >
      <div
        className="print-area bg-milk text-ink border border-hairline rounded-[2px] max-w-3xl w-full shadow-2xl p-6 sm:p-8 space-y-6 max-h-[92vh] overflow-y-auto my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 pb-4 border-b border-hairline">
          <div>
            <div className="flex items-center gap-2 text-xs font-mono-tabular text-barn-blue">
              <span>{farm.name}</span>
              <span>·</span>
              <span>{farm.district}</span>
              <span>·</span>
              <span>Week ending {todayKey}</span>
            </div>
            <h2 className="font-serif text-2xl font-medium mt-1">
              {report?.title || (lang === 'ur' ? 'ہفتہ وار فارم رپورٹ' : 'Weekly Farm Operating Report')}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="no-print min-h-[36px] min-w-[36px] px-2 text-base text-muted hover:text-ink cursor-pointer border border-hairline rounded-[2px]"
            aria-label="Close report"
          >
            ✕
          </button>
        </div>

        {/* Numbers Comparison Table */}
        <div className="border border-hairline bg-milk-2 rounded-[2px] p-4 space-y-3">
          <h3 className="font-mono-tabular text-xs uppercase tracking-wider text-muted font-medium">
            Financial & Milk Ledger (This Week vs Last Week)
          </h3>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-mono-tabular text-xs sm:text-sm border-collapse">
              <thead>
                <tr className="border-b border-hairline text-muted">
                  <th className="py-2 pe-3 font-normal">Metric</th>
                  <th className="py-2 px-3 font-normal text-end">This Week</th>
                  <th className="py-2 px-3 font-normal text-end">Last Week</th>
                  <th className="py-2 ps-3 font-normal text-end">Change</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                <tr>
                  <td className="py-2 pe-3 font-medium">Total Milk</td>
                  <td className="py-2 px-3 text-end">{formatLitres(thisWeek.litres)}</td>
                  <td className="py-2 px-3 text-end text-muted">{formatLitres(lastWeek.litres)}</td>
                  <td className={`py-2 ps-3 text-end font-medium ${thisWeek.litres >= lastWeek.litres ? 'text-grass' : 'text-alert-red'}`}>
                    {thisWeek.litres >= lastWeek.litres ? '+' : ''}
                    {(thisWeek.litres - lastWeek.litres).toFixed(1)} L
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pe-3 font-medium">Sellable Revenue</td>
                  <td className="py-2 px-3 text-end">{formatPKR(thisWeek.revenue)}</td>
                  <td className="py-2 px-3 text-end text-muted">{formatPKR(lastWeek.revenue)}</td>
                  <td className={`py-2 ps-3 text-end font-medium ${thisWeek.revenue >= lastWeek.revenue ? 'text-grass' : 'text-alert-red'}`}>
                    {thisWeek.revenue >= lastWeek.revenue ? '+' : ''}
                    {formatPKR(thisWeek.revenue - lastWeek.revenue)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pe-3 font-medium">Feed & Expenses</td>
                  <td className="py-2 px-3 text-end">{formatPKR(thisWeek.feedCost + thisWeek.expenses)}</td>
                  <td className="py-2 px-3 text-end text-muted">{formatPKR(lastWeek.feedCost + lastWeek.expenses)}</td>
                  <td className="py-2 ps-3 text-end text-muted">
                    {formatPKR((thisWeek.feedCost + thisWeek.expenses) - (lastWeek.feedCost + lastWeek.expenses))}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pe-3 font-medium">Net Operating Profit</td>
                  <td className={`py-2 px-3 text-end font-semibold ${thisWeek.profit >= 0 ? 'text-grass' : 'text-alert-red'}`}>
                    {formatPKR(thisWeek.profit)}
                  </td>
                  <td className="py-2 px-3 text-end text-muted">{formatPKR(lastWeek.profit)}</td>
                  <td className={`py-2 ps-3 text-end font-semibold ${thisWeek.profit >= lastWeek.profit ? 'text-grass' : 'text-alert-red'}`}>
                    {thisWeek.profit >= lastWeek.profit ? '+' : ''}
                    {formatPKR(thisWeek.profit - lastWeek.profit)}
                  </td>
                </tr>
                <tr>
                  <td className="py-2 pe-3 font-medium">Cost / Litre</td>
                  <td className="py-2 px-3 text-end">{formatPKR(thisWeek.costPerLitre)}</td>
                  <td className="py-2 px-3 text-end text-muted">{formatPKR(lastWeek.costPerLitre)}</td>
                  <td className="py-2 ps-3 text-end text-muted">
                    {(thisWeek.costPerLitre - lastWeek.costPerLitre).toFixed(1)} Rs/L
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>

        {/* 7 AI Analytical Points */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-medium text-sm text-ink">
              {lang === 'ur' ? '7 کلیدی تجزیاتی نکات' : '7 Key Operating Insights'}
            </h3>
            {report && (
              <span className="font-mono-tabular text-[11px] text-muted px-2 py-0.5 border border-hairline rounded-[2px]">
                {report.source === 'gemini' ? 'Gemini AI' : 'On-device'}
              </span>
            )}
          </div>

          {loading ? (
            <div className="p-8 text-center text-sm font-mono-tabular text-muted animate-pulse">
              Generating weekly report from farm registers…
            </div>
          ) : report ? (
            <ol className="divide-y divide-hairline border-y border-hairline font-sans text-sm text-ink list-decimal list-inside space-y-1">
              {report.points.map((pt, idx) => (
                <li key={idx} className="py-2.5 leading-relaxed">
                  <span className="font-normal">{pt}</span>
                </li>
              ))}
            </ol>
          ) : null}
        </div>

        {/* Action Buttons */}
        <div className="no-print pt-3 flex flex-wrap items-center justify-between gap-3 border-t border-hairline">
          <div className="flex flex-wrap items-center gap-2">
            <a
              href={buildWhatsAppUrl(shareText)}
              target="_blank"
              rel="noopener noreferrer"
              className="min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] font-mono-tabular text-xs font-medium hover:bg-barn-blue transition-colors flex items-center gap-2"
            >
              Send to WhatsApp
            </a>
            {munshiText && (
              <a
                href={buildWhatsAppUrl(munshiText)}
                target="_blank"
                rel="noopener noreferrer"
                className="min-h-[44px] px-4 py-2 border border-hairline bg-milk-2 text-barn-blue rounded-[2px] font-mono-tabular text-xs font-medium hover:border-barn-blue transition-colors flex items-center gap-2"
              >
                Send munshi instructions
              </a>
            )}
            <button
              type="button"
              onClick={handlePrint}
              className="min-h-[44px] px-4 py-2 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-xs font-medium text-ink hover:border-ink transition-colors cursor-pointer"
            >
              Print / Save PDF
            </button>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[44px] px-4 py-2 border border-hairline rounded-[2px] font-mono-tabular text-xs text-muted hover:text-ink cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
