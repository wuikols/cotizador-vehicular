import { fetchIndicators, type Fetched } from '@/lib/external/indicators';
import type { Indicator } from './settings';

const HOUR = 3_600_000;
const CODES = ['uf', 'dolar', 'ipc'] as const;

let memo: { at: number; value: Promise<Fetched> } | null = null;

/**
 * La tarea diaria guarda los indicadores. Si aún no ha corrido o quedó atrasada,
 * se consultan al momento (como máximo una vez por hora en cada instancia).
 */
export async function currentIndicators(
  stored: Record<string, Indicator>,
  now = new Date(),
  load: () => Promise<Fetched> = () => fetchIndicators(fetch, now),
): Promise<Record<string, Indicator>> {
  const today = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(now);
  if (CODES.every((c) => stored[c]) && stored.uf.fecha >= today) return stored;
  if (!memo || now.getTime() - memo.at >= HOUR) memo = { at: now.getTime(), value: load() };
  const live = await memo.value;
  const result = { ...stored };
  for (const code of CODES) if (live[code]) result[code] = live[code];
  return result;
}
