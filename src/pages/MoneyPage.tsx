import { useMemo, useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { AiInsightCard } from '../components/AiInsightCard';
import { useOwnerContext } from '../components/OwnerLayout';
import { DropIcon } from '../components/Pictograms';
import { WeeklyReportModal } from '../components/WeeklyReportModal';
import { useLanguage } from '../context/LanguageContext';
import { getFarmInsight, type FarmInsightResult } from '../services/ai';
import { formatLitres, formatPKR, toLocalDateKey } from '../services/calc';
import { insertOwnerRecords, updateFarm } from '../services/db';
import {
  buildBaselinePlan,
  eveningLitresToday,
  hydrateSavedSchedule,
  optimize as optimizeEnergyDay,
} from '../services/energy';
import {
  addDaysToDateKey,
  computeBuyersLedger,
  computeCreditScore,
  computeMonthlyPnL,
  computeVaccinationStatus,
  getFarmBuyers,
} from '../services/farmOs';
import type { FarmBuyer, MilkSession } from '../types/farm';

export function MoneyPage() {
  const { lang, t } = useLanguage();
  const { farm, animals, records, alerts, loads, setFarmLocal, appendRecordsLocal } = useOwnerContext();

  const today = new Date();
  const todayKey = toLocalDateKey(today);
  const yesterdayKey = addDaysToDateKey(todayKey, -1);

  // Milk sheet inline cell editing
  const [editingCell, setEditingCell] = useState<{
    animalId: string;
    session: MilkSession;
  } | null>(null);
  const [cellLitres, setCellLitres] = useState('');
  const [cellSaving, setCellSaving] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);

  // Buyers ledger forms
  const buyers = useMemo(() => (farm ? getFarmBuyers(farm) : []), [farm]);
  const [activeBuyerForm, setActiveBuyerForm] = useState<'none' | 'sale' | 'payment' | 'edit'>(
    'none',
  );
  const [selectedBuyer, setSelectedBuyer] = useState<string>('');
  const [saleLitres, setSaleLitres] = useState('120');
  const [saleRate, setSaleRate] = useState('');
  const [paymentAmount, setPaymentAmount] = useState('25000');
  const [editableBuyers, setEditableBuyers] = useState<FarmBuyer[]>([]);
  const [buyerSaving, setBuyerSaving] = useState(false);
  const [buyerFeedback, setBuyerFeedback] = useState<string | null>(null);
  const [buyerError, setBuyerError] = useState<string | null>(null);

  // AI buyer advice
  const [buyerAi, setBuyerAi] = useState<FarmInsightResult | null>(null);
  const [buyerAiLoading, setBuyerAiLoading] = useState(false);
  const [weeklyReportOpen, setWeeklyReportOpen] = useState(false);

  // Milk totals per animal for today & yesterday
  const milkSheetRows = useMemo(() => {
    return animals.map((animal) => {
      let todayAm = 0;
      let todayPm = 0;
      let yestTotal = 0;
      for (const rec of records) {
        if (rec.type !== 'milk' || rec.animal_id !== animal.id) continue;
        const k = toLocalDateKey(rec.created_at);
        const l = Number(rec.litres ?? 0);
        if (k === todayKey) {
          if (rec.session === 'evening') todayPm += l;
          else todayAm += l;
        } else if (k === yesterdayKey) {
          yestTotal += l;
        }
      }
      return {
        animal,
        todayAm,
        todayPm,
        todayTotal: todayAm + todayPm,
        yestTotal,
      };
    });
  }, [animals, records, todayKey, yesterdayKey]);

  const sheetTotals = useMemo(() => {
    return milkSheetRows.reduce(
      (acc, r) => ({
        am: acc.am + r.todayAm,
        pm: acc.pm + r.todayPm,
        today: acc.today + r.todayTotal,
        yesterday: acc.yesterday + r.yestTotal,
      }),
      { am: 0, pm: 0, today: 0, yesterday: 0 },
    );
  }, [milkSheetRows]);

  const buyersLedger = useMemo(() => {
    if (!farm) return null;
    return computeBuyersLedger(farm, records, today);
  }, [farm, records]);

  const monthlyGridEnergyRs = useMemo(() => {
    if (!farm || loads.length === 0) return 0;
    const hasSaved = Boolean(
      farm.schedule?.placements && farm.schedule.placements.length > 0,
    );
    const plan = hasSaved
      ? hydrateSavedSchedule(farm.schedule!, loads, farm.solar_kw, farm.load_shedding)
      : optimizeEnergyDay(loads, farm.solar_kw, farm.load_shedding);
    // Keep reference to baseline so tree stays consistent
    void buildBaselinePlan;
    void eveningLitresToday;
    return Math.round(plan.gridKwh * farm.tariff_pkr * 30);
  }, [farm, loads]);

  // Calendar month vs 30-day baseline calculation
  const currentMonthPnL = useMemo(() => {
    if (!farm) return null;
    const firstOfMonth = new Date(today.getFullYear(), today.getMonth(), 1);
    const dayCount = Math.max(1, today.getDate());
    const firstKey = toLocalDateKey(firstOfMonth);
    let monthLitres = 0;
    let monthRevenue = 0;
    let monthFeed = 0;
    let monthExpenses = 0;

    for (const rec of records) {
      const k = toLocalDateKey(rec.created_at);
      if (k < firstKey || k > todayKey) continue;
      if (rec.type === 'milk') monthLitres += Number(rec.litres ?? 0);
      else if (rec.type === 'sale') monthRevenue += Number(rec.amount_pkr ?? 0);
      else if (rec.type === 'feed') monthFeed += Number(rec.amount_pkr ?? 0);
      else if (rec.type === 'expense') monthExpenses += Number(rec.amount_pkr ?? 0);
    }
    const scaledRev =
      monthRevenue > 0 ? monthRevenue : monthLitres * Number(farm.milk_price_pkr || 0);
    const scaledEnergy = Math.round((monthlyGridEnergyRs / 30) * dayCount);
    const net = scaledRev - monthFeed - monthExpenses - scaledEnergy;
    const costPerL =
      monthLitres > 0 ? (monthFeed + monthExpenses + scaledEnergy) / monthLitres : 0;
    return {
      dayCount,
      litres: monthLitres,
      revenue: scaledRev,
      feed: monthFeed,
      expenses: monthExpenses,
      energy: scaledEnergy,
      netProfit: net,
      costPerLitre: costPerL,
    };
  }, [farm, records, today, todayKey, monthlyGridEnergyRs]);

  const pnl = useMemo(() => {
    if (!farm) return null;
    return computeMonthlyPnL(farm, animals, records, monthlyGridEnergyRs, today);
  }, [farm, animals, records, monthlyGridEnergyRs]);

  const vaccinations = useMemo(() => computeVaccinationStatus(records, today), [records]);

  const creditScore = useMemo(() => {
    if (!buyersLedger || !pnl) return null;
    return computeCreditScore(records, vaccinations, buyersLedger, pnl, today);
  }, [records, vaccinations, buyersLedger, pnl]);

  if (!farm || !buyersLedger || !pnl || !creditScore) return null;

  const activeBuyerChoice = selectedBuyer || buyers[0]?.name || 'Gawala';

  const openCellEditor = (animalId: string, session: MilkSession) => {
    setEditingCell({ animalId, session });
    setCellLitres('');
    setSheetError(null);
  };

  const handleSaveCell = async (e: FormEvent) => {
    e.preventDefault();
    if (!editingCell) return;
    const litres = Number(cellLitres);
    if (!Number.isFinite(litres) || litres <= 0) {
      setSheetError(t.auth.errors.requiredFields);
      return;
    }
    const targetAnimal = animals.find((a) => a.id === editingCell.animalId);
    if (!targetAnimal) return;

    setCellSaving(true);
    setSheetError(null);
    try {
      const inserted = await insertOwnerRecords(
        farm.id,
        `${targetAnimal.name} ${litres} L ${editingCell.session}`,
        [
          {
            type: 'milk',
            animal_id: targetAnimal.id,
            animal_name: targetAnimal.name,
            litres,
            session: editingCell.session,
            symptom: null,
            medicine: null,
            withdrawal_days: null,
            item: null,
            quantity: null,
            unit: null,
            amount_pkr: null,
            assumption: null,
            matched_phrase: `${targetAnimal.name} ${litres}L`,
          },
        ],
      );
      appendRecordsLocal(inserted);
      setEditingCell(null);
      setCellLitres('');
    } catch (err) {
      setSheetError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setCellSaving(false);
    }
  };

  const openSaleForm = () => {
    const defBuyer = buyers[0];
    setSelectedBuyer(defBuyer?.name ?? '');
    setSaleRate(String(defBuyer?.rate ?? farm.milk_price_pkr));
    setBuyerFeedback(null);
    setBuyerError(null);
    setActiveBuyerForm((prev) => (prev === 'sale' ? 'none' : 'sale'));
  };

  const openPaymentForm = () => {
    setSelectedBuyer(buyers[0]?.name ?? '');
    setBuyerFeedback(null);
    setBuyerError(null);
    setActiveBuyerForm((prev) => (prev === 'payment' ? 'none' : 'payment'));
  };

  const openEditBuyers = () => {
    setEditableBuyers(buyers.map((b) => ({ ...b })));
    setBuyerFeedback(null);
    setBuyerError(null);
    setActiveBuyerForm((prev) => (prev === 'edit' ? 'none' : 'edit'));
  };

  const handleRecordSale = async (e: FormEvent) => {
    e.preventDefault();
    const litres = Number(saleLitres);
    const rate = Number(saleRate || farm.milk_price_pkr);
    if (!activeBuyerChoice || !Number.isFinite(litres) || litres <= 0 || !Number.isFinite(rate) || rate <= 0) {
      setBuyerError(t.auth.errors.requiredFields);
      return;
    }

    setBuyerSaving(true);
    setBuyerError(null);
    setBuyerFeedback(null);
    try {
      const amount = Math.round(litres * rate);
      const inserted = await insertOwnerRecords(
        farm.id,
        `Sold ${litres} L to ${activeBuyerChoice} @ Rs ${rate}`,
        [
          {
            type: 'sale',
            animal_id: null,
            animal_name: null,
            litres,
            session: null,
            symptom: null,
            medicine: null,
            withdrawal_days: null,
            item: activeBuyerChoice,
            quantity: litres,
            unit: 'litre',
            amount_pkr: amount,
            assumption: null,
            matched_phrase: `${litres} L @ Rs ${rate}`,
            extra: {
              buyer: activeBuyerChoice,
              rate,
              paid: false,
            },
          },
        ],
      );
      appendRecordsLocal(inserted);
      setBuyerFeedback(t.app.money.saleSaved);
      setActiveBuyerForm('none');
    } catch (err) {
      setBuyerError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setBuyerSaving(false);
    }
  };

  const handleRecordPayment = async (e: FormEvent) => {
    e.preventDefault();
    const amount = Number(paymentAmount);
    if (!activeBuyerChoice || !Number.isFinite(amount) || amount <= 0) {
      setBuyerError(t.auth.errors.requiredFields);
      return;
    }

    setBuyerSaving(true);
    setBuyerError(null);
    setBuyerFeedback(null);
    try {
      const inserted = await insertOwnerRecords(
        farm.id,
        `${activeBuyerChoice} payment Rs ${amount}`,
        [
          {
            type: 'payment',
            animal_id: null,
            animal_name: null,
            litres: null,
            session: null,
            symptom: null,
            medicine: null,
            withdrawal_days: null,
            item: activeBuyerChoice,
            quantity: null,
            unit: null,
            amount_pkr: Math.round(amount),
            assumption: null,
            matched_phrase: `Rs ${amount}`,
            extra: {
              buyer: activeBuyerChoice,
              direction: 'in',
            },
          },
        ],
      );
      appendRecordsLocal(inserted);
      setBuyerFeedback(t.app.money.paymentSaved);
      setActiveBuyerForm('none');
    } catch (err) {
      setBuyerError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setBuyerSaving(false);
    }
  };

  const handleSaveBuyers = async (e: FormEvent) => {
    e.preventDefault();
    const cleaned = editableBuyers
      .map((b) => ({
        name: b.name.trim(),
        rate: Number(b.rate),
        terms: b.terms?.trim() || undefined,
      }))
      .filter((b) => b.name && Number.isFinite(b.rate) && b.rate > 0);

    if (cleaned.length === 0) {
      setBuyerError(t.auth.errors.requiredFields);
      return;
    }

    setBuyerSaving(true);
    setBuyerError(null);
    setBuyerFeedback(null);
    try {
      const updated = await updateFarm(farm.id, {
        schedule: {
          ...(farm.schedule ?? {}),
          buyers: cleaned,
        },
      });
      setFarmLocal(updated);
      setBuyerFeedback(t.app.money.buyersSaved);
      setActiveBuyerForm('none');
    } catch (err) {
      setBuyerError(err instanceof Error ? err.message : t.auth.errors.generic);
    } finally {
      setBuyerSaving(false);
    }
  };

  const handleRunBuyerAi = async () => {
    setBuyerAiLoading(true);
    try {
      const res = await getFarmInsight(
        'buyer_advice',
        {
          buyers: buyersLedger.rows,
          litres30: Math.round(buyersLedger.litresSold30Projected),
          owed: Math.round(buyersLedger.totalOwed),
          monthlyGap: Math.round(buyersLedger.monthlyMiddlemanGapPkr),
        },
        lang,
      );
      setBuyerAi(res);
    } finally {
      setBuyerAiLoading(false);
    }
  };

  return (
    <div className="space-y-12">
      <div className="no-print flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2.5 text-barn-blue mb-1.5">
            <DropIcon className="w-5 h-5" />
            <span className="font-mono-tabular text-xs text-muted">
              {farm.milk_price_pkr} PKR/L
            </span>
          </div>
          <h1 className="text-display-sm font-medium">{t.app.money.heading}</h1>
          <p className="text-sm text-muted mt-1 max-w-2xl">{t.app.money.subheading}</p>
        </div>
        <button
          type="button"
          onClick={() => setWeeklyReportOpen(true)}
          className="inline-flex items-center px-4 py-2 border border-ink bg-milk text-ink rounded-[2px] font-mono-tabular text-xs font-semibold hover:bg-butter-sun hover:border-ink transition-colors cursor-pointer whitespace-nowrap self-start sm:self-auto"
        >
          <span>{t.app.money.weeklyReportBtn}</span>
        </button>
      </div>

      {/* a) Today's Milk Sheet */}
      <section className="no-print border border-hairline bg-milk rounded-[2px] p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <h2 className="text-lg font-medium">{t.app.money.milkSheetTitle}</h2>
            <p className="text-xs text-muted">{t.app.money.milkSheetHint}</p>
          </div>
          <div className="font-mono-tabular text-sm flex flex-wrap gap-4">
            <span>
              {t.composer.morning}: <strong>{formatLitres(sheetTotals.am)}</strong>
            </span>
            <span>
              {t.composer.evening}: <strong>{formatLitres(sheetTotals.pm)}</strong>
            </span>
            <span className="text-grass">
              {t.app.money.totalLabel}: <strong>{formatLitres(sheetTotals.today)}</strong>
            </span>
            <span className="text-muted">
              {t.app.money.yesterdayLabel}: {formatLitres(sheetTotals.yesterday)}
            </span>
          </div>
        </div>

        {sheetError && (
          <p role="alert" className="text-sm text-alert-red font-medium">
            {sheetError}
          </p>
        )}

        <div className="overflow-x-auto border-t border-hairline">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline text-xs font-mono-tabular text-muted">
                <th className="py-2.5 pe-3 font-normal">{t.app.herd.cols.animal}</th>
                <th className="py-2.5 px-3 font-normal text-end">{t.composer.morning}</th>
                <th className="py-2.5 px-3 font-normal text-end">{t.composer.evening}</th>
                <th className="py-2.5 px-3 font-normal text-end">{t.app.money.totalLabel}</th>
                <th className="py-2.5 ps-3 font-normal text-end hidden sm:table-cell">
                  {t.app.money.yesterdayLabel}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {milkSheetRows.map((row) => {
                const isAmEditing =
                  editingCell?.animalId === row.animal.id && editingCell.session === 'morning';
                const isPmEditing =
                  editingCell?.animalId === row.animal.id && editingCell.session === 'evening';

                return (
                  <tr key={row.animal.id} className="hover:bg-milk-2">
                    <td className="py-2.5 pe-3">
                      <Link
                        to={`/app/animals/${row.animal.id}`}
                        className="text-sm font-medium text-ink hover:underline underline-offset-4"
                      >
                        {row.animal.name}
                      </Link>
                      <span className="ms-2 font-mono-tabular text-xs text-muted">
                        #{row.animal.tag}
                      </span>
                    </td>

                    <td className="py-2 px-2 text-end">
                      {isAmEditing ? (
                        <form
                          onSubmit={handleSaveCell}
                          className="inline-flex items-center gap-1 justify-end"
                        >
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            autoFocus
                            value={cellLitres}
                            onChange={(e) => setCellLitres(e.target.value)}
                            placeholder="+ L"
                            className="w-20 min-h-[38px] px-2 py-1 bg-milk border border-ink rounded-[2px] font-mono-tabular text-sm text-end"
                          />
                          <button
                            type="submit"
                            disabled={cellSaving}
                            className="min-h-[38px] px-2.5 py-1 bg-ink text-milk rounded-[2px] text-xs font-mono-tabular cursor-pointer"
                          >
                            OK
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openCellEditor(row.animal.id, 'morning')}
                          className="min-h-[38px] px-2.5 py-1 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-xs sm:text-sm text-ink hover:border-ink cursor-pointer"
                        >
                          {row.todayAm > 0 ? formatLitres(row.todayAm) : `+ ${t.app.money.tapToLog}`}
                        </button>
                      )}
                    </td>

                    <td className="py-2 px-2 text-end">
                      {isPmEditing ? (
                        <form
                          onSubmit={handleSaveCell}
                          className="inline-flex items-center gap-1 justify-end"
                        >
                          <input
                            type="number"
                            step="0.5"
                            min="0.5"
                            autoFocus
                            value={cellLitres}
                            onChange={(e) => setCellLitres(e.target.value)}
                            placeholder="+ L"
                            className="w-20 min-h-[38px] px-2 py-1 bg-milk border border-ink rounded-[2px] font-mono-tabular text-sm text-end"
                          />
                          <button
                            type="submit"
                            disabled={cellSaving}
                            className="min-h-[38px] px-2.5 py-1 bg-ink text-milk rounded-[2px] text-xs font-mono-tabular cursor-pointer"
                          >
                            OK
                          </button>
                        </form>
                      ) : (
                        <button
                          type="button"
                          onClick={() => openCellEditor(row.animal.id, 'evening')}
                          className="min-h-[38px] px-2.5 py-1 border border-hairline bg-milk rounded-[2px] font-mono-tabular text-xs sm:text-sm text-ink hover:border-ink cursor-pointer"
                        >
                          {row.todayPm > 0 ? formatLitres(row.todayPm) : `+ ${t.app.money.tapToLog}`}
                        </button>
                      )}
                    </td>

                    <td className="py-2.5 px-3 text-end font-mono-tabular text-sm font-medium">
                      {formatLitres(row.todayTotal)}
                    </td>

                    <td className="py-2.5 ps-3 text-end font-mono-tabular text-xs text-muted hidden sm:table-cell">
                      {formatLitres(row.yestTotal)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* b) Buyers Ledger & c) Middleman Gap */}
      <section className="no-print space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-xl font-medium">{t.app.money.buyersTitle}</h2>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={openSaleForm}
              className="min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-xs font-medium hover:bg-barn-blue transition-colors cursor-pointer"
            >
              {t.app.money.recordSaleBtn}
            </button>
            <button
              type="button"
              onClick={openPaymentForm}
              className="min-h-[44px] px-4 py-2 border border-ink bg-milk text-ink rounded-[2px] text-xs font-medium hover:bg-butter-sun transition-colors cursor-pointer"
            >
              {t.app.money.recordPaymentBtn}
            </button>
            <button
              type="button"
              onClick={openEditBuyers}
              className="min-h-[44px] px-3.5 py-2 border border-hairline bg-milk text-muted rounded-[2px] text-xs font-mono-tabular hover:text-ink hover:border-ink cursor-pointer"
            >
              {t.app.money.editBuyersBtn}
            </button>
          </div>
        </div>

        {buyerError && (
          <p role="alert" className="text-sm text-alert-red font-medium">
            {buyerError}
          </p>
        )}
        {buyerFeedback && (
          <p role="status" className="text-sm text-grass font-medium">
            {buyerFeedback}
          </p>
        )}

        {/* Inline Sale / Payment / Edit Buyers Forms */}
        {activeBuyerForm === 'sale' && (
          <form
            onSubmit={handleRecordSale}
            className="border border-ink bg-milk-2 rounded-[2px] p-5 grid grid-cols-1 sm:grid-cols-4 gap-4 items-end"
          >
            <div>
              <label htmlFor="sale-buyer" className="block text-xs font-medium mb-1">
                {t.app.money.buyerSelectLabel}
              </label>
              <select
                id="sale-buyer"
                value={activeBuyerChoice}
                onChange={(e) => {
                  const name = e.target.value;
                  setSelectedBuyer(name);
                  const found = buyers.find((b) => b.name === name);
                  if (found) setSaleRate(String(found.rate));
                }}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm"
              >
                {buyers.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="sale-litres" className="block text-xs font-medium mb-1">
                {t.app.money.saleLitresLabel}
              </label>
              <input
                id="sale-litres"
                type="number"
                min="1"
                step="0.5"
                value={saleLitres}
                onChange={(e) => setSaleLitres(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm"
              />
            </div>
            <div>
              <label htmlFor="sale-rate" className="block text-xs font-medium mb-1">
                {t.app.money.saleRateLabel}
              </label>
              <input
                id="sale-rate"
                type="number"
                min="1"
                step="1"
                value={saleRate}
                onChange={(e) => setSaleRate(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={buyerSaving}
              className="min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              {buyerSaving ? t.app.animalDetail.saving : t.app.money.recordSaleBtn}
            </button>
          </form>
        )}

        {activeBuyerForm === 'payment' && (
          <form
            onSubmit={handleRecordPayment}
            className="border border-ink bg-milk-2 rounded-[2px] p-5 grid grid-cols-1 sm:grid-cols-3 gap-4 items-end"
          >
            <div>
              <label htmlFor="pay-buyer" className="block text-xs font-medium mb-1">
                {t.app.money.buyerSelectLabel}
              </label>
              <select
                id="pay-buyer"
                value={activeBuyerChoice}
                onChange={(e) => setSelectedBuyer(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm"
              >
                {buyers.map((b) => (
                  <option key={b.name} value={b.name}>
                    {b.name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="pay-amount" className="block text-xs font-medium mb-1">
                {t.app.money.paymentAmountLabel}
              </label>
              <input
                id="pay-amount"
                type="number"
                min="1"
                step="1"
                value={paymentAmount}
                onChange={(e) => setPaymentAmount(e.target.value)}
                className="w-full min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm"
              />
            </div>
            <button
              type="submit"
              disabled={buyerSaving}
              className="min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-sm font-medium cursor-pointer disabled:opacity-60"
            >
              {buyerSaving ? t.app.animalDetail.saving : t.app.money.recordPaymentBtn}
            </button>
          </form>
        )}

        {activeBuyerForm === 'edit' && (
          <form
            onSubmit={handleSaveBuyers}
            className="border border-ink bg-milk-2 rounded-[2px] p-5 space-y-4"
          >
            {editableBuyers.map((b, idx) => (
              <div key={idx} className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <input
                  type="text"
                  value={b.name}
                  onChange={(e) =>
                    setEditableBuyers((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, name: e.target.value } : item)),
                    )
                  }
                  placeholder={t.app.money.colBuyer}
                  className="min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm"
                />
                <input
                  type="number"
                  value={b.rate}
                  onChange={(e) =>
                    setEditableBuyers((prev) =>
                      prev.map((item, i) =>
                        i === idx ? { ...item, rate: Number(e.target.value) } : item,
                      ),
                    )
                  }
                  placeholder={t.app.money.saleRateLabel}
                  className="min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] font-mono-tabular text-sm"
                />
                <input
                  type="text"
                  value={b.terms ?? ''}
                  onChange={(e) =>
                    setEditableBuyers((prev) =>
                      prev.map((item, i) => (i === idx ? { ...item, terms: e.target.value } : item)),
                    )
                  }
                  placeholder={t.app.money.buyerTermsLabel}
                  className="min-h-[44px] px-3 py-2 bg-milk border border-hairline rounded-[2px] text-sm"
                />
              </div>
            ))}
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() =>
                  setEditableBuyers((prev) => [
                    ...prev,
                    { name: '', rate: farm.milk_price_pkr, terms: 'cash' },
                  ])
                }
                className="min-h-[44px] px-3.5 py-2 border border-hairline bg-milk rounded-[2px] text-xs font-mono-tabular cursor-pointer"
              >
                + {t.app.money.colBuyer}
              </button>
              <button
                type="submit"
                disabled={buyerSaving}
                className="min-h-[44px] px-4 py-2 bg-ink text-milk rounded-[2px] text-sm font-medium cursor-pointer disabled:opacity-60"
              >
                {buyerSaving ? t.app.animalDetail.saving : t.app.money.saveBuyersBtn}
              </button>
            </div>
          </form>
        )}

        {/* Buyers Table */}
        <div className="overflow-x-auto border-t border-hairline">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-hairline text-xs font-mono-tabular text-muted">
                <th className="py-3 pe-3 font-normal">{t.app.money.colBuyer}</th>
                <th className="py-3 px-3 font-normal text-end">{t.app.money.colLitresWeek}</th>
                <th className="py-3 px-3 font-normal text-end">{t.app.money.colRate}</th>
                <th className="py-3 px-3 font-normal text-end">{t.app.money.colBilled}</th>
                <th className="py-3 px-3 font-normal text-end">{t.app.money.colPaid}</th>
                <th className="py-3 ps-3 font-normal text-end">{t.app.money.colOwed}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-hairline">
              {buyersLedger.rows.map((row) => (
                <tr key={row.buyer.name}>
                  <td className="py-3.5 pe-3">
                    <p className="font-medium text-ink">{row.buyer.name}</p>
                    {row.buyer.terms && (
                      <p className="text-xs text-muted">{row.buyer.terms}</p>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-end font-mono-tabular text-sm">
                    {formatLitres(row.litresThisWeek)}
                  </td>
                  <td className="py-3.5 px-3 text-end font-mono-tabular text-sm">
                    {formatPKR(row.buyer.rate)}/L
                  </td>
                  <td className="py-3.5 px-3 text-end font-mono-tabular text-sm">
                    {formatPKR(row.totalBilled)}
                  </td>
                  <td className="py-3.5 px-3 text-end font-mono-tabular text-sm text-grass">
                    {formatPKR(row.totalPaid)}
                  </td>
                  <td
                    className={`py-3.5 ps-3 text-end font-mono-tabular text-sm font-semibold ${
                      row.owed > 0 ? 'text-alert-red' : 'text-ink'
                    }`}
                  >
                    {formatPKR(row.owed)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        {/* Middleman Gap Card */}
        <div className="border border-hairline bg-milk-2 rounded-[2px] p-5 sm:p-6 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <p className="font-mono-tabular text-xs text-muted">
                {t.app.money.middlemanTitle}
              </p>
              {buyersLedger.monthlyMiddlemanGapPkr > 0 ? (
                <p className="text-display-sm font-medium text-ink">
                  <span className="font-mono-tabular text-alert-red font-semibold">
                    {formatPKR(buyersLedger.monthlyMiddlemanGapPkr)}
                  </span>{' '}
                  {t.app.money.middlemanLeftPrefix} {buyersLedger.bestBuyer.name} (
                  <span className="font-mono-tabular">
                    {formatPKR(buyersLedger.bestBuyer.rate)}/L
                  </span>
                  ) {t.app.money.middlemanLeftSuffix}
                </p>
              ) : (
                <p className="text-base font-medium text-grass">
                  {t.app.money.middlemanBestNote}
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => void handleRunBuyerAi()}
              disabled={buyerAiLoading}
              className="min-h-[44px] px-4 py-2 border border-ink bg-milk text-ink rounded-[2px] font-mono-tabular text-xs font-medium hover:bg-butter-sun transition-colors cursor-pointer disabled:opacity-60 whitespace-nowrap self-start sm:self-center"
            >
              {buyerAiLoading ? t.app.ai.loading : t.app.ai.buyerAdviceBtn}
            </button>
          </div>

          {(buyerAi || buyerAiLoading) && (
            <AiInsightCard
              insight={buyerAi}
              loading={buyerAiLoading}
              onRetry={() => void handleRunBuyerAi()}
              onClose={() => setBuyerAi(null)}
            />
          )}
        </div>
      </section>

      {/* d) This Month vs Last 30 Days Comparison + e) Credit Score (0-900) */}
      <div className="no-print grid grid-cols-1 lg:grid-cols-12 gap-8">
        <section className="lg:col-span-6 border border-hairline bg-milk rounded-[2px] p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-hairline pb-3">
            <div>
              <h2 className="text-lg font-medium">
                {lang === 'ur' ? 'اس مہینے بمقابلہ پچھلے 30 دن' : 'This Month vs Last 30 Days'}
              </h2>
              <p className="text-xs text-muted">
                {lang === 'ur'
                  ? `یکم سے آج تک (${currentMonthPnL?.dayCount ?? 1} دن) بمقابلہ پچھلے 30 دن`
                  : `Month-to-date (${currentMonthPnL?.dayCount ?? 1}d) vs 30-day baseline`}
              </p>
            </div>
            <span className="font-mono-tabular text-xs text-muted bg-milk-2 px-2 py-0.5 rounded-[2px] border border-hairline">
              30d total: {formatLitres(pnl.totalLitres30)}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse font-mono-tabular text-sm">
              <thead>
                <tr className="border-b border-hairline text-xs text-muted">
                  <th className="py-2 pe-2 font-normal">Metric</th>
                  <th className="py-2 px-2 font-normal text-end">
                    This Month ({currentMonthPnL?.dayCount ?? 1}d)
                  </th>
                  <th className="py-2 ps-2 font-normal text-end">Last 30 Days</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-hairline">
                <tr className="hover:bg-milk-2/40">
                  <td className="py-2.5 pe-2 text-muted text-xs sm:text-sm">Milk Yield</td>
                  <td className="py-2.5 px-2 text-end font-medium">
                    {formatLitres(currentMonthPnL?.litres ?? 0)}
                  </td>
                  <td className="py-2.5 ps-2 text-end font-medium">
                    {formatLitres(pnl.totalLitres30)}
                  </td>
                </tr>
                <tr className="hover:bg-milk-2/40">
                  <td className="py-2.5 pe-2 text-muted text-xs sm:text-sm">{t.app.money.pnlRevenue}</td>
                  <td className="py-2.5 px-2 text-end text-grass font-medium">
                    {formatPKR(currentMonthPnL?.revenue ?? 0)}
                  </td>
                  <td className="py-2.5 ps-2 text-end text-grass font-medium">
                    {formatPKR(pnl.milkRevenue)}
                  </td>
                </tr>
                <tr className="hover:bg-milk-2/40">
                  <td className="py-2.5 pe-2 text-muted text-xs sm:text-sm">{t.app.money.pnlFeed}</td>
                  <td className="py-2.5 px-2 text-end">
                    −{formatPKR(currentMonthPnL?.feed ?? 0)}
                  </td>
                  <td className="py-2.5 ps-2 text-end">
                    −{formatPKR(pnl.feedCost)}
                  </td>
                </tr>
                <tr className="hover:bg-milk-2/40">
                  <td className="py-2.5 pe-2 text-muted text-xs sm:text-sm">{t.app.money.pnlExpenses}</td>
                  <td className="py-2.5 px-2 text-end">
                    −{formatPKR(currentMonthPnL?.expenses ?? 0)}
                  </td>
                  <td className="py-2.5 ps-2 text-end">
                    −{formatPKR(pnl.otherExpenses)}
                  </td>
                </tr>
                <tr className="hover:bg-milk-2/40">
                  <td className="py-2.5 pe-2 text-muted text-xs sm:text-sm">{t.app.money.pnlGridEnergy}</td>
                  <td className="py-2.5 px-2 text-end">
                    −{formatPKR(currentMonthPnL?.energy ?? 0)}
                  </td>
                  <td className="py-2.5 ps-2 text-end">
                    −{formatPKR(pnl.gridEnergyCost)}
                  </td>
                </tr>
                <tr className="border-t-2 border-hairline font-semibold">
                  <td className="py-3 pe-2">{t.app.money.pnlNetProfit}</td>
                  <td
                    className={`py-3 px-2 text-end ${
                      (currentMonthPnL?.netProfit ?? 0) < 0 ? 'text-alert-red' : 'text-grass'
                    }`}
                  >
                    {formatPKR(currentMonthPnL?.netProfit ?? 0)}
                  </td>
                  <td
                    className={`py-3 ps-2 text-end ${
                      pnl.netProfit < 0 ? 'text-alert-red' : 'text-grass'
                    }`}
                  >
                    {formatPKR(pnl.netProfit)}
                  </td>
                </tr>
                <tr className="text-xs text-muted">
                  <td className="py-2 pe-2">{t.app.money.pnlCostPerLitre}</td>
                  <td className="py-2 px-2 text-end">
                    {formatPKR(currentMonthPnL?.costPerLitre ?? 0)}/L
                  </td>
                  <td className="py-2 ps-2 text-end">
                    {formatPKR(pnl.costPerLitre)}/L
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        <section className="lg:col-span-6 border border-ink bg-milk-2 rounded-[2px] p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 className="text-lg font-medium">{t.app.money.creditTitle}</h2>
              <p className="text-xs text-muted mt-1">{t.app.money.creditSubtitle}</p>
            </div>
            <div className="font-mono-tabular text-3xl sm:text-4xl font-semibold text-ink">
              {creditScore.total}
              <span className="text-base text-muted font-normal"> / 900</span>
            </div>
          </div>

          <div className="divide-y divide-hairline font-mono-tabular text-sm border-t border-hairline">
            <div className="py-2.5 flex items-center justify-between text-muted">
              <span>{t.app.money.creditBase}</span>
              <span>+{creditScore.baseScore}</span>
            </div>
            {creditScore.factors.map((f) => (
              <div key={f.key} className="py-2.5 flex items-center justify-between gap-4">
                <span className="text-ink">
                  {t.app.money.creditFactors[f.key]}{' '}
                  <span className="text-xs text-muted">({f.detailValue})</span>
                </span>
                <span className="font-medium text-barn-blue whitespace-nowrap">
                  +{f.score} / {f.maxScore}
                </span>
              </div>
            ))}
          </div>

          <button
            type="button"
            onClick={() => window.print()}
            className="w-full min-h-[44px] px-4 py-2.5 bg-ink text-milk rounded-[2px] text-sm font-medium hover:bg-barn-blue transition-colors cursor-pointer"
          >
            {t.app.money.downloadStatementBtn}
          </button>
        </section>
      </div>

      {/* Printable Bank-Ready Farm Statement (visible cleanly on print) */}
      <section className="hidden print-statement space-y-6">
        <div className="border-b border-hairline pb-4 flex items-baseline justify-between">
          <div>
            <p className="font-mono-tabular text-xs text-muted">{t.app.money.statementTitle}</p>
            <h1 className="font-display text-2xl font-medium">
              {farm.name} ({farm.district})
            </h1>
          </div>
          <span className="font-mono-tabular text-xs">{todayKey}</span>
        </div>

        <div className="grid grid-cols-3 gap-4 font-mono-tabular text-sm">
          <div>
            <p className="text-xs text-muted">{t.app.herd.heading}</p>
            <p className="font-semibold">{animals.length} head</p>
          </div>
          <div>
            <p className="text-xs text-muted">30d milk</p>
            <p className="font-semibold">{formatLitres(pnl.totalLitres30)}</p>
          </div>
          <div>
            <p className="text-xs text-muted">{t.app.money.creditTitle}</p>
            <p className="font-semibold">{creditScore.total} / 900</p>
          </div>
        </div>

        <div className="border-t border-hairline pt-4 font-mono-tabular text-sm space-y-1.5">
          <div className="flex justify-between">
            <span>{t.app.money.pnlRevenue}</span>
            <span>{formatPKR(pnl.milkRevenue)}</span>
          </div>
          <div className="flex justify-between">
            <span>{t.app.money.pnlFeed}</span>
            <span>−{formatPKR(pnl.feedCost)}</span>
          </div>
          <div className="flex justify-between">
            <span>{t.app.money.pnlExpenses}</span>
            <span>−{formatPKR(pnl.otherExpenses)}</span>
          </div>
          <div className="flex justify-between">
            <span>{t.app.money.pnlGridEnergy}</span>
            <span>−{formatPKR(pnl.gridEnergyCost)}</span>
          </div>
          <div className="flex justify-between font-semibold border-t border-hairline pt-2">
            <span>{t.app.money.pnlNetProfit}</span>
            <span>{formatPKR(pnl.netProfit)}</span>
          </div>
        </div>
      </section>

      {/* AI Weekly Farm Economics & Production Report */}
      <WeeklyReportModal
        open={weeklyReportOpen}
        onClose={() => setWeeklyReportOpen(false)}
        farm={farm}
        animals={animals}
        records={records}
        alerts={alerts}
        loads={loads}
      />
    </div>
  );
}
