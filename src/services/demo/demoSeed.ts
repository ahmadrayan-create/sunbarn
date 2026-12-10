import { toLocalDateKey } from '../calc';
import type { Animal, Farm, FarmAlert, FarmLoad, FarmRecord } from '../../types/farm';

export interface DemoDatabaseState {
  farm: Farm;
  animals: Animal[];
  records: FarmRecord[];
  loads: FarmLoad[];
  alerts: FarmAlert[];
}

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function localTimestampDaysAgo(daysAgo: number, hour: number, minute: number, refDate: Date): string {
  const d = new Date(
    refDate.getFullYear(),
    refDate.getMonth(),
    refDate.getDate() - daysAgo,
    hour,
    minute,
    0,
    0,
  );
  return d.toISOString();
}

function localDateDaysOffset(daysOffset: number, refDate: Date): string {
  const d = new Date(
    refDate.getFullYear(),
    refDate.getMonth(),
    refDate.getDate() + daysOffset,
    12,
    0,
    0,
    0,
  );
  return toLocalDateKey(d);
}

interface AnimalSpec {
  id: string;
  tag: string;
  name: string;
  breed: string;
  kind: 'cow' | 'buffalo';
  morningBase: number;
}

const ANIMAL_SPECS: AnimalSpec[] = [
  { id: 'demo-animal-101', tag: 'OK-101', name: 'Rani', breed: 'Holstein-Friesian cross', kind: 'cow', morningBase: 9.5 },
  { id: 'demo-animal-102', tag: 'OK-102', name: 'Badal', breed: 'Sahiwal', kind: 'cow', morningBase: 7.5 },
  { id: 'demo-animal-103', tag: 'OK-103', name: 'Moti', breed: 'Sahiwal', kind: 'cow', morningBase: 8.2 },
  { id: 'demo-animal-104', tag: 'OK-104', name: 'Chandni', breed: 'Cholistani', kind: 'cow', morningBase: 6.4 },
  { id: 'demo-animal-105', tag: 'OK-105', name: 'Lali', breed: 'Sahiwal', kind: 'cow', morningBase: 7.8 },
  { id: 'demo-animal-106', tag: 'OK-106', name: 'Gori', breed: 'Holstein-Friesian cross', kind: 'cow', morningBase: 9.8 },
  { id: 'demo-animal-107', tag: 'OK-107', name: 'Bholi', breed: 'Cholistani', kind: 'cow', morningBase: 1.8 },
  { id: 'demo-animal-108', tag: 'OK-108', name: 'Noori', breed: 'Holstein-Friesian cross', kind: 'cow', morningBase: 9.2 },
  { id: 'demo-animal-109', tag: 'OK-109', name: 'Sultani', breed: 'Sahiwal', kind: 'cow', morningBase: 8.0 },
  { id: 'demo-animal-110', tag: 'OK-110', name: 'Heera', breed: 'Cholistani', kind: 'cow', morningBase: 1.6 },
  { id: 'demo-animal-111', tag: 'OK-111', name: 'Pari', breed: 'Holstein-Friesian cross', kind: 'cow', morningBase: 8.8 },
  { id: 'demo-animal-112', tag: 'OK-112', name: 'Shama', breed: 'Sahiwal', kind: 'cow', morningBase: 6.9 },
  { id: 'demo-animal-201', tag: 'OK-201', name: 'Kali', breed: 'Nili-Ravi', kind: 'buffalo', morningBase: 7.1 },
  { id: 'demo-animal-202', tag: 'OK-202', name: 'Rajni', breed: 'Nili-Ravi', kind: 'buffalo', morningBase: 6.4 },
  { id: 'demo-animal-203', tag: 'OK-203', name: 'Bijli', breed: 'Nili-Ravi', kind: 'buffalo', morningBase: 6.8 },
  { id: 'demo-animal-204', tag: 'OK-204', name: 'Sohni', breed: 'Nili-Ravi', kind: 'buffalo', morningBase: 5.9 },
  { id: 'demo-animal-205', tag: 'OK-205', name: 'Mehru', breed: 'Nili-Ravi', kind: 'buffalo', morningBase: 7.4 },
  { id: 'demo-animal-206', tag: 'OK-206', name: 'Zeenat', breed: 'Nili-Ravi', kind: 'buffalo', morningBase: 5.5 },
];

