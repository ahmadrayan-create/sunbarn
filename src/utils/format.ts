export function formatRs(amount: number | undefined | null): string {
  if (amount === undefined || amount === null || isNaN(amount)) return 'Rs 0';
  const rounded = Math.round(amount);
  return `Rs ${rounded.toLocaleString('en-PK')}`;
}

export function formatLitres(litres: number | undefined | null): string {
  if (litres === undefined || litres === null || isNaN(litres)) return '0.0 L';
  return `${Number(litres).toFixed(1)} L`;
}

export function formatKw(kw: number | undefined | null): string {
  if (kw === undefined || kw === null || isNaN(kw)) return '0.0 kW';
  return `${Number(kw).toFixed(1)} kW`;
}

export function formatKwh(kwh: number | undefined | null): string {
  if (kwh === undefined || kwh === null || isNaN(kwh)) return '0.0 kWh';
  return `${Number(kwh).toFixed(1)} kWh`;
}

export function formatDate(dateStr: string | Date | undefined | null): string {
  if (!dateStr) return 'Sun 6 Dec';
  const d = typeof dateStr === 'string' ? new Date(dateStr) : dateStr;
  if (isNaN(d.getTime())) return 'Sun 6 Dec';
  return d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export function formatTime(timeStr: string | undefined | null): string {
  if (!timeStr) return '05:00';
  // If timeStr is HH:MM:SS or HH:MM
  const parts = timeStr.split(':');
  if (parts.length >= 2) {
    return `${parts[0].padStart(2, '0')}:${parts[1].padStart(2, '0')}`;
  }
  return timeStr;
}
