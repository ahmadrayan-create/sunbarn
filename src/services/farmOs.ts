import { getWindowDateKeys, toLocalDateKey } from './calc';
import type {
  Animal,
  AnimalStage,
  Farm,
  FarmAlert,
  FarmBuyer,
  FarmRecord,
} from '../types/farm';

export function addDaysToDateKey(dateKey: string, days: number): string {
  const [y, m, d] = dateKey.slice(0, 10).split('-').map(Number);
  const dt = new Date(y, (m || 1) - 1, (d || 1) + days, 12, 0, 0, 0);
  return toLocalDateKey(dt);
}

export function daysBetweenDateKeys(fromKey: string, toKey: string): number {
  const [fy, fm, fd] = fromKey.slice(0, 10).split('-').map(Number);
  const [ty, tm, td] = toKey.slice(0, 10).split('-').map(Number);
  const fromDt = new Date(fy, (fm || 1) - 1, fd || 1, 12, 0, 0, 0);
  const toDt = new Date(ty, (tm || 1) - 1, td || 1, 12, 0, 0, 0);
  return Math.round((toDt.getTime() - fromDt.getTime()) / 86400000);
}

export interface MilkDayPoint {
  dateKey: string;
  label: string;
  morning: number;
  evening: number;
  total: number;
}

export function animalMilkSeries(
  animalId: string,
  records: FarmRecord[],
  days: number = 14,
  referenceDate = new Date(),
): MilkDayPoint[] {
  const keys = getWindowDateKeys(days, referenceDate);
  const map = new Map<string, { morning: number; evening: number }>();
  for (const key of keys) {
    map.set(key, { morning: 0, evening: 0 });
  }

  for (const rec of records) {
    if (rec.type !== 'milk' || rec.animal_id !== animalId) continue;
    const key = toLocalDateKey(rec.created_at);
    const bucket = map.get(key);
    if (!bucket) continue;
    const litres = Number(rec.litres ?? 0);
    if (rec.session === 'evening') {
      bucket.evening += litres;
    } else {
      bucket.morning += litres;
    }
  }

  return keys.map((dateKey) => {
    const bucket = map.get(dateKey) ?? { morning: 0, evening: 0 };
    const [y, m, d] = dateKey.split('-').map(Number);
    const dt = new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
    const label = dt.toLocaleDateString('en-GB', { day: '2-digit', month: 'short' });
    return {
      dateKey,
      label,
      morning: Number(bucket.morning.toFixed(1)),
      evening: Number(bucket.evening.toFixed(1)),
      total: Number((bucket.morning + bucket.evening).toFixed(1)),
    };
  });
}

export function animalMilkSeries14(
  animalId: string,
  records: FarmRecord[],
  referenceDate = new Date(),
): MilkDayPoint[] {
  return animalMilkSeries(animalId, records, 14, referenceDate);
}

export interface AnimalBreedingSummary {
  stage: AnimalStage;
  lactation: number | null;
  lastCalving: string | null;
  lastHeat: string | null;
  inseminatedOn: string | null;
  heatExpected: string | null;
  pregnancyCheckDue: string | null;
  dueDate: string | null;
  dryOffDate: string | null;
  daysUntilHeat: number | null;
  daysUntilPregCheck: number | null;
  daysUntilDue: number | null;
  daysUntilDryOff: number | null;
}

