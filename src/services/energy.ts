import { toLocalDateKey } from './calc';
import type {
  FarmLoad,
  FarmRecord,
  LoadKind,
  LoadSheddingWindow,
  SavedSolarSchedule,
} from '../types/farm';

export interface OutageSpan {
  startHour: number;
  endHour: number;
  startLabel: string;
  endLabel: string;
}

export interface ScheduledBlock {
  id: string;
  loadId: string | null;
  name: string;
  kind: LoadKind | 'precool';
  kw: number;
  hours: number;
  startHour: number;
  endHour: number;
  flexible: boolean;
  isPrecool: boolean;
  atRisk: boolean;
  milkAtRisk: boolean;
  protectedMilk: boolean;
}

export interface DayPlan {
  blocks: ScheduledBlock[];
  gridKwh: number;
  solarUsedKwh: number;
}

export interface OptimizationMetrics {
  gridUnitsBefore: number;
  gridUnitsAfter: number;
  rsPerDayBefore: number;
  rsPerDayAfter: number;
  rsSavedDay: number;
  rsSavedMonth: number;
  litresProtected: number;
  costPerLitreBefore: number;
  costPerLitreAfter: number;
}

// Converts an "HH:MM" clock string into decimal hours (0..24).
export function parseTimeToHours(time: string): number {
  const [hStr, mStr] = (time || '06:00').split(':');
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return 6;
  return Math.max(0, Math.min(24, h + m / 60));
}