export function createDemoSeed(referenceDate = new Date()): DemoDatabaseState {
  const rand = mulberry32(42);
  const farmId = 'demo-farm-okara1';

  const farm: Farm = {
    id: farmId,
    owner_id: 'demo-owner-okara1',
    name: 'Bilal Dairy Farm',
    district: 'Okara',
    code: 'OKARA1',
    munshi_pin: '1234',
    milk_price_pkr: 220,
    tariff_pkr: 55,
    solar_kw: 25,
    load_shedding: [
      { start: '13:00', end: '15:00' },
      { start: '21:00', end: '23:00' },
    ],
    schedule: {
      buyers: [
        { name: 'Haji Rafiq (gawala)', rate: 205, terms: 'weekly on credit' },
        { name: 'Okara milk collection centre', rate: 225, terms: 'cash, fat-tested' },
      ],
      energy: {
        battery_kwh: 10,
        generator: '15 kVA diesel generator',
        diesel_rs_per_litre: 280,
        generator_litres_per_hour: 3,
      },
    },
    plan: 'farm',
    language: 'en',
  };

  const animals: Animal[] = ANIMAL_SPECS.map((spec) => {
    const lactation = 1 + Math.floor(rand() * 4);
    const calvingDaysAgo = 60 + Math.floor(rand() * 150);
    const meta: Animal['meta'] = {
      lactation,
      last_calving: localDateDaysOffset(-calvingDaysAgo, referenceDate),
      stage: 'milking',
    };

    if (spec.name === 'Gori') {
      meta.stage = 'pregnant';
      meta.due_date = localDateDaysOffset(25, referenceDate);
    } else if (spec.name === 'Rani') {
      meta.stage = 'inseminated';
      meta.inseminated_on = localDateDaysOffset(-40, referenceDate);
    } else if (spec.name === 'Kali') {
      meta.last_heat = localDateDaysOffset(-20, referenceDate);
    }

    return {
      id: spec.id,
      farm_id: farmId,
      tag: spec.tag,
      name: spec.name,
      breed: spec.breed,
      kind: spec.kind,
      status: 'milking',
      milk_hold_until: null,
      meta,
    };
  });

  const records: FarmRecord[] = [];
  let recCounter = 1;
  const nextRecId = () => `demo-rec-${recCounter++}`;

  // 31 days (daysAgo 30 down to 0) of morning (05:30) and evening (17:30) milk + daily gawala sale
  for (let daysAgo = 30; daysAgo >= 0; daysAgo -= 1) {
    let dayTotalLitres = 0;

    for (const spec of ANIMAL_SPECS) {
      const morningVar = 0.92 + rand() * 0.16;
      const eveningVar = 0.92 + rand() * 0.16;
      const morningL = Number((spec.morningBase * morningVar).toFixed(1));
      const eveningL = Number((spec.morningBase * 0.85 * eveningVar).toFixed(1));

      dayTotalLitres += morningL + eveningL;

      records.push({
        id: nextRecId(),
        farm_id: farmId,
        animal_id: spec.id,
        type: 'milk',
        litres: morningL,
        session: 'morning',
        symptom: null,
        medicine: null,
        withdrawal_days: null,
        item: null,
        quantity: null,
        unit: null,
        amount_pkr: null,
        assumption: null,
        source_text: null,
        matched_phrase: null,
        extra: null,
        created_by: 'munshi',
        created_at: localTimestampDaysAgo(daysAgo, 5, 30, referenceDate),
      });

      records.push({
        id: nextRecId(),
        farm_id: farmId,
        animal_id: spec.id,
        type: 'milk',
        litres: eveningL,
        session: 'evening',
        symptom: null,
        medicine: null,
        withdrawal_days: null,
        item: null,
        quantity: null,
        unit: null,
        amount_pkr: null,
        assumption: null,
        source_text: null,
        matched_phrase: null,
        extra: null,
        created_by: 'munshi',
        created_at: localTimestampDaysAgo(daysAgo, 17, 30, referenceDate),
      });
    }

    const soldLitres = Math.max(0, Math.round((dayTotalLitres - 6) * 10) / 10);
    const isPaid = daysAgo >= 4;
    records.push({
      id: nextRecId(),
      farm_id: farmId,
      animal_id: null,
      type: 'sale',
      litres: soldLitres,
      session: null,
      symptom: null,
      medicine: null,
      withdrawal_days: null,
      item: 'Haji Rafiq (gawala)',
      quantity: soldLitres,
      unit: 'litre',
      amount_pkr: Math.round(soldLitres * 205),
      assumption: null,
      source_text: null,
      matched_phrase: null,
      extra: {
        buyer: 'Haji Rafiq (gawala)',
        rate: 205,
        paid: isPaid,
      },
      created_by: 'owner',
      created_at: localTimestampDaysAgo(daysAgo, 19, 15, referenceDate),
    });
  }

  // Feed & Expense records across 30 days (weekly purchases)
  const feedWeeks = [27, 20, 13, 6];
  for (const wAgo of feedWeeks) {
    records.push(
      {
        id: nextRecId(),
        farm_id: farmId,
        animal_id: null,
        type: 'feed',
        litres: null,
        session: null,
        symptom: null,
        medicine: null,
        withdrawal_days: null,
        item: 'Wanda',
        quantity: 10,
        unit: 'bags',
        amount_pkr: 42000,
        assumption: 'Rs 4,200/bag',
        source_text: 'Wanda 10 bags 42000',
        matched_phrase: 'Wanda 10 bags 42000',
        extra: null,
        created_by: 'munshi',
        created_at: localTimestampDaysAgo(wAgo, 10, 0, referenceDate),
      },
      {
        id: nextRecId(),
        farm_id: farmId,
        animal_id: null,
        type: 'feed',
        litres: null,
        session: null,
        symptom: null,
        medicine: null,
        withdrawal_days: null,
        item: 'Khal',
        quantity: 6,
        unit: 'bags',
        amount_pkr: 27000,
        assumption: 'Rs 4,500/bag',
        source_text: 'Khal 6 bags 27000',
        matched_phrase: 'Khal 6 bags 27000',
        extra: null,
        created_by: 'munshi',
        created_at: localTimestampDaysAgo(wAgo - 2 >= 0 ? wAgo - 2 : wAgo, 10, 15, referenceDate),
      },
      {
        id: nextRecId(),
        farm_id: farmId,
        animal_id: null,
        type: 'feed',
        litres: null,
        session: null,
        symptom: null,
        medicine: null,
        withdrawal_days: null,
        item: 'Bhoosa',
        quantity: 40,
        unit: 'maund',
        amount_pkr: 36000,
        assumption: 'Rs 900/maund',
        source_text: 'Bhoosa 40 maund 36000',
        matched_phrase: 'Bhoosa 40 maund 36000',
        extra: null,
        created_by: 'munshi',
        created_at: localTimestampDaysAgo(wAgo - 3 >= 0 ? wAgo - 3 : wAgo, 11, 0, referenceDate),
      },
      {
        id: nextRecId(),
        farm_id: farmId,
        animal_id: null,
        type: 'payment',
        litres: null,
        session: null,
        symptom: null,
        medicine: null,
        withdrawal_days: null,
        item: 'Haji Rafiq (gawala)',
        quantity: null,
        unit: null,
        amount_pkr: 65000,
        assumption: null,
        source_text: 'Haji Rafiq payment Rs 65000',
        matched_phrase: null,
        extra: {
          buyer: 'Haji Rafiq (gawala)',
          direction: 'in',
        },
        created_by: 'owner',
        created_at: localTimestampDaysAgo(wAgo - 3 >= 0 ? wAgo - 3 : wAgo, 18, 30, referenceDate),
      },
    );
  }

  records.push({
    id: nextRecId(),
    farm_id: farmId,
    animal_id: null,
    type: 'expense',
    litres: null,
    session: null,
    symptom: null,
    medicine: null,
    withdrawal_days: null,
    item: 'Vet visit',
    quantity: 1,
    unit: 'visit',
    amount_pkr: 3000,
    assumption: null,
    source_text: 'Vet visit Rs 3000',
    matched_phrase: 'Vet visit Rs 3000',
    extra: null,
    created_by: 'owner',
    created_at: localTimestampDaysAgo(2, 14, 0, referenceDate),
  });

  // Herd vaccinations
  records.push(
    {
      id: nextRecId(),
      farm_id: farmId,
      animal_id: null,
      type: 'vaccination',
      litres: null,
      session: null,
      symptom: null,
      medicine: 'FMD',
      withdrawal_days: null,
      item: 'FMD vaccine (herd)',
      quantity: null,
      unit: null,
      amount_pkr: null,
      assumption: null,
      source_text: null,
      matched_phrase: null,
      extra: { vaccine: 'FMD', interval_days: 180, scope: 'herd' },
      created_by: 'owner',
      created_at: localTimestampDaysAgo(170, 9, 0, referenceDate),
    },
    {
      id: nextRecId(),
      farm_id: farmId,
      animal_id: null,
      type: 'vaccination',
      litres: null,
      session: null,
      symptom: null,
      medicine: 'HS',
      withdrawal_days: null,
      item: 'HS vaccine (herd)',
      quantity: null,
      unit: null,
      amount_pkr: null,
      assumption: null,
      source_text: null,
      matched_phrase: null,
      extra: { vaccine: 'HS', interval_days: 180, scope: 'herd' },
      created_by: 'owner',
      created_at: localTimestampDaysAgo(190, 9, 0, referenceDate),
    },
    {
      id: nextRecId(),
      farm_id: farmId,
      animal_id: null,
      type: 'vaccination',
      litres: null,
      session: null,
      symptom: null,
      medicine: 'LSD',
      withdrawal_days: null,
      item: 'LSD vaccine (herd)',
      quantity: null,
      unit: null,
      amount_pkr: null,
      assumption: null,
      source_text: null,
      matched_phrase: null,
      extra: { vaccine: 'LSD', interval_days: 365, scope: 'herd' },
      created_by: 'owner',
      created_at: localTimestampDaysAgo(300, 9, 0, referenceDate),
    },
  );

  // Breeding records
  records.push(
    {
      id: nextRecId(),
      farm_id: farmId,
      animal_id: 'demo-animal-101',
      type: 'breeding',
      litres: null,
      session: null,
      symptom: null,
      medicine: null,
      withdrawal_days: null,
      item: 'Insemination',
      quantity: null,
      unit: null,
      amount_pkr: null,
      assumption: null,
      source_text: null,
      matched_phrase: null,
      extra: { event: 'insemination' },
      created_by: 'owner',
      created_at: localTimestampDaysAgo(40, 11, 0, referenceDate),
    },
    {
      id: nextRecId(),
      farm_id: farmId,
      animal_id: 'demo-animal-106',
      type: 'breeding',
      litres: null,
      session: null,
      symptom: null,
      medicine: null,
      withdrawal_days: null,
      item: 'Pregnancy confirmed',
      quantity: null,
      unit: null,
      amount_pkr: null,
      assumption: null,
      source_text: null,
      matched_phrase: null,
      extra: {
        event: 'pregnancy_confirmed',
        due_date: localDateDaysOffset(25, referenceDate),
      },
      created_by: 'owner',
      created_at: localTimestampDaysAgo(15, 11, 0, referenceDate),
    },
    {
      id: nextRecId(),
      farm_id: farmId,
      animal_id: 'demo-animal-201',
      type: 'breeding',
      litres: null,
      session: null,
      symptom: null,
      medicine: null,
      withdrawal_days: null,
      item: 'Heat observed',
      quantity: null,
      unit: null,
      amount_pkr: null,
      assumption: null,
      source_text: null,
      matched_phrase: null,
      extra: { event: 'heat' },
      created_by: 'munshi',
      created_at: localTimestampDaysAgo(20, 7, 0, referenceDate),
    },
  );

  // Sort records newest first
  records.sort((a, b) => b.created_at.localeCompare(a.created_at));

  const loads: FarmLoad[] = [
    {
      id: 'demo-load-1',
      farm_id: farmId,
      name: 'Milking (morning)',
      kind: 'milking',
      kw: 1.5,
      hours: 1,
      flexible: false,
      default_start: '05:00',
    },
    {
      id: 'demo-load-2',
      farm_id: farmId,
      name: 'Chiller morning batch',
      kind: 'chiller',
      kw: 3,
      hours: 4,
      flexible: false,
      default_start: '06:00',
    },
    {
      id: 'demo-load-3',
      farm_id: farmId,
      name: 'Misting fans',
      kind: 'fans',
      kw: 2,
      hours: 5,
      flexible: false,
      default_start: '12:00',
    },
    {
      id: 'demo-load-4',
      farm_id: farmId,
      name: 'Milking (evening)',
      kind: 'milking',
      kw: 1.5,
      hours: 1,
      flexible: false,
      default_start: '17:00',
    },
    {
      id: 'demo-load-5',
      farm_id: farmId,
      name: 'Chiller evening batch',
      kind: 'chiller',
      kw: 3,
      hours: 4,
      flexible: false,
      default_start: '18:00',
    },
    {
      id: 'demo-load-6',
      farm_id: farmId,
      name: 'Tube-well pump',
      kind: 'pump',
      kw: 7.5,
      hours: 3,
      flexible: true,
      default_start: '19:00',
    },
    {
      id: 'demo-load-7',
      farm_id: farmId,
      name: 'Chaff cutter',
      kind: 'cutter',
      kw: 5.5,
      hours: 1.5,
      flexible: true,
      default_start: '20:00',
    },
  ];

  const alerts: FarmAlert[] = [
    {
      id: 'demo-alert-chandni',
      farm_id: farmId,
      animal_id: 'demo-animal-104',
      kind: 'health',
      reason: 'Chandni: not eating since yesterday, check today',
      source_phrase: 'Chandni khana nahi kha rahi kal se',
      resolved: false,
      created_at: localTimestampDaysAgo(0, 6, 45, referenceDate),
    },
  ];

  return {
    farm,
    animals,
    records,
    loads,
    alerts,
  };
}