export function computeAnimalBreedingSummary(
  animal: Animal,
  records: FarmRecord[],
  referenceDate = new Date(),
): AnimalBreedingSummary {
  const todayKey = toLocalDateKey(referenceDate);
  const gestationDays = animal.kind === 'buffalo' ? 310 : 283;
  const meta = animal.meta ?? {};

  // Inspect breeding records chronologically (oldest to newest) to combine with meta
  const breedingRecs = records
    .filter((r) => r.type === 'breeding' && r.animal_id === animal.id)
    .sort((a, b) => a.created_at.localeCompare(b.created_at));

  let stage: AnimalStage = meta.stage ?? (animal.status === 'dry' ? 'dry' : 'milking');
  let lastHeat: string | null = meta.last_heat ? meta.last_heat.slice(0, 10) : null;
  let inseminatedOn: string | null = meta.inseminated_on
    ? meta.inseminated_on.slice(0, 10)
    : null;
  let dueDate: string | null = meta.due_date ? meta.due_date.slice(0, 10) : null;
  let lastCalving: string | null = meta.last_calving ? meta.last_calving.slice(0, 10) : null;

  for (const rec of breedingRecs) {
    const ev = rec.extra?.event;
    const recKey = toLocalDateKey(rec.created_at);
    if (ev === 'heat') {
      if (!lastHeat || recKey > lastHeat) lastHeat = recKey;
    } else if (ev === 'insemination') {
      if (!inseminatedOn || recKey >= inseminatedOn) {
        inseminatedOn = recKey;
        if (stage === 'milking' || stage === 'dry') stage = 'inseminated';
      }
    } else if (ev === 'pregnancy_confirmed') {
      stage = 'pregnant';
      if (rec.extra?.due_date) {
        dueDate = String(rec.extra.due_date).slice(0, 10);
      } else if (inseminatedOn && !dueDate) {
        dueDate = addDaysToDateKey(inseminatedOn, gestationDays);
      }
    } else if (ev === 'calving') {
      if (!lastCalving || recKey >= lastCalving) {
        lastCalving = recKey;
        stage = 'milking';
        dueDate = null;
        inseminatedOn = null;
      }
    }
  }

  if (animal.status === 'dry' && stage === 'milking') {
    stage = 'dry';
  }

  // Compute expected dates from standard dairy intervals
  const heatExpected =
    stage === 'milking' && lastHeat ? addDaysToDateKey(lastHeat, 21) : null;

  const pregnancyCheckDue =
    stage === 'inseminated' && inseminatedOn
      ? addDaysToDateKey(inseminatedOn, 60)
      : null;

  if (!dueDate && (stage === 'pregnant' || stage === 'inseminated') && inseminatedOn) {
    dueDate = addDaysToDateKey(inseminatedOn, gestationDays);
  }

  const dryOffDate =
    dueDate && (stage === 'pregnant' || stage === 'inseminated')
      ? addDaysToDateKey(dueDate, -60)
      : null;

  return {
    stage,
    lactation: typeof meta.lactation === 'number' ? meta.lactation : null,
    lastCalving,
    lastHeat,
    inseminatedOn,
    heatExpected,
    pregnancyCheckDue,
    dueDate,
    dryOffDate,
    daysUntilHeat: heatExpected ? daysBetweenDateKeys(todayKey, heatExpected) : null,
    daysUntilPregCheck: pregnancyCheckDue
      ? daysBetweenDateKeys(todayKey, pregnancyCheckDue)
      : null,
    daysUntilDue: dueDate ? daysBetweenDateKeys(todayKey, dueDate) : null,
    daysUntilDryOff: dryOffDate ? daysBetweenDateKeys(todayKey, dryOffDate) : null,
  };
}

export type BreedingCalendarKind = 'heat' | 'pregnancy_check' | 'dry_off' | 'calving';

export interface BreedingCalendarEvent {
  id: string;
  animal: Animal;
  kind: BreedingCalendarKind;
  dateKey: string;
  daysFromNow: number;
}

export function upcomingBreedingCalendar(
  animals: Animal[],
  records: FarmRecord[],
  horizonDays = 30,
  referenceDate = new Date(),
): BreedingCalendarEvent[] {
  const events: BreedingCalendarEvent[] = [];

  for (const animal of animals) {
    const summary = computeAnimalBreedingSummary(animal, records, referenceDate);

    if (
      summary.heatExpected &&
      summary.daysUntilHeat !== null &&
      summary.daysUntilHeat >= -7 &&
      summary.daysUntilHeat <= horizonDays
    ) {
      events.push({
        id: `${animal.id}-heat-${summary.heatExpected}`,
        animal,
        kind: 'heat',
        dateKey: summary.heatExpected,
        daysFromNow: summary.daysUntilHeat,
      });
    }

    if (
      summary.pregnancyCheckDue &&
      summary.daysUntilPregCheck !== null &&
      summary.daysUntilPregCheck >= -7 &&
      summary.daysUntilPregCheck <= horizonDays
    ) {
      events.push({
        id: `${animal.id}-preg-${summary.pregnancyCheckDue}`,
        animal,
        kind: 'pregnancy_check',
        dateKey: summary.pregnancyCheckDue,
        daysFromNow: summary.daysUntilPregCheck,
      });
    }

    if (
      summary.dryOffDate &&
      summary.daysUntilDryOff !== null &&
      summary.daysUntilDryOff >= -7 &&
      summary.daysUntilDryOff <= horizonDays
    ) {
      events.push({
        id: `${animal.id}-dry-${summary.dryOffDate}`,
        animal,
        kind: 'dry_off',
        dateKey: summary.dryOffDate,
        daysFromNow: summary.daysUntilDryOff,
      });
    }

    if (
      summary.stage === 'pregnant' &&
      summary.dueDate &&
      summary.daysUntilDue !== null &&
      summary.daysUntilDue >= -7 &&
      summary.daysUntilDue <= horizonDays
    ) {
      events.push({
        id: `${animal.id}-due-${summary.dueDate}`,
        animal,
        kind: 'calving',
        dateKey: summary.dueDate,
        daysFromNow: summary.daysUntilDue,
      });
    }
  }

  return events.sort((a, b) => a.daysFromNow - b.daysFromNow);
}

