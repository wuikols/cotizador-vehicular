import { describe, expect, it } from 'vitest';
import { circulationPermit, greenTax, netPrice, soapFor } from '@/lib/calc/taxes';
import { PARAMS, UTM_2026 as U, baleno, jacPhev, reev } from './fixtures';

const nov = { precio: 20000000, mes: '2026-11', utm: U };

describe('impuesto verde', () => {
  it('coincide con el SII en los casos verificados', () => {
    expect(greenTax(baleno, { ...nov, precio: 18990000 })).toEqual({ status: 'ok', utmAmount: 3.31, clp: 239776 });
    expect(greenTax(baleno, { ...nov, precio: 19990000 })).toMatchObject({ clp: 252091 });
  });

  it('omite el término de rendimiento cuando es 0 (híbridos), como el SII', () => {
    expect(greenTax(reev, nov)).toMatchObject({ utmAmount: 1.05, clp: 76062 });
    expect(greenTax(jacPhev, nov)).toMatchObject({ utmAmount: 2.2, clp: 159368 });
  });

  it('aplica las exenciones', () => {
    const status = (extra: object, o = {}) => greenTax({ ...baleno, ...extra }, { ...nov, ...o }).status;
    expect(status({ tipoLey: 'Electrico' })).toBe('exempt');
    expect(status({ tipoLey: 'Furgon cerrado' })).toBe('exempt');
    expect(status({ tipoLey: 'Camioneta', cargaKg: 2000 })).toBe('exempt');
    expect(status({ tipoLey: 'Transporte de pasajeros', asientos: 11 })).toBe('exempt');
    expect(status({ tipoLey: 'Transporte de pasajeros', asientos: 9 })).toBe('ok');
    expect(status({ tipoLey: 'Camioneta' }, { activoFijo: true })).toBe('exempt');
    expect(status({}, { activoFijo: true })).toBe('ok');
    expect(status({}, { exentoEspecial: true })).toBe('exempt');
  });

  it('nunca entrega $0 cuando faltan datos o UTM', () => {
    expect(greenTax({ ...baleno, tipoLey: '3', nox: 0, rendimiento: 0 }, nov).status).toBe('no-data');
    expect(greenTax({ ...baleno, nox: null, rendimiento: null }, nov).status).toBe('no-data');
    expect(greenTax(baleno, { ...nov, mes: '2027-03' })).toEqual({ status: 'no-utm', mes: '2027-03' });
  });
});

describe('permiso de circulación', () => {
  const base = { mes: '2026-11', utm: U, reducido: false };

  it('se calcula sobre el neto y coincide con Las Condes', () => {
    expect(netPrice(19990000)).toBe(16798319);
    expect(circulationPermit({ ...base, neto: 19990000 })).toMatchObject({ status: 'ok', clp: 81867, meses: 2, utmMes: '2026-09' });
    expect(circulationPermit({ ...base, neto: 16798319 })).toMatchObject({ clp: 62475 });
  });

  it('prorratea bajo media UTM en diciembre, como Las Condes', () => {
    expect(circulationPermit({ ...base, mes: '2026-12', neto: 13016807 })).toMatchObject({ clp: 21719, meses: 1 });
  });

  it('en enero usa la UTM de noviembre del año anterior', () => {
    expect(circulationPermit({ neto: 20000000, mes: '2027-01', utm: { '2026-11': 72440 }, reducido: true }))
      .toMatchObject({ factor: 0.25, meses: 12 });
  });

  it('sube el porcentaje de eléctricos y enchufables según la fecha', () => {
    const at = (mes: string) => circulationPermit({ neto: 20000000, mes, utm: { ...U, '2028-11': 1, '2030-11': 1 }, reducido: true });
    expect(at('2027-02')).toMatchObject({ factor: 0.5 });
    expect(at('2029-01')).toMatchObject({ factor: 0.5 });
    expect(at('2031-01')).toMatchObject({ factor: 0.75 });
  });

  it('respeta el mínimo de media UTM y avisa si falta la UTM', () => {
    expect(circulationPermit({ ...base, mes: '2026-12', neto: 100000 })).toMatchObject({ clp: Math.round((0.5 / 12) * U['2026-10']) });
    expect(circulationPermit({ ...base, neto: 1, mes: '2027-05' })).toEqual({ status: 'no-utm', mes: '2027-03' });
  });
});

it('elige el SOAP según el tipo ley', () => {
  expect(soapFor('Automovil', PARAMS)).toBe(8790);
  expect(soapFor('Camioneta', PARAMS)).toBe(13890);
  expect(soapFor('Furgon cerrado', PARAMS)).toBe(15180);
});
