import type { ParsedRecord } from './ai';
import type { Animal, MilkSession } from '../types/farm';

function normalizeDigits(str: string): string {
  const urDigits = ['۰','۱','۲','۳','۴','۵','۶','۷','۸','۹'];
  const hiDigits = ['०','१','२','३','४','५','६','७','८','९'];
  let res = str;
  for (let i = 0; i < 10; i++) {
    res = res.replaceAll(urDigits[i], String(i)).replaceAll(hiDigits[i], String(i));
  }
  return res;
}

const URDU_ANIMAL_MAP: Record<string, string> = {
  'رانی': 'Rani',
  'بادل': 'Badal',
  'موتی': 'Moti',
  'چاندنی': 'Chandni',
  'لالی': 'Lali',
  'گوری': 'Gori',
  'بھولی': 'Bholi',
  'نوری': 'Noori',
  'سلطانی': 'Sultani',
  'ہیرا': 'Heera',
  'پری': 'Pari',
  'شمع': 'Shama',
  'کالی': 'Kali',
  'رجنی': 'Rajni',
  'بجلی': 'Bijli',
  'سوهنی': 'Sohni',
  'سوھنی': 'Sohni',
  'مہرو': 'Mehru',
  'زینت': 'Zeenat',
};

const HEALTH_RULES: { pattern: RegExp; symptom: string }[] = [
  { pattern: /\b(?:thann|thun)\b[\s\S]*\bsujan\b|\bsujan\b[\s\S]*\b(?:thann|thun)\b|تھن.*سوزش|سوزش.*تھن/i, symptom: 'udder swelling (possible mastitis)' },
  { pattern: /\bbukhar\b|\bfever\b|بخار/i, symptom: 'fever' },
  { pattern: /\bkhana\s*nahi\b|\bnot\s*eating\b|\bcharah?\s*nahi\b|کھانا نہیں|چارہ نہیں/i, symptom: 'not eating' },
  { pattern: /\bsujan\b|\bswelling\b|سوزش/i, symptom: 'swelling' },
  { pattern: /\blangra\b|\blangri\b|\blimping\b|لنگڑا/i, symptom: 'limping' },
  { pattern: /\bdast\b|\bdiarrhoea\b|\bdiarrhea\b|دست/i, symptom: 'diarrhoea' },
  { pattern: /\bkhansi\b|\bcough\b|کھانسی/i, symptom: 'cough' },
  { pattern: /\blumpy\b|\bganthein\b|لمپی/i, symptom: 'lumpy skin suspected' },
];

const FEED_ITEMS: { pattern: RegExp; label: string }[] = [
  { pattern: /\bwanda\b|ونڈا/i, label: 'Wanda' },
  { pattern: /\bkhal\b|کھل/i, label: 'Khal' },
  { pattern: /\bbhoosa\b|\bbhusa\b|بھوسہ/i, label: 'Bhoosa' },
  { pattern: /\bchoker\b|\bchokar\b|چوکر/i, label: 'Choker' },
  { pattern: /\bchara\b|\bfodder\b|چارہ/i, label: 'Chara' },
  { pattern: /\bsilage\b|سیلاج/i, label: 'Silage' },
];

const VACCINES: { pattern: RegExp; label: string }[] = [
  { pattern: /\bfmd\b/i, label: 'FMD' },
  { pattern: /\bgal\s*ghotu\b|\bhs\b|گل گھوٹو/i, label: 'HS' },
  { pattern: /\blsd\b|\blumpy\b|لمپی/i, label: 'LSD' },
];

function splitClauses(text: string): string[] {
  return normalizeDigits(text)
    .split(/(?:[.,;\n،۔]+|\s+\baur\b\s+|\s+اور\s+)/i)
    .map((s) => s.trim())
    .filter((s) => s.length > 0);
}

function detectSession(clause: string): MilkSession | null {
  if (/\b(?:subah|savere|morning)\b|صبح/i.test(clause)) return 'morning';
  if (/\b(?:shaam|sham|raat|evening)\b|شام|رات/i.test(clause)) return 'evening';
  return null;
}

