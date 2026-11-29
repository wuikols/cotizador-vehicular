import type { Vehicle } from '@/lib/calc/types';

export interface RowError {
  fila: number;
  cit: string;
  motivo: string;
}

const COLUMNS = [
  'Cit', 'Marca', 'Tipo', 'Modelo', 'Tipo Ley', 'Carga (Kg)', 'Numero de Asientos',
  'Nox (gr/Km)', 'Rendimiento Urbano (Km/l)', 'Vigencia',
] as const;

const LAW_TYPES = ['Automovil', 'Camioneta', 'Electrico', 'Furgon cerrado', 'Transporte de pasajeros'];

/** CSV con separador ';' y comillas dobles. */
export function readCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let cell = '';
  let quoted = false;
  const source = text.replace(/^﻿/, '');
  for (let i = 0; i < source.length; i++) {
    const c = source[i];
    if (quoted) {
      if (c !== '"') cell += c;
      else if (source[i + 1] === '"') cell += source[++i];
      else quoted = false;
    } else if (c === '"') quoted = true;
    else if (c === ';') {
      row.push(cell);
      cell = '';
    } else if (c === '\n') {
      row.push(cell);
      rows.push(row);
      row = [];
      cell = '';
    } else if (c !== '\r') cell += c;
  }
  if (cell !== '' || row.length > 0) {
    row.push(cell);
    rows.push(row);
  }
  return rows;
}

/** Los números se convierten aquí, nunca según la configuración regional del archivo. */
function num(value: string): number | null {
  const text = value.trim().replace(',', '.');
  if (text === '') return null;
  const n = Number(text);
  return Number.isFinite(n) && n >= 0 ? n : null;
}

function isoDate(value: string): string | null {
  const m = value.trim().match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  return m ? `${m[3]}-${m[2].padStart(2, '0')}-${m[1].padStart(2, '0')}` : null;
}

function unifyBrands(vehicles: Vehicle[]): void {
  const counts = new Map<string, number>();
  for (const v of vehicles) counts.set(v.marca, (counts.get(v.marca) ?? 0) + 1);
  const best = new Map<string, string>();
  for (const [brand] of [...counts].sort((a, b) => b[1] - a[1])) {
    if (!best.has(brand.toLowerCase())) best.set(brand.toLowerCase(), brand);
  }
  for (const v of vehicles) v.marca = best.get(v.marca.toLowerCase())!;
}

/**
 * El SII a veces publica el tipo ley dañado. Si el código CIT es de motor eléctrico (EL)
 * y el vehículo no declara emisiones ni consumo, se trata como eléctrico y se informa.
 */
function isBrokenElectric(v: Vehicle): boolean {
  return /^[A-Z]+\d+EL\d{4}/.test(v.cit) && !v.nox && !v.rendimiento;
}

export function parseSiiRows(rows: string[][]): { vehicles: Vehicle[]; errors: RowError[]; corrections: RowError[] } {
  const header = (rows[0] ?? []).map((h) => String(h).trim().toLowerCase());
  const missing = COLUMNS.filter((c) => !header.includes(c.toLowerCase()));
  if (missing.length > 0) throw new Error(`Faltan columnas: ${missing.join(', ')}`);
  const index = Object.fromEntries(COLUMNS.map((c) => [c, header.indexOf(c.toLowerCase())]));

  const byCit = new Map<string, { vehicle: Vehicle; fila: number }>();
  rows.slice(1).forEach((cells, i) => {
    const get = (column: (typeof COLUMNS)[number]) => String(cells[index[column]] ?? '').trim();
    const cit = get('Cit');
    if (!cit) return;
    const vehicle: Vehicle = {
      cit,
      marca: get('Marca'),
      tipo: get('Tipo'),
      modelo: get('Modelo'),
      tipoLey: get('Tipo Ley'),
      cargaKg: num(get('Carga (Kg)')),
      asientos: num(get('Numero de Asientos')),
      nox: num(get('Nox (gr/Km)')),
      rendimiento: num(get('Rendimiento Urbano (Km/l)')),
      vigencia: isoDate(get('Vigencia')),
    };
    const previous = byCit.get(cit);
    if (!previous || (vehicle.vigencia ?? '') > (previous.vehicle.vigencia ?? '')) {
      byCit.set(cit, { vehicle, fila: i + 2 });
    }
  });

  const entries = [...byCit.values()];
  const vehicles = entries.map((e) => e.vehicle);
  unifyBrands(vehicles);

  const errors: RowError[] = [];
  const corrections: RowError[] = [];
  for (const { vehicle: v, fila } of entries) {
    if (!LAW_TYPES.includes(v.tipoLey) && isBrokenElectric(v)) {
      corrections.push({ fila, cit: v.cit, motivo: `Tipo Ley "${v.tipoLey}" corregido a Electrico según su código CIT` });
      v.tipoLey = 'Electrico';
    } else if (!LAW_TYPES.includes(v.tipoLey)) {
      errors.push({ fila, cit: v.cit, motivo: `Tipo Ley desconocido: "${v.tipoLey}"` });
    } else if (v.tipoLey !== 'Electrico' && !v.rendimiento && !v.nox) {
      errors.push({ fila, cit: v.cit, motivo: 'Sin rendimiento ni NOx' });
    }
  }
  return { vehicles, errors, corrections };
}
