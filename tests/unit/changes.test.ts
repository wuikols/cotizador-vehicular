import { expect, it } from 'vitest';
import { circulationPermit } from '@/lib/calc/taxes';
import { isElectrified } from '@/lib/catalog/plugin';
import { currentIndicators } from '@/lib/data/indicators';
import { createLimiter } from '@/lib/limiter';

it('el mínimo de media UTM no se rebaja con el porcentaje de eléctricos y enchufables', () => {
  const permit = circulationPermit({ neto: 1_000_000, mes: '2026-11', utm: { '2026-09': 70000 }, reducido: true });
  expect(permit).toMatchObject({ clp: 35000, factor: 0.25 });
});

it('muestra la casilla solo en eléctricos, híbridos, REEV y enchufables', () => {
  const is = (marca: string, modelo: string, tipoLey = 'Automovil') => isElectrified({ marca, modelo, tipoLey });
  expect(is('BYD', 'Dolphin', 'Electrico')).toBe(true);
  expect(is('Toyota', 'RAV4 Hybrid')).toBe(true);
  expect(is('Honda', 'CR-V e:HEV')).toBe(true);
  expect(is('Changan', 'Hunter REEV 4x4', 'Camioneta')).toBe(true);
  expect(is('Nissan', 'X-Trail e-Power 1.5')).toBe(true);
  expect(is('BMW', '330e 2,0 Sedan')).toBe(true);
  expect(is('Suzuki', 'Baleno 1.5 ISG 5MT')).toBe(false); // híbrido suave: no se enchufa
  expect(is('Alfa Romeo', 'Tonale MHEV')).toBe(false);
  expect(is('Hyundai', 'Santa Fe DM 2,4 Lts.')).toBe(false); // DM es el código de la carrocería
  expect(is('Jac', 'T8 PRO 2.0')).toBe(false);
});

it('pide los indicadores si no están guardados y no repite la consulta antes de una hora', async () => {
  let calls = 0;
  const load = async () => {
    calls++;
    return { uf: { valor: 41433, fecha: '2026-11-29' }, dolar: { valor: 1037, fecha: '2026-11-27' }, ipc: { valor: 0.5, fecha: '2026-10-01' } };
  };
  const now = new Date('2026-11-29T12:00:00Z');
  const first = await currentIndicators({}, now, load);
  expect(first.uf?.valor).toBe(41433);
  await currentIndicators({}, new Date(now.getTime() + 60_000), load);
  expect(calls).toBe(1);
  // Si la consulta falla, se conserva lo guardado.
  const stored = { uf: { valor: 40000, fecha: '2026-11-01' } };
  const later = new Date(now.getTime() + 2 * 3_600_000);
  expect(await currentIndicators(stored, later, async () => ({}))).toEqual(stored);
});

it('limita las sesiones nuevas por dirección y se renueva con el tiempo', () => {
  const allow = createLimiter(2, 1000);
  expect([allow('a', 0), allow('a', 1), allow('a', 2), allow('b', 2)]).toEqual([true, true, false, true]);
  expect(allow('a', 1500)).toBe(true);
});
