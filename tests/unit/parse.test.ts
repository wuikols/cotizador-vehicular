import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { diffCatalog } from '@/lib/catalog/diff';
import { parseSiiRows, readCsv } from '@/lib/catalog/parse';
import { baleno } from './fixtures';

const HEADER = ['Cit', 'Marca', 'Tipo', 'Modelo', 'Tipo Ley', 'Carga (Kg)', 'Numero de Asientos', 'Nox (gr/Km)', 'Rendimiento Urbano (Km/l)', 'Vigencia'];
const row = (extra: Partial<Record<string, string>> = {}) => {
  const base: Record<string, string> = {
    Cit: 'AA1', Marca: 'Ram', Tipo: 'Sedan', Modelo: 'X', 'Tipo Ley': 'Automovil', 'Carga (Kg)': '-1',
    'Numero de Asientos': '-1', 'Nox (gr/Km)': '0.019', 'Rendimiento Urbano (Km/l)': '11.6', Vigencia: '13/7/2021',
  };
  return HEADER.map((h) => extra[h] ?? base[h]);
};

describe('archivo real del SII', () => {
  const result = parseSiiRows(readCsv(readFileSync('VehiculosHomologados.csv', 'latin1')));

  it('lee todas las filas y corrige la que viene dañada', () => {
    expect(result.vehicles).toHaveLength(9421);
    expect(result.errors).toEqual([]);
    expect(result.corrections).toEqual([expect.objectContaining({ fila: 8054, cit: 'RD9600EL0824S00-5' })]);
    expect(result.vehicles.find((v) => v.cit === 'RD9600EL0824S00-5')?.tipoLey).toBe('Electrico');
  });

  it('solo corrige el tipo ley cuando el código CIT y las emisiones indican un eléctrico', () => {
    const broken = (cit: string, nox: string) =>
      parseSiiRows([HEADER, row({ Cit: cit, 'Tipo Ley': '3', 'Nox (gr/Km)': nox, 'Rendimiento Urbano (Km/l)': '0.0' })]);
    expect(broken('RD9600EL0824S00-5', '0.0').corrections).toHaveLength(1);
    expect(broken('RD9600E60824S00-5', '0.0').errors).toHaveLength(1);
    expect(broken('RD9600EL0824S00-5', '0.02').errors).toHaveLength(1);
  });

  it('lee los decimales sin deformarlos', () => {
    expect(result.vehicles.find((v) => v.cit === 'AB8339ID0621S00-0')).toMatchObject({ nox: 0.019, rendimiento: 11.6, cargaKg: null });
  });

  it('unifica marcas que solo difieren en mayúsculas', () => {
    const brands = new Set(result.vehicles.map((v) => v.marca));
    expect(new Set([...brands].map((b) => b.toLowerCase())).size).toBe(brands.size);
  });
});

describe('formatos', () => {
  it('acepta notación científica y convierte -1 en vacío', () => {
    const [v] = parseSiiRows([HEADER, row({ 'Nox (gr/Km)': '5.0E-4' })]).vehicles;
    expect(v).toMatchObject({ nox: 0.0005, asientos: null, vigencia: '2021-07-13' });
  });

  it('respeta comillas y separador dentro del texto', () => {
    expect(readCsv('"a";"b;c";"d ""e""";\r\n"f";"g";"h";\r\n')).toEqual([['a', 'b;c', 'd "e"', ''], ['f', 'g', 'h', '']]);
  });

  it('rechaza un archivo sin las columnas esperadas', () => {
    expect(() => parseSiiRows([['Cit', 'Marca']])).toThrow(/Faltan columnas/);
    expect(() => parseSiiRows([])).toThrow(/Faltan columnas/);
  });

  it('con CIT repetido conserva la vigencia más reciente y descarta filas sin CIT', () => {
    const r = parseSiiRows([HEADER, row({ Vigencia: '01/1/2024', Modelo: 'nuevo' }), row({ Modelo: 'viejo' }), row({ Cit: '' })]);
    expect(r.vehicles.map((v) => v.modelo)).toEqual(['nuevo']);
  });
});

describe('comparación de catálogos', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => ({ ...baleno, cit: `C${i}` }));

  it('cuenta nuevos, modificados y eliminados', () => {
    const next = [{ ...baleno, cit: 'C0', nox: 1 }, { ...baleno, cit: 'N1' }];
    expect(diffCatalog(many(2), next)).toMatchObject({ nuevos: 1, modificados: 1, eliminados: 1 });
  });

  it('marca como sospechoso un archivo truncado', () => {
    expect(diffCatalog(many(1000), many(700)).sospechoso).toBe(true);
    expect(diffCatalog(many(1000), many(950)).sospechoso).toBe(false);
    expect(diffCatalog([], many(10)).sospechoso).toBe(false);
  });
});