// Formats decimal hours back into a zero-padded "HH:MM" clock label.
export function formatHoursToTime(hours: number): string {
  const clamped = ((hours % 24) + 24) % 24;
  const totalMinutes = Math.round(clamped * 60);
  const hh = Math.floor(totalMinutes / 60) % 24;
  const mm = totalMinutes % 60;
  return `${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// Computes instantaneous solar PV output in kW at a given hour (06:00 to 18:00, peaking at 12:00).
export function solarKwAt(hour: number, solarKw: number): number {
  if (solarKw <= 0 || hour < 6 || hour > 18) return 0;
  return solarKw * Math.max(0, Math.sin((Math.PI * (hour - 6)) / 12));
}

// Parses farm load-shedding windows into numeric hour spans sorted by start time.
export function parseOutages(windows: LoadSheddingWindow[] | null | undefined): OutageSpan[] {
  if (!Array.isArray(windows)) return [];
  return windows
    .map((w) => {
      const startHour = parseTimeToHours(w.start);
      const endHour = parseTimeToHours(w.end);
      return {
        startHour,
        endHour,
        startLabel: formatHoursToTime(startHour),
        endLabel: formatHoursToTime(endHour),
      };
    })
    .filter((o) => o.endHour > o.startHour)
    .sort((a, b) => a.startHour - b.startHour);
}

// Checks whether a [start, end) block overlaps any grid outage window.
export function findOverlappingOutages(
  startHour: number,
  endHour: number,
  outages: OutageSpan[],
): OutageSpan[] {
  return outages.filter((o) => startHour < o.endHour && endHour > o.startHour);
}

// Evaluates total grid kWh and solar self-consumption across 15-minute slices for a set of blocks.
export function evaluatePlan(
  blocks: ScheduledBlock[],
  solarKw: number,
  outages: OutageSpan[],
): DayPlan {
  const step = 0.25;
  let gridKwh = 0;
  let solarUsedKwh = 0;

  for (let h = 0; h < 24; h += step) {
    const sample = h + step / 2;
    const inOutage = outages.some((o) => sample >= o.startHour && sample < o.endHour);
    const loadAtSlot = blocks.reduce((sum, blk) => {
      return sample >= blk.startHour && sample < blk.endHour ? sum + blk.kw : sum;
    }, 0);

    if (loadAtSlot <= 0) continue;
    const solarHere = solarKwAt(sample, solarKw);
    solarUsedKwh += Math.min(loadAtSlot, solarHere) * step;

    if (!inOutage) {
      gridKwh += Math.max(0, loadAtSlot - solarHere) * step;
    }
  }

  return {
    blocks,
    gridKwh,
    solarUsedKwh,
  };
}

// Builds the unoptimized baseline schedule from each machine's default_start and flags outage risks.
export function buildBaselinePlan(
  loads: FarmLoad[],
  solarKw: number,
  outageWindows: LoadSheddingWindow[] | null | undefined,
): DayPlan {
  const outages = parseOutages(outageWindows);
  const blocks: ScheduledBlock[] = loads.map((load) => {
    const startHour = parseTimeToHours(load.default_start);
    const endHour = Math.min(24, startHour + Number(load.hours || 0));
    const hitsOutage = findOverlappingOutages(startHour, endHour, outages).length > 0;
    return {
      id: load.id,
      loadId: load.id,
      name: load.name,
      kind: load.kind,
      kw: Number(load.kw || 0),
      hours: Number(load.hours || 0),
      startHour,
      endHour,
      flexible: Boolean(load.flexible),
      isPrecool: false,
      atRisk: hitsOutage,
      milkAtRisk: hitsOutage && load.kind === 'chiller',
      protectedMilk: false,
    };
  });

  return evaluatePlan(blocks, solarKw, outages);
}

// Places flexible loads in 15-minute steps to maximise solar coverage, avoid outages, and add chiller pre-cools.
export function optimize(
  loads: FarmLoad[],
  solarKw: number,
  outageWindows: LoadSheddingWindow[] | null | undefined,
): DayPlan {
  const outages = parseOutages(outageWindows);
  const fixedLoads = loads.filter((l) => !l.flexible);
  const flexibleLoads = [...loads.filter((l) => l.flexible)].sort(
    (a, b) => Number(b.kw) - Number(a.kw) || Number(b.hours) - Number(a.hours),
  );

  const placedBlocks: ScheduledBlock[] = fixedLoads.map((load) => {
    const startHour = parseTimeToHours(load.default_start);
    const endHour = Math.min(24, startHour + Number(load.hours || 0));
    return {
      id: load.id,
      loadId: load.id,
      name: load.name,
      kind: load.kind,
      kw: Number(load.kw || 0),
      hours: Number(load.hours || 0),
      startHour,
      endHour,
      flexible: false,
      isPrecool: false,
      atRisk: false,
      milkAtRisk: false,
      protectedMilk: false,
    };
  });

  // Search 15-minute candidate start times within 05:00..23:00 for each flexible load
  for (const load of flexibleLoads) {
    const duration = Math.max(0.25, Number(load.hours || 1));
    const kw = Number(load.kw || 0);
    const maxStart = Math.max(5, 23 - duration);

    let bestStart = parseTimeToHours(load.default_start);
    let bestScore = Number.POSITIVE_INFINITY;

    for (let s = 5; s <= maxStart + 0.001; s += 0.25) {
      const end = s + duration;
      const overlapCount = findOverlappingOutages(s, end, outages).length;

      let marginalGridKwh = 0;
      for (let t = s; t < end - 0.001; t += 0.25) {
        const sample = t + 0.125;
        const inOutage = outages.some((o) => sample >= o.startHour && sample < o.endHour);
        if (inOutage) continue;

        const existingKw = placedBlocks.reduce((sum, blk) => {
          return sample >= blk.startHour && sample < blk.endHour ? sum + blk.kw : sum;
        }, 0);
        const solarHere = solarKwAt(sample, solarKw);
        const beforeGrid = Math.max(0, existingKw - solarHere);
        const afterGrid = Math.max(0, existingKw + kw - solarHere);
        marginalGridKwh += (afterGrid - beforeGrid) * 0.25;
      }

      // Strongly penalize any outage overlap; break equal-cost ties toward midday (12:00)
      const middayDistance = Math.abs(s + duration / 2 - 12);
      const score = overlapCount * 10000 + marginalGridKwh + middayDistance * 0.0005;

      if (score < bestScore) {
        bestScore = score;
        bestStart = Number(s.toFixed(2));
      }
    }

    placedBlocks.push({
      id: load.id,
      loadId: load.id,
      name: load.name,
      kind: load.kind,
      kw,
      hours: duration,
      startHour: bestStart,
      endHour: Math.min(24, bestStart + duration),
      flexible: true,
      isPrecool: false,
      atRisk: false,
      milkAtRisk: false,
      protectedMilk: false,
    });
  }

  // Re-order blocks to match original loads ordering, then append chiller pre-cool blocks
  const byId = new Map(placedBlocks.map((b) => [b.id, b]));
  const orderedBlocks: ScheduledBlock[] = loads
    .map((l) => byId.get(l.id))
    .filter((b): b is ScheduledBlock => Boolean(b));

  const precoolOutagesSeen = new Set<number>();
  for (const blk of orderedBlocks) {
    const overlapping = findOverlappingOutages(blk.startHour, blk.endHour, outages);
    if (overlapping.length > 0 && blk.kind === 'chiller') {
      blk.protectedMilk = true;
      blk.milkAtRisk = false;
      blk.atRisk = false;
      for (const out of overlapping) {
        if (precoolOutagesSeen.has(out.startHour)) continue;
        precoolOutagesSeen.add(out.startHour);
        const preEnd = out.startHour;
        const preStart = Math.max(0, preEnd - 1);
        if (preEnd > preStart) {
          orderedBlocks.push({
            id: `precool-${formatHoursToTime(out.startHour)}`,
            loadId: null,
            name: 'Chiller pre-cool',
            kind: 'precool',
            kw: 3,
            hours: preEnd - preStart,
            startHour: preStart,
            endHour: preEnd,
            flexible: false,
            isPrecool: true,
            atRisk: false,
            milkAtRisk: false,
            protectedMilk: false,
          });
        }
      }
    } else if (overlapping.length > 0) {
      blk.atRisk = true;
    }
  }

  return evaluatePlan(orderedBlocks, solarKw, outages);
}

// Rebuilds a DayPlan from a persisted farms.schedule payload using live loads, solar kW, and outages.
export function hydrateSavedSchedule(
  saved: SavedSolarSchedule,
  loads: FarmLoad[],
  solarKw: number,
  outageWindows: LoadSheddingWindow[] | null | undefined,
): DayPlan {
  const outages = parseOutages(outageWindows);
  const placementMap = new Map((saved.placements ?? []).map((p) => [p.load_id, p.start]));
  const fallbackOptimized = optimize(loads, solarKw, outageWindows);
  const fallbackMap = new Map(
    fallbackOptimized.blocks.filter((b) => b.loadId).map((b) => [b.loadId!, b.startHour]),
  );

  const blocks: ScheduledBlock[] = loads.map((load) => {
    const savedStart = placementMap.get(load.id);
    const startHour =
      savedStart !== undefined
        ? parseTimeToHours(savedStart)
        : (fallbackMap.get(load.id) ?? parseTimeToHours(load.default_start));
    const duration = Number(load.hours || 0);
    return {
      id: load.id,
      loadId: load.id,
      name: load.name,
      kind: load.kind,
      kw: Number(load.kw || 0),
      hours: duration,
      startHour,
      endHour: Math.min(24, startHour + duration),
      flexible: Boolean(load.flexible),
      isPrecool: false,
      atRisk: false,
      milkAtRisk: false,
      protectedMilk: false,
    };
  });

  const precoolSeen = new Set<number>();
  for (const blk of blocks) {
    const overlapping = findOverlappingOutages(blk.startHour, blk.endHour, outages);
    if (overlapping.length > 0 && blk.kind === 'chiller') {
      blk.protectedMilk = true;
      for (const out of overlapping) {
        if (precoolSeen.has(out.startHour)) continue;
        precoolSeen.add(out.startHour);
        const preEnd = out.startHour;
        const preStart = Math.max(0, preEnd - 1);
        if (preEnd > preStart) {
          blocks.push({
            id: `precool-${formatHoursToTime(out.startHour)}`,
            loadId: null,
            name: 'Chiller pre-cool',
            kind: 'precool',
            kw: 3,
            hours: preEnd - preStart,
            startHour: preStart,
            endHour: preEnd,
            flexible: false,
            isPrecool: true,
            atRisk: false,
            milkAtRisk: false,
            protectedMilk: false,
          });
        }
      }
    } else if (overlapping.length > 0) {
      blk.atRisk = true;
    }
  }

  return evaluatePlan(blocks, solarKw, outages);
}

// Serializes an optimized DayPlan into the farms.schedule JSONB payload while preserving any cached brief.
export function serializeSchedule(
  plan: DayPlan,
  existingSchedule?: SavedSolarSchedule | null,
): SavedSolarSchedule {
  return {
    version: 1,
    saved_at: new Date().toISOString(),
    placements: plan.blocks
      .filter((b) => !b.isPrecool && b.loadId)
      .map((b) => ({
        load_id: b.loadId!,
        start: formatHoursToTime(b.startHour),
      })),
    ...(existingSchedule?.brief ? { brief: existingSchedule.brief } : {}),
  };
}

// Computes today's evening milk litres from recent records.
export function eveningLitresToday(records: FarmRecord[], referenceDate = new Date()): number {
  const todayKey = toLocalDateKey(referenceDate);
  return records.reduce((sum, rec) => {
    if (rec.type !== 'milk' || rec.session !== 'evening') return sum;
    if (toLocalDateKey(rec.created_at) !== todayKey) return sum;
    return sum + Number(rec.litres ?? 0);
  }, 0);
}

// Calculates before-vs-after grid units, daily/monthly rupee savings, protected litres, and energy cost per litre.
export function metrics(
  before: DayPlan,
  after: DayPlan,
  tariffPkr: number,
  eveningLitres: number,
  totalLitresToday: number,
): OptimizationMetrics {
  const tariff = Math.max(0, Number(tariffPkr || 0));
  const gridUnitsBefore = before.gridKwh;
  const gridUnitsAfter = after.gridKwh;
  const rsPerDayBefore = gridUnitsBefore * tariff;
  const rsPerDayAfter = gridUnitsAfter * tariff;
  const rsSavedDay = rsPerDayBefore - rsPerDayAfter;
  const rsSavedMonth = rsSavedDay * 30;

  const eveningChillerProtected = after.blocks.some(
    (b) => b.kind === 'chiller' && b.protectedMilk && b.startHour >= 15,
  );
  const anyChillerProtected = after.blocks.some(
    (b) => b.kind === 'chiller' && b.protectedMilk,
  );
  const litresProtected =
    eveningChillerProtected || anyChillerProtected ? eveningLitres : 0;

  const costPerLitreBefore = totalLitresToday > 0 ? rsPerDayBefore / totalLitresToday : 0;
  const costPerLitreAfter = totalLitresToday > 0 ? rsPerDayAfter / totalLitresToday : 0;

  return {
    gridUnitsBefore,
    gridUnitsAfter,
    rsPerDayBefore,
    rsPerDayAfter,
    rsSavedDay,
    rsSavedMonth,
    litresProtected,
    costPerLitreBefore,
    costPerLitreAfter,
  };
}
