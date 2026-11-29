import type { Vehicle } from '@/lib/calc/types';

const normalize = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();

const indexes = new WeakMap<Vehicle[], [string, Vehicle][]>();

function indexOf(list: Vehicle[]): [string, Vehicle][] {
  let index = indexes.get(list);
  if (!index) {
    index = list.map((v) => [normalize(`${v.marca} ${v.modelo} ${v.cit}`), v]);
    indexes.set(list, index);
  }
  return index;
}

/** Cada palabra escrita reduce las coincidencias. */
export function searchVehicles(list: Vehicle[], query: string, limit = 50): { total: number; items: Vehicle[] } {
  const words = normalize(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return { total: 0, items: [] };
  const all = indexOf(list).filter(([text]) => words.every((w) => text.includes(w)));
  return { total: all.length, items: all.slice(0, limit).map(([, v]) => v) };
}
