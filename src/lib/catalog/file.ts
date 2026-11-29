import { unzipSync } from 'fflate';
import { readSheet } from 'read-excel-file/node';
import { parseSiiRows, readCsv, type RowError } from './parse';
import type { Vehicle } from '@/lib/calc/types';

const MAX_BYTES = 4 * 1024 * 1024;
const MAX_UNZIPPED_BYTES = 60 * 1024 * 1024;
const MAX_ROWS = 100_000;

const UNREADABLE = 'No se pudo leer el Excel. Guárdalo como .xlsx o .csv e inténtalo de nuevo.';

/** Suma el tamaño declarado del contenido sin descomprimirlo (evita "bombas" zip). */
function assertSafeZip(bytes: Uint8Array): void {
  let total = 0;
  try {
    unzipSync(bytes, {
      filter: (entry) => {
        total += entry.originalSize;
        return false;
      },
    });
  } catch {
    throw new Error(UNREADABLE);
  }
  if (total > MAX_UNZIPPED_BYTES) throw new Error('El archivo es demasiado grande al abrirlo');
}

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

export async function readSiiFile(file: File): Promise<{ vehicles: Vehicle[]; errors: RowError[]; corrections: RowError[] }> {
  const name = file.name.toLowerCase();
  if (!name.endsWith('.csv') && !name.endsWith('.xlsx')) throw new Error('Sube un archivo .csv o .xlsx');
  if (file.size > MAX_BYTES) throw new Error('El archivo pesa más de 4 MB');

  const bytes = new Uint8Array(await file.arrayBuffer());
  let rows: string[][];
  if (name.endsWith('.csv')) rows = readCsv(decode(bytes));
  else {
    assertSafeZip(bytes);
    try {
      rows = (await readSheet(Buffer.from(bytes))).map((row) => row.map(asText));
    } catch {
      throw new Error(UNREADABLE);
    }
  }
  if (rows.length > MAX_ROWS) throw new Error('El archivo tiene demasiadas filas');
  const result = parseSiiRows(rows);
  if (result.vehicles.length === 0) throw new Error('El archivo no trae vehículos');
  return result;
}