function findAnimal(clause: string, animals: Animal[]): Animal | null {
  const lower = clause.toLowerCase();

  // Check Urdu script name mapping
  for (const [urduKey, engName] of Object.entries(URDU_ANIMAL_MAP)) {
    if (clause.includes(urduKey)) {
      const found = animals.find((a) => a.name.toLowerCase() === engName.toLowerCase());
      if (found) return found;
    }
  }

  // Sort longest name/tag first to avoid partial collisions
  const sorted = [...animals].sort((a, b) => b.name.length - a.name.length);

  for (const a of sorted) {
    const escapedName = a.name.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    if (new RegExp(`\\b${escapedName}\\b`, 'i').test(clause)) {
      return a;
    }
  }

  for (const a of animals) {
    const tagLower = a.tag.toLowerCase();
    const numericTag = tagLower.replace(/^ok-?/i, '');
    if (lower.includes(tagLower)) return a;
    if (numericTag && new RegExp(`(?:#|\\btag\\s*|\\b)${numericTag}\\b`, 'i').test(clause)) {
      return a;
    }
  }

  return null;
}

function parsePrice(clause: string, qty: number | null, unit: string | null): {
  amountPkr: number | null;
  assumption: string | null;
} {
  // Match unit price hints like "2100 rupay bori" or "2100 per bag"
  const unitPriceMatch = clause.match(
    /(\d+(?:\.\d+)?)\s*(hazar)?\s*(?:rupay|rs|ka|ki)?\s*(?:per|fi|\/|ek)?\s*(bori|bag|mann|maund|kg)\b/i,
  );
  const explicitUnitRate = clause.match(
    /(\d+(?:\.\d+)?)\s*(hazar)?\s*(?:rupay|rs)\s+(?:per|fi|bori|bag|mann|maund|kg)\b|(\d+(?:\.\d+)?)\s*(hazar)?\s*(?:per|fi)\s*(bori|bag|mann|maund|kg)\b/i,
  );

  if (explicitUnitRate && qty !== null) {
    const rawNum = Number(explicitUnitRate[1] || explicitUnitRate[3]);
    const isHazar = Boolean(explicitUnitRate[2] || explicitUnitRate[4]);
    const unitPrice = isHazar ? rawNum * 1000 : rawNum;
    const uLabel = unit || explicitUnitRate[5] || 'unit';
    return {
      amountPkr: Math.round(qty * unitPrice),
      assumption: `assumed Rs ${Math.round(unitPrice)} per ${uLabel}`,
    };
  }

  const priceMatch = clause.match(
    /(\d+(?:\.\d+)?)\s*(hazar)?\s*(?:ka|ki|rupay|rs)\b|\brs\.?\s*(\d+(?:\.\d+)?)\s*(hazar)?/i,
  );
  if (priceMatch) {
    const rawNum = Number(priceMatch[1] || priceMatch[3]);
    const isHazar = Boolean(priceMatch[2] || priceMatch[4]);
    const val = isHazar ? rawNum * 1000 : rawNum;
    if (unitPriceMatch && qty !== null && qty > 1 && /\b(?:per|fi|ek)\b/i.test(clause)) {
      return {
        amountPkr: Math.round(qty * val),
        assumption: `assumed Rs ${Math.round(val)} per ${unit || 'unit'}`,
      };
    }
    return { amountPkr: Math.round(val), assumption: null };
  }

  return { amountPkr: null, assumption: null };
}

