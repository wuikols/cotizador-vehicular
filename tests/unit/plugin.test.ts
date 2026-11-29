import { readFileSync } from 'node:fs';
import { expect, it } from 'vitest';
import { parseSiiRows, readCsv } from '@/lib/catalog/parse';
import { isPluginHybrid, maybePluginHybrid } from '@/lib/catalog/plugin';

const is = (marca: string, modelo: string) => isPluginHybrid({ marca, modelo });

it('reconoce híbridos enchufables por marca y nombre', () => {
  expect(is('Toyota', 'RAV4 2.5 PHEV AWD')).toBe(true);
  expect(is('Changan', 'Deepal S05 REEV')).toBe(true);
  expect(is('BYD', 'Song Pro DM-i GL')).toBe(true);
  expect(is('Geely', 'EX5 EM-i 30Kw')).toBe(true);
  expect(is('Soueast', 'S06 DM')).toBe(true);
  expect(is('Jeep', 'Jeep Wrangler Sahara 4XE')).toBe(true);
  expect(is('Porsche', 'Cayenne E-Hybrid E3')).toBe(true);
  expect(is('Cupra', 'Formentor 1.4 AT E-Hybrid 245 CV')).toBe(true);
  expect(is('Audi', 'Q5 50 TFSI e')).toBe(true);
  expect(is('BMW', 'X5 xDrive45e')).toBe(true);
  expect(is('BMW', '330e Sedan')).toBe(true);
  expect(is('M. Benz', 'GLC 300e 4Matic')).toBe(true);
  expect(is('Volvo', 'XC90 T8 AWD Recharge Plus')).toBe(true);
});

it('no confunde cajas, códigos ni híbridos comunes', () => {
  expect(is('Jac', 'T8 PRO 2.0 MT 4x4')).toBe(false);
  expect(is('Peugeot', '3008 Puretech 180 EAT8')).toBe(false);
  expect(is('Hyundai', 'Santa Fe DM 2,4 Lts. DOHC')).toBe(false);
  expect(is('Jeep', 'Jeep Avenger Altitude 1.2T E-Hybrid')).toBe(false);
  expect(is('Haval', 'H6 HEV 1.5 Turbo DHT 4x2')).toBe(false);
  expect(is('BMW', 'ActiveHybrid 7 4,4 Lts. DOHC Sedan 4P.')).toBe(false);
  expect(is('Toyota', 'FT86 2,0 Lts. DOHC Coupe')).toBe(false);
  expect(is('Ram', 'RAM 1500 Laramie 3.0 AT8')).toBe(false);
});

it('propone como dudosos los híbridos no confirmados', () => {
  expect(maybePluginHybrid({ marca: 'Jaecoo', modelo: 'J7 SHS 1.5' })).toBe(true);
  expect(maybePluginHybrid({ marca: 'Jac', modelo: 'T8 PRO 2.0' })).toBe(false);
});

it('genera la lista de siembra desde el archivo real', () => {
  const { vehicles } = parseSiiRows(readCsv(readFileSync('VehiculosHomologados.csv', 'latin1')));
  const marked = vehicles.filter((v) => isPluginHybrid(v) && v.tipoLey !== 'Electrico');
  expect(marked.length).toBeGreaterThan(200);
  expect(marked.some((v) => v.cit === 'CN10637E60826S00-7')).toBe(true);
});
