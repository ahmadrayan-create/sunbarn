import type { Animal, Farm, FarmRecord } from '../types/farm';

export function toLocalDateKey(input: Date | string): string {
  const date = typeof input === 'string' ? new Date(input) : input;
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getWindowDateKeys(days: number, referenceDate = new Date()): string[] {
  const keys: string[] = [];
  for (let offset = days - 1; offset >= 0; offset -= 1) {
    const d = new Date(
      referenceDate.getFullYear(),
      referenceDate.getMonth(),
      referenceDate.getDate() - offset,
    );
    keys.push(toLocalDateKey(d));
  }
  return keys;
}

export function isOnMilkHold(animal: Animal, referenceDate = new Date()): boolean {
  if (!animal.milk_hold_until) return false;
  const todayKey = toLocalDateKey(referenceDate);
  const holdKey = animal.milk_hold_until.slice(0, 10);
  return holdKey >= todayKey;
}

export function litresToday(records: FarmRecord[], referenceDate = new Date()): number {
  const todayKey = toLocalDateKey(referenceDate);
  return records.reduce((sum, rec) => {
    if (rec.type !== 'milk') return sum;
    if (toLocalDateKey(rec.created_at) !== todayKey) return sum;
    return sum + Number(rec.litres ?? 0);
  }, 0);
}

export function farmLitresAvg7(records: FarmRecord[], referenceDate = new Date()): number {
  const last7Keys = new Set(getWindowDateKeys(7, referenceDate));
  const total = records.reduce((sum, rec) => {
    if (rec.type !== 'milk') return sum;
    if (!last7Keys.has(toLocalDateKey(rec.created_at))) return sum;
    return sum + Number(rec.litres ?? 0);
  }, 0);
  return total / 7;
}

export function animalLitresToday(
  animalId: string,
  records: FarmRecord[],
  referenceDate = new Date(),
): number {
  const todayKey = toLocalDateKey(referenceDate);
  return records.reduce((sum, rec) => {
    if (rec.type !== 'milk' || rec.animal_id !== animalId) return sum;
    if (toLocalDateKey(rec.created_at) !== todayKey) return sum;
    return sum + Number(rec.litres ?? 0);
  }, 0);
}

export function animalLitresSeries7(
  animalId: string,
  records: FarmRecord[],
  referenceDate = new Date(),
): number[] {
  const keys = getWindowDateKeys(7, referenceDate);
  const buckets = new Map<string, number>();
  for (const key of keys) {
    buckets.set(key, 0);
  }
  for (const rec of records) {
    if (rec.type !== 'milk' || rec.animal_id !== animalId) continue;
    const key = toLocalDateKey(rec.created_at);
    if (buckets.has(key)) {
      buckets.set(key, (buckets.get(key) ?? 0) + Number(rec.litres ?? 0));
    }
  }
  return keys.map((key) => buckets.get(key) ?? 0);
}

export function dailyLitresAvg7(
  animalId: string,
  records: FarmRecord[],
  referenceDate = new Date(),
): number {
  const series = animalLitresSeries7(animalId, records, referenceDate);
  const total = series.reduce((sum, val) => sum + val, 0);
  return total / 7;
}

export function feedCostPerAnimalPerDay(
  animals: Animal[],
  records: FarmRecord[],
  referenceDate = new Date(),
): number {
  const milkingCount = animals.filter((a) => a.status === 'milking').length;
  if (milkingCount === 0) return 0;

  const last7Keys = new Set(getWindowDateKeys(7, referenceDate));
  const totalExpense7 = records.reduce((sum, rec) => {
    if (rec.type !== 'feed' && rec.type !== 'expense') return sum;
    if (!last7Keys.has(toLocalDateKey(rec.created_at))) return sum;
    return sum + Number(rec.amount_pkr ?? 0);
  }, 0);

  return totalExpense7 / milkingCount / 7;
}

export function profitPerDay(
  animal: Animal,
  farm: Farm,
  animals: Animal[],
  records: FarmRecord[],
  referenceDate = new Date(),
): number {
  const feedCost = feedCostPerAnimalPerDay(animals, records, referenceDate);
  if (isOnMilkHold(animal, referenceDate)) {
    return -feedCost;
  }
  const avgLitres = dailyLitresAvg7(animal.id, records, referenceDate);
  const revenue = avgLitres * Number(farm.milk_price_pkr ?? 0);
  return revenue - feedCost;
}

export function costPerLitre(
  animals: Animal[],
  records: FarmRecord[],
  referenceDate = new Date(),
): number {
  const last7Keys = new Set(getWindowDateKeys(7, referenceDate));
  let totalExpense7 = 0;
  let totalLitres7 = 0;

  for (const rec of records) {
    if (!last7Keys.has(toLocalDateKey(rec.created_at))) continue;
    if (rec.type === 'feed' || rec.type === 'expense') {
      totalExpense7 += Number(rec.amount_pkr ?? 0);
    } else if (rec.type === 'milk') {
      totalLitres7 += Number(rec.litres ?? 0);
    }
  }

  if (totalLitres7 <= 0) {
    const feedPerDay = feedCostPerAnimalPerDay(animals, records, referenceDate);
    return feedPerDay > 0 ? feedPerDay : 0;
  }

  return totalExpense7 / totalLitres7;
}

export function weeklyLeak(
  farm: Farm,
  animals: Animal[],
  records: FarmRecord[],
  referenceDate = new Date(),
): number {
  return animals.reduce((sum, animal) => {
    const dailyProfit = profitPerDay(animal, farm, animals, records, referenceDate);
    if (dailyProfit < 0) {
      return sum + Math.abs(dailyProfit) * 7;
    }
    return sum;
  }, 0);
}

export function sellableRevenueToday(
  farm: Farm,
  animals: Animal[],
  records: FarmRecord[],
  referenceDate = new Date(),
): number {
  const todayKey = toLocalDateKey(referenceDate);
  const heldAnimalIds = new Set(
    animals.filter((a) => isOnMilkHold(a, referenceDate)).map((a) => a.id),
  );

  const sellableLitres = records.reduce((sum, rec) => {
    if (rec.type !== 'milk') return sum;
    if (toLocalDateKey(rec.created_at) !== todayKey) return sum;
    if (rec.animal_id && heldAnimalIds.has(rec.animal_id)) return sum;
    return sum + Number(rec.litres ?? 0);
  }, 0);

  return sellableLitres * Number(farm.milk_price_pkr ?? 0);
}

export function formatPKR(amount: number): string {
  const rounded = Math.round(amount);
  const absFormatted = Math.abs(rounded).toLocaleString('en-PK');
  return rounded < 0 ? `−Rs ${absFormatted}` : `Rs ${absFormatted}`;
}

export function formatLitres(litres: number): string {
  return `${litres.toFixed(1).replace(/\.0$/, '')} L`;
}
