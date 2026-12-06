import { isBackendConnected, supabase } from '../lib/supabase';
import type { Animal, FarmLanguage, MilkSession, RecordType } from '../types/farm';

export interface ParsedRecord {
  type: RecordType;
  animal_id: string | null;
  animal_name: string | null;
  litres: number | null;
  session: MilkSession | null;
  symptom: string | null;
  medicine: string | null;
  withdrawal_days: number | null;
  item: string | null;
  quantity: number | null;
  unit: string | null;
  amount_pkr: number | null;
  assumption: string | null;
  matched_phrase: string | null;
}

export interface ParseMessageResult {
  language: string;
  records: ParsedRecord[];
  unmatched_phrases: string[];
}

export interface FarmBriefStats {
  litresToday: number;
  litresAvg7: number;
  sellableRevenueToday: number;
  openAlerts: number;
  animalsOnHold: string[];
  losingAnimals: { name: string; rsPerDay: number }[];
  solarSavingMonth: number;
}

export interface FarmBriefResult {
  sentences: [string, string];
  actions: [string, string, string];
  isFallback: boolean;
}

function normalizeRecord(raw: Record<string, unknown>, animals: Animal[]): ParsedRecord {
  const validTypes: RecordType[] = ['milk', 'health', 'treatment', 'feed', 'expense'];
  const rawType = typeof raw.type === 'string' ? (raw.type as RecordType) : 'milk';
  const type: RecordType = validTypes.includes(rawType) ? rawType : 'milk';

  let animalId = typeof raw.animal_id === 'string' && raw.animal_id ? raw.animal_id : null;
  let animalName = typeof raw.animal_name === 'string' && raw.animal_name ? raw.animal_name : null;

  if (animalId && !animalName) {
    animalName = animals.find((a) => a.id === animalId)?.name ?? null;
  } else if (!animalId && animalName) {
    const matched = animals.find(
      (a) => a.name.toLowerCase() === animalName!.toLowerCase(),
    );
    if (matched) {
      animalId = matched.id;
      animalName = matched.name;
    }
  }

  const session =
    raw.session === 'morning' || raw.session === 'evening' ? raw.session : null;

  return {
    type,
    animal_id: animalId,
    animal_name: animalName,
    litres: raw.litres !== null && raw.litres !== undefined && raw.litres !== '' ? Number(raw.litres) : null,
    session,
    symptom: typeof raw.symptom === 'string' && raw.symptom.trim() ? raw.symptom.trim() : null,
    medicine: typeof raw.medicine === 'string' && raw.medicine.trim() ? raw.medicine.trim() : null,
    withdrawal_days:
      raw.withdrawal_days !== null && raw.withdrawal_days !== undefined && raw.withdrawal_days !== ''
        ? Number(raw.withdrawal_days)
        : null,
    item: typeof raw.item === 'string' && raw.item.trim() ? raw.item.trim() : null,
    quantity:
      raw.quantity !== null && raw.quantity !== undefined && raw.quantity !== ''
        ? Number(raw.quantity)
        : null,
    unit: typeof raw.unit === 'string' && raw.unit.trim() ? raw.unit.trim() : null,
    amount_pkr:
      raw.amount_pkr !== null && raw.amount_pkr !== undefined && raw.amount_pkr !== ''
        ? Number(raw.amount_pkr)
        : null,
    assumption:
      typeof raw.assumption === 'string' && raw.assumption.trim()
        ? raw.assumption.trim()
        : null,
    matched_phrase:
      typeof raw.matched_phrase === 'string' && raw.matched_phrase.trim()
        ? raw.matched_phrase.trim()
        : null,
  };
}

export async function parseFarmMessage(
  text: string,
  animals: Animal[],
): Promise<ParseMessageResult> {
  if (!supabase || !isBackendConnected()) {
    throw new Error('Backend not connected yet.');
  }

  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Please enter or speak a farm update first.');
  }

  const { data, error } = await supabase.functions.invoke('parse-farm-message', {
    body: {
      text: trimmed,
      animals: animals.map((a) => ({
        id: a.id,
        name: a.name,
        tag: a.tag,
        kind: a.kind,
      })),
    },
  });

  if (error) {
    throw new Error(error.message || 'Could not read message automatically.');
  }

  const payload = (data ?? {}) as Record<string, unknown>;
  const rawRecords = Array.isArray(payload.records)
    ? (payload.records as Record<string, unknown>[])
    : [];
  const unmatched = Array.isArray(payload.unmatched_phrases)
    ? payload.unmatched_phrases.filter((x): x is string => typeof x === 'string' && x.trim().length > 0)
    : [];

  return {
    language: typeof payload.language === 'string' ? payload.language : 'en',
    records: rawRecords.map((item) => normalizeRecord(item, animals)),
    unmatched_phrases: unmatched,
  };
}

