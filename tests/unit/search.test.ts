import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseSiiRows, readCsv } from '@/lib/catalog/parse';
import { searchVehicles } from '@/lib/catalog/search';

const { vehicles } = parseSiiRows(readCsv(readFileSync('VehiculosHomologados.csv', 'latin1')));

it('reduce las coincidencias palabra por palabra', () => {
  expect(searchVehicles(vehicles, 'suzuki bale').total).toBe(9);
  expect(searchVehicles(vehicles, 'suzuki bale 1.5 isg 5mt').items[0].cit).toBe('SZ10649E60826S00-0');
});

it('no distingue acentos ni mayúsculas y busca por CIT', () => {
  expect(searchVehicles(vehicles, 'CITROËN').total).toBeGreaterThan(0);
  expect(searchVehicles(vehicles, 'sz10649e60826s00-0').total).toBe(1);
});

it('limita los resultados y no devuelve nada sin texto', () => {
  const r = searchVehicles(vehicles, 'suzuki');
  expect(r.items).toHaveLength(50);
  expect(r.total).toBeGreaterThan(50);
  expect(searchVehicles(vehicles, '   ')).toEqual({ total: 0, items: [] });
});
