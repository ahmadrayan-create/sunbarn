import { isBackendConnected, supabase } from '../lib/supabase';
import type { Animal, MilkSession, RecordType } from '../types/farm';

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
