import { isBackendConnected, supabase } from '../lib/supabase';
import { getDataMode, withTimeout } from './dataSource';
import { localParse } from './localParser';
import type { Animal, FarmLanguage, MilkSession, RecordExtra, RecordType } from '../types/farm';

export type AiSource = 'gemini' | 'device';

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
  extra?: RecordExtra | null;
}

export interface ParseMessageResult {
  language: string;
  records: ParsedRecord[];
  unmatched_phrases: string[];
  source: AiSource;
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

export type FarmInsightTask =
  | 'alert_advice'
  | 'solar_explain'
  | 'animal_review'
  | 'buyer_advice'
  | 'weekly_report';

export interface FarmInsightResult {
  title: string;
  points: string[];
  urdu_message: string;
  source: AiSource;
}

export interface ReadSlipResult extends ParseMessageResult {
  slip_text: string;
  thumbnail_url?: string;
  isDemoSample?: boolean;
}

const VALID_TYPES: RecordType[] = [
  'milk',
  'health',
  'treatment',
  'feed',
  'expense',
  'sale',
  'payment',
  'vaccination',
  'breeding',
];

function normalizeRecord(raw: Record<string, unknown>, animals: Animal[]): ParsedRecord {
  const rawType = typeof raw.type === 'string' ? (raw.type as RecordType) : 'milk';
  const type: RecordType = VALID_TYPES.includes(rawType) ? rawType : 'milk';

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
    extra:
      raw.extra && typeof raw.extra === 'object' ? (raw.extra as RecordExtra) : null,
  };
}

