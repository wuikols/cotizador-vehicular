import { currentMonth } from '@/lib/calc/months';
import type { YearMonth } from '@/lib/calc/types';
import type { Indicator } from '@/lib/data/settings';

export interface Fetched {
  utm?: { mes: YearMonth; valor: number };
  uf?: Indicator;
  dolar?: Indicator;
  ipc?: Indicator;
}

const BOOSTR = 'https://api.boostr.cl/economy/indicators.json';
const MINDICADOR = 'https://mindicador.cl/api/utm';

/** Cualquier fallo (red, 429, HTML, JSON distinto) se trata como "sin dato". */
export async function getJson(url: string, fetchFn: typeof fetch): Promise<unknown> {
  try {
    const response = await fetchFn(url, { signal: AbortSignal.timeout(8000), cache: 'no-store' });
    return response.ok ? await response.json() : null;
  } catch {
    return null;
  }
}

function indicator(value: unknown, date: unknown): Indicator | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}/.test(date)) return undefined;
  return { valor: value, fecha: date.slice(0, 10) };
}

function utmFrom(item: Indicator | undefined) {
  return item && item.valor > 0 ? { mes: item.fecha.slice(0, 7), valor: Math.round(item.valor) } : undefined;
}

export async function fetchIndicators(fetchFn: typeof fetch = fetch, now = new Date()): Promise<Fetched> {
  type Entry = { date?: unknown; value?: unknown };
  const primary = (await getJson(BOOSTR, fetchFn)) as { data?: Record<string, Entry> } | null;
  const data = primary?.data ?? {};
  const result: Fetched = {};
  for (const code of ['uf', 'dolar', 'ipc'] as const) {
    const found = indicator(data[code]?.value, data[code]?.date);
    if (found) result[code] = found;
  }
  let utm = utmFrom(indicator(data.utm?.value, data.utm?.date));
  if (!utm || utm.mes < currentMonth(now)) {
    const backup = (await getJson(MINDICADOR, fetchFn)) as { serie?: { fecha?: unknown; valor?: unknown }[] } | null;
    const other = utmFrom(indicator(backup?.serie?.[0]?.valor, backup?.serie?.[0]?.fecha));
    if (other && (!utm || other.mes > utm.mes)) utm = other;
  }
  if (utm) result.utm = utm;
  return result;
}

/** Variación mayor a 5 % entre meses, o valor no positivo (criterio del plan). */
export function isAnomalous(previous: number | undefined, next: number): boolean {
  if (!(next > 0)) return true;
  return previous !== undefined && Math.abs(next - previous) / previous > 0.05;
}
