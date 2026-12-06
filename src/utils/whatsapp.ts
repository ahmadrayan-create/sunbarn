import type { Animal, FarmAlert } from '../types/farm';

export function buildWhatsAppUrl(text: string): string {
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildBriefWhatsAppText(
  farmName: string,
  dateLabel: string,
  sentences: [string, string],
  actions: [string, string, string],
): string {
  return [
    `${farmName} · 21:00 (${dateLabel})`,
    '',
    sentences[0],
    sentences[1],
    '',
    `1. ${actions[0]}`,
    `2. ${actions[1]}`,
    `3. ${actions[2]}`,
  ].join('\n');
}

export function buildAlertUrduInstruction(alert: FarmAlert, animal?: Animal): string {
  const name = animal?.name;
  const reasonLower = (alert.reason || '').toLowerCase();

  if (alert.kind === 'health') {
    if (
      reasonLower.includes('fever') ||
      reasonLower.includes('bukhar') ||
      reasonLower.includes('بخار')
    ) {
      return name
        ? `${name} کو بخار ہے، آج ڈاکٹر کو دکھائیں۔`
        : 'جانور کو بخار ہے، آج ڈاکٹر کو دکھائیں۔';
    }
    return name
      ? `${name} کی طبیعت ٹھیک نہیں (${alert.reason})، آج ڈاکٹر کو دکھائیں۔`
      : `${alert.reason} — آج فوری جانور چیک کروائیں۔`;
  }

  if (alert.kind === 'treatment') {
    return name
      ? `${name} کا دودھ روک پر ہے، الگ برتن میں دوہائی کریں اور چلر میں نہ ملائیں۔`
      : 'علاج والے جانور کا دودھ الگ رکھیں، چلر میں شامل نہ کریں۔';
  }

  if (alert.kind === 'milk_drop') {
    return name
      ? `${name} کا دودھ کم ہوا ہے، آج چارہ، پانی اور صحت چیک کریں۔`
      : 'دودھ میں کمی آئی ہے، آج چارہ اور پانی چیک کریں۔';
  }

  if (alert.kind === 'heat') {
    return name
      ? `${name} ہیٹ میں ہے، آج ڈاکٹر یا ٹیکہ والے کو بلائیں۔`
      : 'جانور ہیٹ میں ہے، آج ڈاکٹر کو بلائیں۔';
  }

  return `${alert.reason} — آج چارے اور خرچ کا حساب چیک کریں۔`;
}
