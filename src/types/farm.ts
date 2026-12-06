export type FarmLanguage = 'en' | 'ur';
export type FarmPlan = 'free' | 'farm' | 'enterprise';
export type AnimalKind = 'cow' | 'buffalo';
export type AnimalStatus = 'milking' | 'dry' | 'sick';
export type RecordType = 'milk' | 'health' | 'treatment' | 'feed' | 'expense';
export type MilkSession = 'morning' | 'evening';
export type LoadKind = 'chiller' | 'pump' | 'cutter' | 'milking' | 'fans' | 'other';
export type AlertKind = 'health' | 'milk_drop' | 'treatment' | 'heat' | 'cost';

export interface LoadSheddingWindow {
  start: string;
  end: string;
}

export interface SavedSchedulePlacement {
  load_id: string;
  start: string;
}

export interface CachedBrief {
  date: string;
  language: FarmLanguage;
  sentences: [string, string];
  actions: [string, string, string];
  generated_at: string;
  is_fallback?: boolean;
}

export interface SavedSolarSchedule {
  version?: 1;
  saved_at?: string;
  placements?: SavedSchedulePlacement[];
  brief?: CachedBrief | null;
}

export interface Farm {
  id: string;
  owner_id: string;
  name: string;
  district: string;
  code: string;
  munshi_pin: string;
  milk_price_pkr: number;
  tariff_pkr: number;
  solar_kw: number;
  load_shedding: LoadSheddingWindow[];
  schedule: SavedSolarSchedule | null;
  plan: FarmPlan;
  language: FarmLanguage;
}

export interface Animal {
  id: string;
  farm_id: string;
  tag: string;
  name: string;
  breed: string;
  kind: AnimalKind;
  status: AnimalStatus;
  milk_hold_until: string | null;
}

export interface FarmRecord {
  id: string;
  farm_id: string;
  animal_id: string | null;
  type: RecordType;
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
  source_text: string | null;
  matched_phrase: string | null;
  created_by: 'munshi' | 'owner' | 'system';
  created_at: string;
}

export interface FarmLoad {
  id: string;
  farm_id: string;
  name: string;
  kind: LoadKind;
  kw: number;
  hours: number;
  flexible: boolean;
  default_start: string;
}

export interface FarmAlert {
  id: string;
  farm_id: string;
  animal_id: string | null;
  kind: AlertKind;
  reason: string;
  source_phrase: string | null;
  resolved: boolean;
  created_at: string;
}