export async function parseFarmMessage(
  text: string,
  animals: Animal[],
): Promise<ParseMessageResult> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new Error('Please enter or speak a farm update first.');
  }

  const runLocal = (): ParseMessageResult => {
    const parsed = localParse(trimmed, animals);
    return {
      ...parsed,
      source: 'device',
    };
  };

  if (
    getDataMode() === 'demo' ||
    !supabase ||
    !isBackendConnected() ||
    (typeof navigator !== 'undefined' && navigator.onLine === false)
  ) {
    return runLocal();
  }

  try {
    const { data, error } = await withTimeout(
      supabase.functions.invoke('parse-farm-message', {
        body: {
          text: trimmed,
          animals: animals.map((a) => ({
            id: a.id,
            name: a.name,
            tag: a.tag,
            kind: a.kind,
          })),
        },
      }),
      8000,
      'AI parser timed out',
    );

    if (error || !data || typeof data !== 'object') {
      return runLocal();
    }

    const payload = data as Record<string, unknown>;
    const rawRecords = Array.isArray(payload.records)
      ? (payload.records as Record<string, unknown>[])
      : [];
    const unmatched = Array.isArray(payload.unmatched_phrases)
      ? payload.unmatched_phrases.filter(
          (x): x is string => typeof x === 'string' && x.trim().length > 0,
        )
      : [];

    if (rawRecords.length === 0) {
      const localResult = runLocal();
      if (localResult.records.length > 0) return localResult;
    }

    return {
      language: typeof payload.language === 'string' ? payload.language : 'en',
      records: rawRecords.map((item) => normalizeRecord(item, animals)),
      unmatched_phrases: unmatched,
      source: 'gemini',
    };
  } catch {
    return runLocal();
  }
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
  if (
    getDataMode() === 'demo' ||
    !supabase ||
    !isBackendConnected() ||
    (typeof navigator !== 'undefined' && navigator.onLine === false)
  ) {
    return buildFallbackBrief(language, stats);
  }

  try {
    const { data, error } = await withTimeout(
      supabase.functions.invoke('farm-brief', {
        body: {
          language,
          stats,
        },
      }),
      8000,
      'Brief request timed out',
    );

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

function buildFallbackInsight(
  task: FarmInsightTask,
  data: Record<string, unknown>,
  language: FarmLanguage,
): FarmInsightResult {
  const animalName =
    typeof data.animal_name === 'string' && data.animal_name ? data.animal_name : 'the animal';

  if (task === 'alert_advice') {
    const reason = typeof data.reason === 'string' ? data.reason : 'check shed condition';
    if (language === 'ur') {
      return {
        title: `${animalName} کے الرٹ پر عملی مشورہ`,
        points: [
          `بخار یا سستی کی صورت میں فوراً درجہ حرارت چیک کریں اور الگ سایہ دار جگہ پر باندھیں۔`,
          `اگر کوئی اینٹی بائیوٹک دی جائے تو اس کا دودھ الگ برتن میں رکھیں اور چلر میں نہ ڈالیں۔`,
          `تازہ پانی اور صاف چارہ دیں اور شام کو دوبارہ دودھ کا وزن نوٹ کریں۔`,
        ],
        urdu_message: `${animalName} کی حالت چیک کریں (${reason})۔ دودھ الگ رکھیں اور شام تک دوبارہ رپورٹ بھیجیں۔`,
        source: 'device',
      };
    }
    return {
      title: `Action plan for ${animalName}`,
      points: [
        `Check temperature, appetite, and udder warmth before the next milking session (${reason}).`,
        'Keep milk in a separate bucket if any fever or antibiotic treatment is started.',
        'Record evening litres and water intake so the trend updates tonight.',
      ],
      urdu_message: `${animalName} کا معائنہ کریں اور دودھ الگ برتن میں رکھ کر شام کو اطلاع دیں۔`,
      source: 'device',
    };
  }

  if (task === 'solar_explain') {
    const savedMonth = Number(data.rsSavedMonth || 0);
    if (language === 'ur') {
      return {
        title: 'سولر شیڈول کی وضاحت',
        points: [
          `ٹیوب ویل پمپ اور ٹوکہ دوپہر کی دھوپ (10:00 تا 15:00) میں چلانے سے گرڈ بجلی کم استعمال ہوتی ہے۔`,
          `لوڈشیڈنگ سے 1 گھنٹہ پہلے چلر پری کول ہونے سے شام کا دودھ خراب نہیں ہوتا۔`,
          `اس شیڈول سے ماہانہ تقریباً Rs ${Math.round(savedMonth).toLocaleString('en-PK')} بچت متوقع ہے۔`,
        ],
        urdu_message: 'آج پمپ اور ٹوکہ دوپہر 10 بجے کے بعد چلائیں اور لوڈشیڈنگ سے پہلے چلر ٹھنڈا کریں۔',
        source: 'device',
      };
    }
    return {
      title: 'Why this solar schedule saves money',
      points: [
        'Flexible loads (tube-well pump and chaff cutter) move into peak 10:00–15:00 solar output.',
        'Chiller pre-cooling runs 1 hour before each outage so evening milk stays cold without diesel.',
        `Estimated monthly grid savings: Rs ${Math.round(savedMonth).toLocaleString('en-PK')}.`,
      ],
      urdu_message: 'آج پمپ اور ٹوکہ دوپہر کی دھوپ میں چلائیں اور بجلی بند ہونے سے پہلے چلر ٹھنڈا کریں۔',
      source: 'device',
    };
  }

  if (task === 'buyer_advice') {
    if (language === 'ur') {
      return {
        title: 'دودھ فروخت اور وصولی کا جائزہ',
        points: [
          'گوالے کے پاس پرانے بلوں کی رقم ہفتہ وار وصولی میں طے کریں۔',
          'چلر میں صاف دودھ کا فیٹ ٹیسٹ کروا کر کولیکشن سینٹر کا ریٹ موازنہ کریں۔',
          'روزانہ کی فروخت اور موصول رقم ایک ہی دن رجسٹر میں درج کریں۔',
        ],
        urdu_message: 'آج گوالے سے بقایا حساب طے کریں اور شام کا دودھ وزن کر کے دیں۔',
        source: 'device',
      };
    }
    return {
      title: 'Buyer & cash-flow check',
      points: [
        'Reconcile unpaid credit deliveries weekly before extending another 7 days of supply.',
        'Compare net rate per litre after transport against the collection centre fat-tested price.',
        'Log every cash receipt the same evening so receivable days stay visible.',
      ],
      urdu_message: 'آج گوالے سے بقایا رقم کی وصولی کی تصدیق کریں اور کل لیٹر درج کریں۔',
      source: 'device',
    };
  }

  // animal_review
  if (language === 'ur') {
    return {
      title: `${animalName} کی کارکردگی کا جائزہ`,
      points: [
        'گزشتہ 7 دن کا دودھ اور روزانہ چارے کا خرچ ساتھ رکھ کر منافع چیک کریں۔',
        'اگر دودھ لگاتار کم ہو تو خشک کرنے یا خوراک میں تبدیلی کا فیصلہ کریں۔',
        'حمل یا ہیٹ کی تاریخ اپڈیٹ رکھیں تاکہ اگلی بیاہٹ وقت پر ہو۔',
      ],
      urdu_message: `${animalName} کا آج کا دودھ اور چارہ چیک کر کے رجسٹر میں درج کریں۔`,
      source: 'device',
    };
  }
  return {
    title: `${animalName} performance check`,
    points: [
      'Compare 7-day milk revenue against shared daily wanda, khal, and fodder cost.',
      'Check body condition, rumination, and udder health if daily yield sits below break-even.',
      'Review dry-off timing or ration adjustment with the vet before next week’s feed order.',
    ],
    urdu_message: `${animalName} کی خوراک اور آج کے دودھ کا وزن چیک کر کے درج کریں۔`,
    source: 'device',
  };

  if (task === 'weekly_report') {
    const thisW = (data.thisWeek as Record<string, number>) || {};
    const lastW = (data.lastWeek as Record<string, number>) || {};
    const losing = (data.losingAnimals as { name: string; rsPerDay: number }[]) || [];
    const alertsCount = Number(data.openAlertsCount || 0);
    const overdueVax = Number(data.overdueVaccinesCount || 0);
    const calvings = Number(data.upcomingCalvingsCount || 0);
    const solarSaved = Number(data.solarRsSavedMonth || 0);
    const gawalaOwed = Number(data.gawalaOwed || 0);
    const midGap = Number(data.middlemanGapMonth || 0);

    const diffLitres = Math.round((thisW.litres || 0) - (lastW.litres || 0));
    const litresTrend =
      diffLitres >= 0
        ? `+${diffLitres.toLocaleString('en-PK')} L vs last week`
        : `${diffLitres.toLocaleString('en-PK')} L vs last week`;

    if (language === 'ur') {
      const topLoss = losing[0]
        ? `${losing[0].name} (Rs ${Math.round(losing[0].rsPerDay)}/دن خسارہ)`
        : 'کوئی جانور خسارے میں نہیں';
      return {
        title: 'ہفتہ وار فارم کارکردگی رپورٹ',
        points: [
          `اس ہفتے کل پیداوار ${Math.round(thisW.litres || 0).toLocaleString('en-PK')} لیٹر رہی (${litresTrend})، کل فروخت شدہ آمدن Rs ${Math.round(thisW.revenue || 0).toLocaleString('en-PK')}۔`,
          `چارہ اور اخراجات Rs ${Math.round((thisW.feedCost || 0) + (thisW.expenses || 0)).toLocaleString('en-PK')} رہے، خالص منافع Rs ${Math.round(thisW.profit || 0).toLocaleString('en-PK')} بنتا ہے۔`,
          `دودھ کی فی لیٹر لاگت Rs ${(thisW.costPerLitre || 0).toFixed(1)} رہی۔`,
          `خسارے والے جانور: ${topLoss}۔`,
          `صحت و ویکسینیشن: ${alertsCount} کھلے الرٹس، ${overdueVax} زیرِ التوا ٹیکے، اور آئندہ 30 دنوں میں ${calvings} بیاہٹ متوقع ہے۔`,
          `سولر بچت: چھت کے سولر نے ماہانہ تقریباً Rs ${Math.round(solarSaved).toLocaleString('en-PK')} بجلی کا بل بچایا۔`,
          `خریدار بقایا: گوالے کا واجب الادا بیلنس Rs ${Math.round(gawalaOwed).toLocaleString('en-PK')}، کولیکشن سینٹر سے موازنہ پر Rs ${Math.round(midGap).toLocaleString('en-PK')}/ماہ کا فرق۔`,
        ],
        urdu_message: `اس ہفتے کل ${Math.round(thisW.litres || 0)} لیٹر دودھ ہوا اور منافع Rs ${Math.round(thisW.profit || 0)} رہا۔ منشی صاحب، چارہ وقت پر دیں اور کھلے الرٹس حل کریں۔`,
        source: 'device',
      };
    }

    const topLossEn = losing[0]
      ? `${losing[0].name} (losing Rs ${Math.round(losing[0].rsPerDay)}/day)`
      : 'All milking animals covering daily feed cost';

    return {
      title: 'Weekly Farm Operating Report',
      points: [
        `Production logged ${Math.round(thisW.litres || 0).toLocaleString('en-PK')} L (${litresTrend}), generating Rs ${Math.round(thisW.revenue || 0).toLocaleString('en-PK')} in sellable milk.`,
        `Feed & operating expenses totaled Rs ${Math.round((thisW.feedCost || 0) + (thisW.expenses || 0)).toLocaleString('en-PK')}, delivering net profit of Rs ${Math.round(thisW.profit || 0).toLocaleString('en-PK')}.`,
        `Average cost of production stood at Rs ${(thisW.costPerLitre || 0).toFixed(1)} / litre.`,
        `Ration check: ${topLossEn}.`,
        `Herd health: ${alertsCount} open alerts, ${overdueVax} overdue vaccine batches, and ${calvings} upcoming calvings next 30 days.`,
        `Solar energy: Farm plant captured an estimated Rs ${Math.round(solarSaved).toLocaleString('en-PK')}/month in avoided grid electricity.`,
        `Buyer ledger: Gawala balance outstanding is Rs ${Math.round(gawalaOwed).toLocaleString('en-PK')} · middleman rate gap is Rs ${Math.round(midGap).toLocaleString('en-PK')}/month.`,
      ],
      urdu_message: `اس ہفتے کل ${Math.round(thisW.litres || 0)} لیٹر دودھ ہوا اور منافع Rs ${Math.round(thisW.profit || 0)} رہا۔ گوالے سے حساب کریں اور الرٹس چیک کریں۔`,
      source: 'device',
    };
  }
}

export async function getFarmInsight(
  task: FarmInsightTask,
  data: Record<string, unknown>,
  language: FarmLanguage,
): Promise<FarmInsightResult> {
  if (
    getDataMode() === 'demo' ||
    !supabase ||
    !isBackendConnected() ||
    (typeof navigator !== 'undefined' && navigator.onLine === false)
  ) {
    return buildFallbackInsight(task, data, language);
  }

  try {
    const { data: resData, error } = await withTimeout(
      supabase.functions.invoke('farm-insight', {
        body: { task, language, data },
      }),
      8000,
      'Insight request timed out',
    );

    if (error || !resData || typeof resData !== 'object') {
      return buildFallbackInsight(task, data, language);
    }

    const payload = resData as {
      title?: unknown;
      points?: unknown;
      urdu_message?: unknown;
    };
    const fallback = buildFallbackInsight(task, data, language);
    const points = Array.isArray(payload.points)
      ? payload.points.filter((p): p is string => typeof p === 'string' && p.trim().length > 0)
      : [];

    return {
      title:
        typeof payload.title === 'string' && payload.title.trim()
          ? payload.title.trim()
          : fallback.title,
      points: points.length > 0 ? points : fallback.points,
      urdu_message:
        typeof payload.urdu_message === 'string' && payload.urdu_message.trim()
          ? payload.urdu_message.trim()
          : fallback.urdu_message,
      source: 'gemini',
    };
  } catch {
    return buildFallbackInsight(task, data, language);
  }
}

export async function resizeImageToJpegBase64(
  file: File,
  maxDim = 1280,
  quality = 0.7,
): Promise<{ base64: string; dataUrl: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        let width = img.width;
        let height = img.height;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas rendering unavailable'));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        const base64 = dataUrl.split(',')[1] || dataUrl;
        resolve({ base64, dataUrl });
      };
      img.onerror = () => reject(new Error('Failed to parse image for reading'));
      img.src = e.target?.result as string;
    };
    reader.onerror = () => reject(new Error('Could not read image file'));
    reader.readAsDataURL(file);
  });
}