export type VaccineStatus = 'overdue' | 'due_soon' | 'ok' | 'unrecorded';

export interface VaccinationScheduleRow {
  vaccine: string;
  intervalDays: number;
  lastDateKey: string | null;
  nextDueKey: string | null;
  daysRemaining: number | null;
  status: VaccineStatus;
}

const STANDARD_VACCINES: { vaccine: string; intervalDays: number }[] = [
  { vaccine: 'FMD', intervalDays: 180 },
  { vaccine: 'HS', intervalDays: 180 },
  { vaccine: 'LSD', intervalDays: 365 },
];

export function computeVaccinationStatus(
  records: FarmRecord[],
  referenceDate = new Date(),
): VaccinationScheduleRow[] {
  const todayKey = toLocalDateKey(referenceDate);
  const latestByVaccine = new Map<string, { dateKey: string; intervalDays: number }>();

  const defaultIntervalMap = new Map(STANDARD_VACCINES.map((v) => [v.vaccine, v.intervalDays]));

  for (const rec of records) {
    if (rec.type !== 'vaccination') continue;
    const rawName = (rec.extra?.vaccine ?? rec.medicine ?? rec.item ?? '').trim();
    if (!rawName) continue;
    const matchedStandard = STANDARD_VACCINES.find(
      (v) =>
        rawName.toUpperCase() === v.vaccine ||
        rawName.toUpperCase().startsWith(`${v.vaccine} `),
    );
    const vaccine = matchedStandard ? matchedStandard.vaccine : rawName;
    const intervalDays =
      Number(rec.extra?.interval_days) ||
      defaultIntervalMap.get(vaccine) ||
      180;
    const dateKey = toLocalDateKey(rec.created_at);
    const existing = latestByVaccine.get(vaccine);
    if (!existing || dateKey > existing.dateKey) {
      latestByVaccine.set(vaccine, { dateKey, intervalDays });
    }
  }

  const allVaccines = Array.from(
    new Set([...STANDARD_VACCINES.map((v) => v.vaccine), ...latestByVaccine.keys()]),
  );

  return allVaccines.map((vaccine) => {
    const info = latestByVaccine.get(vaccine);
    const intervalDays = info?.intervalDays ?? defaultIntervalMap.get(vaccine) ?? 180;
    if (!info) {
      return {
        vaccine,
        intervalDays,
        lastDateKey: null,
        nextDueKey: null,
        daysRemaining: null,
        status: 'unrecorded',
      };
    }

    const nextDueKey = addDaysToDateKey(info.dateKey, intervalDays);
    const daysRemaining = daysBetweenDateKeys(todayKey, nextDueKey);
    const status: VaccineStatus =
      daysRemaining < 0 ? 'overdue' : daysRemaining <= 14 ? 'due_soon' : 'ok';

    return {
      vaccine,
      intervalDays,
      lastDateKey: info.dateKey,
      nextDueKey,
      daysRemaining,
      status,
    };
  });
}

export function synthesizeOverdueVaccineAlerts(
  farmId: string,
  vaccinations: VaccinationScheduleRow[],
): FarmAlert[] {
  return vaccinations
    .filter((v) => v.status === 'overdue' && v.daysRemaining !== null)
    .map((v) => ({
      id: `vaccine-overdue-${v.vaccine}`,
      farm_id: farmId,
      animal_id: null,
      kind: 'health' as const,
      reason: `${v.vaccine} herd vaccination is overdue by ${Math.abs(v.daysRemaining ?? 0)} days`,
      source_phrase: `${v.vaccine} due ${v.nextDueKey ?? ''}`.trim(),
      resolved: false,
      created_at: new Date().toISOString(),
    }));
}

export interface BuyerLedgerRow {
  buyer: FarmBuyer;
  litresThisWeek: number;
  totalBilled: number;
  totalPaid: number;
  owed: number;
}

export interface BuyersLedgerSummary {
  rows: BuyerLedgerRow[];
  totalBilled: number;
  totalPaid: number;
  totalOwed: number;
  mainBuyer: FarmBuyer;
  bestBuyer: FarmBuyer;
  rateGapPerLitre: number;
  litresSold30Projected: number;
  monthlyMiddlemanGapPkr: number;
}

