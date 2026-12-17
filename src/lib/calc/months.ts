import type { YearMonth } from './types';

export const NAMES = [
  'Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio',
  'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre',
];

export function currentMonth(now: Date): YearMonth {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Santiago',
    year: 'numeric',
    month: '2-digit',
  }).formatToParts(now);
  const get = (type: string) => parts.find((p) => p.type === type)!.value;
  return `${get('year')}-${get('month')}`;
}

export function addMonths(m: YearMonth, delta: number): YearMonth {
  const [year, month] = m.split('-').map(Number);
  const total = year * 12 + (month - 1) + delta;
  return `${Math.floor(total / 12)}-${String((total % 12) + 1).padStart(2, '0')}`;
}

export function monthOptions(now: Date): [YearMonth, YearMonth, YearMonth] {
  const current = currentMonth(now);
  return [addMonths(current, -1), current, addMonths(current, 1)];
}

export function monthNumber(m: YearMonth): number {
  return Number(m.slice(5, 7));
}

export function monthLabel(m: YearMonth): string {
  return `${NAMES[monthNumber(m) - 1]} ${m.slice(0, 4)}`;
}