export async function readSlip(
  file: File,
  animals: Animal[],
): Promise<ReadSlipResult> {
  const resized = await resizeImageToJpegBase64(file, 1280, 0.7);

  if (
    getDataMode() === 'demo' ||
    !supabase ||
    !isBackendConnected() ||
    (typeof navigator !== 'undefined' && navigator.onLine === false)
  ) {
    // In demo mode, show a sample slip result (Wanda 2 bags Rs 8,400; Khal 1 bag Rs 4,400) labelled "Demo sample"
    return {
      language: 'ur',
      records: [
        {
          type: 'feed',
          animal_id: null,
          animal_name: null,
          litres: null,
          session: null,
          symptom: null,
          medicine: null,
          withdrawal_days: null,
          item: 'Wanda',
          quantity: 2,
          unit: 'bori',
          amount_pkr: 8400,
          assumption: 'Rs 4,200/bag',
          matched_phrase: 'Wanda 2 bags Rs 8,400',
        },
        {
          type: 'feed',
          animal_id: null,
          animal_name: null,
          litres: null,
          session: null,
          symptom: null,
          medicine: null,
          withdrawal_days: null,
          item: 'Khal',
          quantity: 1,
          unit: 'bori',
          amount_pkr: 4400,
          assumption: 'Rs 4,400/bag',
          matched_phrase: 'Khal 1 bag Rs 4,400',
        },
      ],
      unmatched_phrases: [],
      slip_text: 'Wanda 2 bags Rs 8,400\nKhal 1 bag Rs 4,400',
      source: 'gemini',
      isDemoSample: true,
      thumbnail_url: resized.dataUrl,
    };
  }

  try {
    const { data, error } = await withTimeout(
      supabase.functions.invoke('read-slip', {
        body: {
          image_base64: resized.base64,
          mime_type: 'image/jpeg',
          animals: animals.map((a) => ({
            id: a.id,
            name: a.name,
            tag: a.tag,
            kind: a.kind,
          })),
        },
      }),
      20000,
      'Slip reader timed out',
    );

    if (error || !data || typeof data !== 'object') {
      throw new Error("Couldn't read this photo. Type it or try a clearer photo.");
    }

    const payload = data as Record<string, unknown>;
    const rawRecords = Array.isArray(payload.records)
      ? (payload.records as Record<string, unknown>[])
      : [];
    const unmatched = Array.isArray(payload.unmatched_phrases)
      ? payload.unmatched_phrases.filter(
          (x): x is string => typeof x === 'string' && x.trim().length > 0,
        )
      : [];
    const slipText = typeof payload.slip_text === 'string' ? payload.slip_text : '';

    if (rawRecords.length === 0 && !slipText) {
      throw new Error("Couldn't read this photo. Type it or try a clearer photo.");
    }

    return {
      language: typeof payload.language === 'string' ? payload.language : 'ur',
      records: rawRecords.map((item) => normalizeRecord(item, animals)),
      unmatched_phrases: unmatched,
      slip_text: slipText,
      source: 'gemini',
      thumbnail_url: resized.dataUrl,
      isDemoSample: false,
    };
  } catch (err) {
    if (err instanceof Error && err.message.includes("Couldn't read this photo")) {
      throw err;
    }
    throw new Error("Couldn't read this photo. Type it or try a clearer photo.");
  }
}

