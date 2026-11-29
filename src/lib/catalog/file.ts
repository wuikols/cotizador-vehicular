import { readSheet } from 'read-excel-file/node';
import { parseSiiRows, readCsv, type RowError } from './parse';
import type { Vehicle } from '@/lib/calc/types';

const MAX_BYTES = 4 * 1024 * 1024;

function decode(bytes: Uint8Array): string {
  try {
    return new TextDecoder('utf-8', { fatal: true }).decode(bytes);
  } catch {
    return new TextDecoder('latin1').decode(bytes);
  }
}

const pad = (n: number) => String(n).padStart(2, '0');

/** Cada celda se entrega como texto; los números los interpreta el lector del SII. */
function asText(value: unknown): string {
  if (value instanceof Date) return `${pad(value.getUTCDate())}/${pad(value.getUTCMonth() + 1)}/${value.getUTCFullYear()}`;
  return value === null || value === undefined ? '' : String(value);
}

export async function readSiiFile(file: File): Promise<{ vehicles: Vehicle[]; errors: RowError[] }> {
  const name = file.name.toLowerCase();
  if (!name.endsWith('.csv') && !name.endsWith('.xlsx')) throw new Error('Sube un archivo .csv o .xlsx');
  if (file.size > MAX_BYTES) throw new Error('El archivo pesa más de 4 MB');

  const bytes = new Uint8Array(await file.arrayBuffer());
  let rows: string[][];
  if (name.endsWith('.csv')) rows = readCsv(decode(bytes));
  else {
    try {
      rows = (await readSheet(Buffer.from(bytes))).map((row) => row.map(asText));
    } catch {
      throw new Error('No se pudo leer el Excel. Guárdalo como .xlsx o .csv e inténtalo de nuevo.');
    }
  }
  const result = parseSiiRows(rows);
  if (result.vehicles.length === 0) throw new Error('El archivo no trae vehículos');
  return result;
}