export function getFarmBuyers(farm: Farm): FarmBuyer[] {
  const configured = farm.schedule?.buyers;
  if (Array.isArray(configured) && configured.length > 0) {
    return configured.map((b) => ({
      name: String(b.name || 'Buyer').trim(),
      rate: Number(b.rate || farm.milk_price_pkr || 200),
      terms: b.terms ? String(b.terms) : undefined,
    }));
  }
  return [
    {
      name: 'Gawala',
      rate: Number(farm.milk_price_pkr || 205),
      terms: 'weekly on credit',
    },
  ];
}

export function computeBuyersLedger(
  farm: Farm,
  records: FarmRecord[],
  referenceDate = new Date(),
): BuyersLedgerSummary {
  const buyers = getFarmBuyers(farm);
  const last7Keys = new Set(getWindowDateKeys(7, referenceDate));

  const rowMap = new Map<string, BuyerLedgerRow>();
  for (const b of buyers) {
    rowMap.set(b.name.toLowerCase(), {
      buyer: b,
      litresThisWeek: 0,
      totalBilled: 0,
      totalPaid: 0,
      owed: 0,
    });
  }

  const findRow = (rawName: string | null | undefined): BuyerLedgerRow => {
    const clean = (rawName || '').trim();
    const key = clean.toLowerCase();
    const exact = key ? rowMap.get(key) : undefined;
    if (exact) return exact;
    if (key) {
      for (const [k, row] of rowMap.entries()) {
        if (k.includes(key) || key.includes(k)) return row;
      }
    }
    return rowMap.values().next().value as BuyerLedgerRow;
  };

  for (const rec of records) {
    if (rec.type === 'sale') {
      const buyerName = String(rec.extra?.buyer ?? rec.item ?? buyers[0].name);
      const row = findRow(buyerName);
      const litres = Number(rec.litres ?? rec.quantity ?? 0);
      const rate = Number(rec.extra?.rate ?? row.buyer.rate);
      const amount = Number(rec.amount_pkr ?? Math.round(litres * rate));
      row.totalBilled += amount;
      if (last7Keys.has(toLocalDateKey(rec.created_at))) {
        row.litresThisWeek += litres;
      }
    } else if (rec.type === 'payment') {
      const buyerName = String(rec.extra?.buyer ?? rec.item ?? buyers[0].name);
      const row = findRow(buyerName);
      row.totalPaid += Number(rec.amount_pkr ?? 0);
    }
  }

  const rows = Array.from(rowMap.values()).map((r) => ({
    ...r,
    owed: Math.max(0, r.totalBilled - r.totalPaid),
  }));

  const totalBilled = rows.reduce((s, r) => s + r.totalBilled, 0);
  const totalPaid = rows.reduce((s, r) => s + r.totalPaid, 0);
  const totalOwed = rows.reduce((s, r) => s + r.owed, 0);

  const mainRow =
    [...rows].sort((a, b) => b.litresThisWeek - a.litresThisWeek)[0] ?? rows[0];
  const bestBuyer =
    [...buyers].sort((a, b) => b.rate - a.rate)[0] ?? buyers[0];

  const totalSold7d = rows.reduce((s, r) => s + r.litresThisWeek, 0);
  const milk7d = records
    .filter((r) => r.type === 'milk' && last7Keys.has(toLocalDateKey(r.created_at)))
    .reduce((s, r) => s + Number(r.litres ?? 0), 0);
  const basisLitres7d = totalSold7d > 0 ? totalSold7d : milk7d;
  const litresSold30Projected = (basisLitres7d / 7) * 30;

  const rateGapPerLitre = Math.max(0, bestBuyer.rate - mainRow.buyer.rate);
  const monthlyMiddlemanGapPkr = rateGapPerLitre * litresSold30Projected;

  return {
    rows,
    totalBilled,
    totalPaid,
    totalOwed,
    mainBuyer: mainRow.buyer,
    bestBuyer,
    rateGapPerLitre,
    litresSold30Projected,
    monthlyMiddlemanGapPkr,
  };
}

export interface MonthlyPnLSummary {
  milkRevenue: number;
  feedCost: number;
  otherExpenses: number;
  gridEnergyCost: number;
  netProfit: number;
  totalLitres30: number;
  costPerLitre: number;
  profitPerAnimalPerDay: number;
  activeDays: number;
}

