export type FarmLanguage = 'en' | 'ur';
export type FarmPlan = 'free' | 'farm' | 'enterprise';
export type AnimalKind = 'cow' | 'buffalo';
export type AnimalStatus = 'milking' | 'dry' | 'sick';
export type RecordType =
  | 'milk'
  | 'health'
  | 'treatment'
  | 'feed'
  | 'expense'
  | 'sale'
  | 'payment'
  | 'vaccination'
  | 'breeding';
export type MilkSession = 'morning' | 'evening';
export type LoadKind = 'chiller' | 'pump' | 'cutter' | 'milking' | 'fans' | 'other';
export type AlertKind = 'health' | 'milk_drop' | 'treatment' | 'heat' | 'cost';
export type BreedingEvent = 'heat' | 'insemination' | 'pregnancy_confirmed' | 'calving';
export type AnimalStage = 'milking' | 'pregnant' | 'inseminated' | 'dry';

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

export interface FarmBuyer {
  name: string;
  rate: number;
  terms?: string;
}

export interface FarmEnergyConfig {
  battery_kwh?: number;
  generator?: string;
  diesel_rs_per_litre?: number;
  generator_litres_per_hour?: number;
}

export interface SavedSolarSchedule {
  version?: 1;
  saved_at?: string;
  placements?: SavedSchedulePlacement[];
  brief?: CachedBrief | null;
  buyers?: FarmBuyer[];
  energy?: FarmEnergyConfig;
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

export interface AnimalMeta {
  lactation?: number;
  last_calving?: string;
  stage?: AnimalStage;
  due_date?: string;
  inseminated_on?: string;
  last_heat?: string;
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
  meta?: AnimalMeta | null;
}

export interface RecordExtra {
  buyer?: string;
  rate?: number;
  paid?: boolean;
  direction?: 'in' | 'out';
  vaccine?: string;
  interval_days?: number;
  scope?: 'herd' | 'animal' | string;
  event?: BreedingEvent;
  semen?: string;
  due_date?: string;
  [key: string]: unknown;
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
  extra?: RecordExtra | null;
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