export function buildFallbackBrief(
  language: FarmLanguage,
  stats: FarmBriefStats,
): FarmBriefResult {
  const litresStr = stats.litresToday.toFixed(1).replace(/\.0$/, '');
  const avgStr = stats.litresAvg7.toFixed(1).replace(/\.0$/, '');
  const revStr = Math.round(stats.sellableRevenueToday).toLocaleString('en-PK');
  const solarStr = Math.round(stats.solarSavingMonth).toLocaleString('en-PK');

  if (language === 'ur') {
    const s1 = `آج فارم پر ${litresStr} لیٹر دودھ (7 دن کی اوسط ${avgStr} لیٹر) اور قابلِ فروخت آمدن Rs ${revStr} رہی۔`;
    const holdPart =
      stats.animalsOnHold.length > 0
        ? `${stats.animalsOnHold.join('، ')} کا دودھ روک پر ہے`
        : 'تمام کھلا دودھ چلر کے لیے محفوظ ہے';
    const lossPart =
      stats.losingAnimals.length > 0
        ? `جبکہ ${stats.losingAnimals.map((a) => `${a.name} (Rs ${Math.round(a.rsPerDay)}/دن)`).join('، ')} خسارے میں ہیں`
        : `اور تمام دودھ والے جانور اپنا چارہ نکال رہے ہیں`;
    const s2 = `${holdPart}، ${lossPart}۔`;

    const a1 =
      stats.animalsOnHold.length > 0
        ? `${stats.animalsOnHold[0]} کا دودھ الگ برتن میں رکھیں اور چلر میں شامل نہ کریں۔`
        : stats.openAlerts > 0
          ? `آج کے ${stats.openAlerts} کھلے الرٹس پر منشی سے فوری تصدیق کریں۔`
          : `صبح و شام کی دوہائی وقت پر رجسٹر میں درج کریں۔`;

    const a2 =
      stats.losingAnimals.length > 0
        ? `${stats.losingAnimals[0].name} کا چارہ اور صحت چیک کریں کیونکہ روزانہ Rs ${Math.round(stats.losingAnimals[0].rsPerDay)} کا نقصان ہو رہا ہے۔`
        : `روزانہ ونڈا اور سبز چارے کا کل وزن رجسٹر میں لکھیں۔`;

    const a3 =
      stats.solarSavingMonth > 0
        ? `پمپ اور ٹوکہ دوپہر کی دھوپ میں چلائیں تاکہ ماہانہ Rs ${solarStr} بجلی بچ سکے۔`
        : `لوڈشیڈنگ سے پہلے دودھ کا چلر ٹھنڈا رکھیں۔`;

    return {
      sentences: [s1, s2],
      actions: [a1, a2, a3],
      isFallback: true,
    };
  }

  const s1 = `Today the shed logged ${litresStr} L against a 7-day average of ${avgStr} L, bringing Rs ${revStr} in sellable milk.`;
  const holdPart =
    stats.animalsOnHold.length > 0
      ? `${stats.animalsOnHold.join(', ')} ${stats.animalsOnHold.length === 1 ? 'is' : 'are'} on milk hold`
      : 'No animals are on milk hold';
  const lossPart =
    stats.losingAnimals.length > 0
      ? `and ${stats.losingAnimals.map((a) => `${a.name} (Rs ${Math.round(a.rsPerDay)}/day)`).join(', ')} are losing money against feed`
      : 'and all milking animals are covering daily feed costs';
  const s2 = `${holdPart}, ${lossPart}.`;

  const a1 =
    stats.animalsOnHold.length > 0
      ? `Keep ${stats.animalsOnHold[0]}'s milk separate from the chiller until the withdrawal period ends.`
      : stats.openAlerts > 0
        ? `Check the ${stats.openAlerts} open shed alert${stats.openAlerts === 1 ? '' : 's'} with the munshi before evening milking.`
        : 'Confirm morning and evening milking litres are logged cleanly before 21:00.';

  const a2 =
    stats.losingAnimals.length > 0
      ? `Review ${stats.losingAnimals[0].name}'s ration and yield — currently losing Rs ${Math.round(stats.losingAnimals[0].rsPerDay)}/day.`
      : 'Keep daily wanda and green fodder totals logged to track cost per litre.';

  const a3 =
    stats.solarSavingMonth > 0
      ? `Run flexible daytime machines under midday sun to capture Rs ${solarStr}/month in electricity savings.`
      : 'Keep chiller pre-cooling ahead of scheduled grid outages.';

  return {
    sentences: [s1, s2],
    actions: [a1, a2, a3],
    isFallback: true,
  };
}

export async function generateFarmBrief(
  language: FarmLanguage,
  stats: FarmBriefStats,
): Promise<FarmBriefResult> {
  if (!supabase || !isBackendConnected()) {
    return buildFallbackBrief(language, stats);
  }

  try {
    const { data, error } = await supabase.functions.invoke('farm-brief', {
      body: {
        language,
        stats,
      },
    });

    if (error || !data || typeof data !== 'object') {
      return buildFallbackBrief(language, stats);
    }

    const payload = data as { sentences?: unknown; actions?: unknown };
    const rawSentences = Array.isArray(payload.sentences)
      ? payload.sentences.filter((s): s is string => typeof s === 'string' && s.trim().length > 0)
      : [];
    const rawActions = Array.isArray(payload.actions)
      ? payload.actions.filter((a): a is string => typeof a === 'string' && a.trim().length > 0)
      : [];

    const fallback = buildFallbackBrief(language, stats);
    if (rawSentences.length === 0 && rawActions.length === 0) {
      return fallback;
    }

    return {
      sentences: [
        rawSentences[0]?.trim() || fallback.sentences[0],
        rawSentences[1]?.trim() || fallback.sentences[1],
      ],
      actions: [
        rawActions[0]?.trim() || fallback.actions[0],
        rawActions[1]?.trim() || fallback.actions[1],
        rawActions[2]?.trim() || fallback.actions[2],
      ],
      isFallback: false,
    };
  } catch {
    return buildFallbackBrief(language, stats);
  }
}
