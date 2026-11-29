import type { Vehicle } from '@/lib/calc/types';

const FIELDS = ['marca', 'tipo', 'modelo', 'tipoLey', 'cargaKg', 'asientos', 'nox', 'rendimiento', 'vigencia'] as const;

export interface CatalogDiff {
  nuevos: number;
  modificados: number;
  eliminados: number;
  /** El archivo trae menos del 80 % de lo que hay: probablemente está incompleto. */
  sospechoso: boolean;
}

export function diffCatalog(current: Vehicle[], next: Vehicle[]): CatalogDiff {
  const before = new Map(current.map((v) => [v.cit, v]));
  let nuevos = 0;
  let modificados = 0;
  for (const v of next) {
    const old = before.get(v.cit);
    if (!old) nuevos++;
    else if (FIELDS.some((f) => old[f] !== v[f])) modificados++;
    before.delete(v.cit);
  }
  return { nuevos, modificados, eliminados: before.size, sospechoso: next.length < 0.8 * current.length };
}