export function computeMonthlyPnL(
  farm: Farm,
  animals: Animal[],
  records: FarmRecord[],
  monthlyGridEnergyRs: number,
  referenceDate = new Date(),
): MonthlyPnLSummary {
  const keys30 = new Set(getWindowDateKeys(30, referenceDate));
  let salesRevenue = 0;
  let feedCost = 0;
  let otherExpenses = 0;
  let totalLitres30 = 0;
  const milkDaySet = new Set<string>();

  for (const rec of records) {
    const key = toLocalDateKey(rec.created_at);
    if (!keys30.has(key)) continue;
    if (rec.type === 'milk') {
      totalLitres30 += Number(rec.litres ?? 0);
      milkDaySet.add(key);
    } else if (rec.type === 'sale') {
      salesRevenue += Number(rec.amount_pkr ?? 0);
    } else if (rec.type === 'feed') {
      feedCost += Number(rec.amount_pkr ?? 0);
    } else if (rec.type === 'expense') {
      otherExpenses += Number(rec.amount_pkr ?? 0);
    }
  }

  const milkRevenue =
    salesRevenue > 0 ? salesRevenue : totalLitres30 * Number(farm.milk_price_pkr || 0);
  const activeDays = Math.max(1, milkDaySet.size);
  const scaledGridEnergyCost = Math.round((monthlyGridEnergyRs / 30) * Math.max(7, activeDays));
  const netProfit = milkRevenue - feedCost - otherExpenses - scaledGridEnergyCost;

  const totalOperatingCost = feedCost + otherExpenses + scaledGridEnergyCost;
  const costPerLitre = totalLitres30 > 0 ? totalOperatingCost / totalLitres30 : 0;

  const milkingCount = Math.max(
    1,
    animals.filter((a) => a.status === 'milking').length || animals.length,
  );
  const profitPerAnimalPerDay = netProfit / milkingCount / Math.max(7, activeDays);

  return {
    milkRevenue,
    feedCost,
    otherExpenses,
    gridEnergyCost: scaledGridEnergyCost,
    netProfit,
    totalLitres30,
    costPerLitre,
    profitPerAnimalPerDay,
    activeDays,
  };
}

export interface CreditScoreFactor {
  key: 'consistency' | 'profitMargin' | 'vaccination' | 'paymentRegularity';
  score: number;
  maxScore: number;
  detailValue: string;
}

export interface FarmCreditScore {
  total: number;
  baseScore: number;
  factors: CreditScoreFactor[];
}

export function computeCreditScore(
  records: FarmRecord[],
  vaccinations: VaccinationScheduleRow[],
  buyersLedger: BuyersLedgerSummary,
  pnl: MonthlyPnLSummary,
  referenceDate = new Date(),
): FarmCreditScore {
  const keys14 = new Set(getWindowDateKeys(14, referenceDate));
  const loggedMilkDays14 = new Set<string>();
  for (const rec of records) {
    if (rec.type !== 'milk') continue;
    const key = toLocalDateKey(rec.created_at);
    if (keys14.has(key)) loggedMilkDays14.add(key);
  }

  const consistencyScore = Math.round(
    Math.min(1, loggedMilkDays14.size / 14) * 150,
  );

  const marginRatio =
    pnl.milkRevenue > 0 ? Math.max(0, pnl.netProfit / pnl.milkRevenue) : 0;
  const profitMarginScore = Math.round(Math.min(1, marginRatio / 0.45) * 150);

  const trackedVaccines = vaccinations.filter((v) => v.status !== 'unrecorded');
  const compliantCount = trackedVaccines.filter((v) => v.status !== 'overdue').length;
  const vaccinationScore =
    trackedVaccines.length > 0
      ? Math.round((compliantCount / trackedVaccines.length) * 150)
      : 60;

  const paymentRatio =
    buyersLedger.totalBilled > 0
      ? Math.max(0, Math.min(1, 1 - buyersLedger.totalOwed / buyersLedger.totalBilled))
      : 0.7;
  const paymentScore = Math.round(paymentRatio * 150);

  const baseScore = 300;
  const total = Math.max(
    300,
    Math.min(
      900,
      baseScore + consistencyScore + profitMarginScore + vaccinationScore + paymentScore,
    ),
  );

  return {
    total,
    baseScore,
    factors: [
      {
        key: 'consistency',
        score: consistencyScore,
        maxScore: 150,
        detailValue: `${loggedMilkDays14.size}/14d`,
      },
      {
        key: 'profitMargin',
        score: profitMarginScore,
        maxScore: 150,
        detailValue: `${Math.round(marginRatio * 100)}%`,
      },
      {
        key: 'vaccination',
        score: vaccinationScore,
        maxScore: 150,
        detailValue: `${compliantCount}/${trackedVaccines.length || 3}`,
      },
      {
        key: 'paymentRegularity',
        score: paymentScore,
        maxScore: 150,
        detailValue: `${Math.round(paymentRatio * 100)}%`,
      },
    ],
  };
}