export function localParse(
  text: string,
  animals: Animal[],
): {
  language: string;
  records: ParsedRecord[];
  unmatched_phrases: string[];
} {
  const clauses = splitClauses(text);
  const records: ParsedRecord[] = [];
  const unmatched: string[] = [];

  let lastSession: MilkSession | null = null;
  let prevWasMilk = false;

  for (const clause of clauses) {
    const sessionHere = detectSession(clause);
    if (sessionHere) {
      lastSession = sessionHere;
    }

    const animal = findAnimal(clause, animals);

    // 1. Check withdrawal-only follow-up clause
    const withdrawalOnlyMatch = clause.match(/(\d+)\s*(?:din|days|دن)\b/i);
    const hasNoSaleMilkHint = /\b(?:doodh|milk|دودھ)\b[\s\S]*\b(?:nahi|na|mat|hold|rokn|band)\b/i.test(clause);
    const prevRecord = records[records.length - 1];
    if (
      withdrawalOnlyMatch &&
      prevRecord &&
      prevRecord.type === 'treatment' &&
      prevRecord.withdrawal_days === null &&
      (hasNoSaleMilkHint || !/\b(?:injection|teeka|dawai|medicine|انجکشن|ٹیکہ|دوائی)\b/i.test(clause)) &&
      (!animal || animal.id === prevRecord.animal_id)
    ) {
      prevRecord.withdrawal_days = Number(withdrawalOnlyMatch[1]);
      if (prevRecord.matched_phrase) {
        const startIdx = text.indexOf(prevRecord.matched_phrase);
        const endIdx = text.indexOf(clause, Math.max(0, startIdx));
        if (startIdx !== -1 && endIdx !== -1) {
          prevRecord.matched_phrase = text.slice(startIdx, endIdx + clause.length);
        }
      }
      prevWasMilk = false;
      continue;
    }

    // 2. Sale clause
    const saleMatch = clause.match(
      /(\d+(?:\.\d+)?)\s*(?:litre|liter|ltr|l|kilo|kg|لیٹر|کلو)\b[\s\S]*\b(?:gawala|becha|bech|sold)\b/i,
    );
    const saleBuyerWithoutMilkVerb = /\b(?:gawala|becha|sold)\b/i.test(clause)
      ? clause.match(/(\d+(?:\.\d+)?)\s*(?:litre|liter|ltr|l|لیٹر|کلو)\b/i)
      : null;

    const matchedSale = saleMatch || saleBuyerWithoutMilkVerb;
    if (matchedSale) {
      const litresVal = Number(matchedSale[1]);
      const rateMatch = clause.match(/(\d+(?:\.\d+)?)\s*(?:rupay|rs)\s*(?:fi|per|\/)?\s*(?:litre|liter|ltr|l|لیٹر|کلو)?/i);
      const rate = rateMatch ? Number(rateMatch[1]) : null;
      const buyer = /\bgawala\b/i.test(clause) ? 'Gawala' : 'Milk buyer';
      records.push({
        type: 'sale',
        animal_id: null,
        animal_name: null,
        litres: litresVal,
        session: null,
        symptom: null,
        medicine: null,
        withdrawal_days: null,
        item: buyer,
        quantity: litresVal,
        unit: 'litre',
        amount_pkr: rate ? Math.round(litresVal * rate) : null,
        assumption: rate ? `Rs ${rate}/L` : null,
        matched_phrase: clause,
        extra: {
          buyer,
          ...(rate ? { rate } : {}),
          paid: !/\b(?:udhar|credit|baqi)\b/i.test(clause),
        },
      });
      prevWasMilk = false;
      continue;
    }

    // 3. Vaccination clause
    const matchedVaccine = VACCINES.find((v) => v.pattern.test(clause));
    if (matchedVaccine && /\b(?:teeka|tika|vaccine|vaccination|ٹیکہ)\b/i.test(clause)) {
      records.push({
        type: 'vaccination',
        animal_id: animal?.id ?? null,
        animal_name: animal?.name ?? null,
        litres: null,
        session: null,
        symptom: null,
        medicine: matchedVaccine.label,
        withdrawal_days: null,
        item: `${matchedVaccine.label} vaccine`,
        quantity: null,
        unit: null,
        amount_pkr: null,
        assumption: null,
        matched_phrase: clause,
        extra: {
          vaccine: matchedVaccine.label,
          scope: animal ? 'animal' : 'herd',
        },
      });
      prevWasMilk = false;
      continue;
    }

    // 4. Treatment clause
    if (/\b(?:injection|teeka|tika|dawai|medicine|antibiotic|oxytetracycline|penicillin|انجکشن|ٹیکہ|دوائی)\b/i.test(clause)) {
      const daysMatch = clause.match(/(\d+)\s*(?:din|days|دن)\b/i);
      const withdrawalDays = daysMatch ? Number(daysMatch[1]) : null;
      let medicine = 'Injection';
      if (/oxytetracycline/i.test(clause)) medicine = 'Oxytetracycline';
      else if (/penicillin/i.test(clause)) medicine = 'Penicillin';
      else if (/\bdawai\b|\bmedicine\b|دوائی/i.test(clause)) medicine = 'Medicine';

      records.push({
        type: 'treatment',
        animal_id: animal?.id ?? null,
        animal_name: animal?.name ?? null,
        litres: null,
        session: null,
        symptom: null,
        medicine,
        withdrawal_days: withdrawalDays,
        item: null,
        quantity: null,
        unit: null,
        amount_pkr: null,
        assumption: withdrawalDays
          ? `${withdrawalDays}-day antibiotic milk withdrawal`
          : null,
        matched_phrase: clause,
      });
      prevWasMilk = false;
      continue;
    }

    // 5. Health clause
    const matchedHealth = HEALTH_RULES.find((h) => h.pattern.test(clause));
    if (matchedHealth) {
      records.push({
        type: 'health',
        animal_id: animal?.id ?? null,
        animal_name: animal?.name ?? null,
        litres: null,
        session: null,
        symptom: matchedHealth.symptom,
        medicine: null,
        withdrawal_days: null,
        item: null,
        quantity: null,
        unit: null,
        amount_pkr: null,
        assumption: null,
        matched_phrase: clause,
      });
      prevWasMilk = false;
      continue;
    }

    // 6. Feed clause
    const matchedFeed = FEED_ITEMS.find((f) => f.pattern.test(clause));
    if (matchedFeed) {
      const qtyMatch = clause.match(/(\d+(?:\.\d+)?)\s*(?:bori|bags?|mann|maund|kg|بوری|من|کلو)\b/i);
      const qty = qtyMatch ? Number(qtyMatch[1]) : null;
      const unit = qtyMatch ? qtyMatch[2].toLowerCase() : null;
      const { amountPkr, assumption } = parsePrice(clause, qty, unit);

      records.push({
        type: 'feed',
        animal_id: null,
        animal_name: null,
        litres: null,
        session: null,
        symptom: null,
        medicine: null,
        withdrawal_days: null,
        item: matchedFeed.label,
        quantity: qty,
        unit,
        amount_pkr: amountPkr,
        assumption,
        matched_phrase: clause,
      });
      prevWasMilk = false;
      continue;
    }

    // 7. Milk clause
    const explicitMilkUnit = clause.match(
      /(\d+(?:\.\d+)?)\s*(?:litre|liter|ltr|l|kilo|kg|لیٹر|کلو)\b/i,
    );
    const neMilkPattern = clause.match(/\bne\s+(\d+(?:\.\d+)?)\b/i);
    const hasMilkWord = /\b(?:doodh|milk|دودھ)\b/i.test(clause);

    if (
      (explicitMilkUnit && (animal || hasMilkWord)) ||
      (animal && neMilkPattern && (hasMilkWord || explicitMilkUnit || prevWasMilk))
    ) {
      const litresVal = Number(explicitMilkUnit ? explicitMilkUnit[1] : neMilkPattern![1]);
      records.push({
        type: 'milk',
        animal_id: animal?.id ?? null,
        animal_name: animal?.name ?? null,
        litres: litresVal,
        session: sessionHere ?? lastSession ?? 'morning',
        symptom: null,
        medicine: null,
        withdrawal_days: null,
        item: null,
        quantity: null,
        unit: null,
        amount_pkr: null,
        assumption: sessionHere ? null : lastSession ? `assumed ${lastSession} session` : null,
        matched_phrase: clause,
      });
      prevWasMilk = true;
      continue;
    }

    // 8. Generic expense clause if price appears
    const { amountPkr } = parsePrice(clause, null, null);
    if (amountPkr !== null) {
      records.push({
        type: 'expense',
        animal_id: animal?.id ?? null,
        animal_name: animal?.name ?? null,
        litres: null,
        session: null,
        symptom: null,
        medicine: null,
        withdrawal_days: null,
        item: clause.slice(0, 48),
        quantity: null,
        unit: null,
        amount_pkr: amountPkr,
        assumption: null,
        matched_phrase: clause,
      });
      prevWasMilk = false;
      continue;
    }

    prevWasMilk = false;
    unmatched.push(clause);
  }

  return {
    language: /[\u0600-\u06FF]/.test(text) ? 'ur' : 'en',
    records,
    unmatched_phrases: unmatched,
  };
}
