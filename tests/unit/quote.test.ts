import { expect, it } from 'vitest';
import { buildQuote, type QuoteInput } from '@/lib/calc/quote';
import { UTM_2026, baleno } from './fixtures';

const completo: QuoteInput = {
  vehicle: baleno, precio: 18990000, mes: '2026-11', utm: UTM_2026,
  enchufable: false, activoFijo: false, exentoEspecial: false,
  gastos: { inscripcion: 89560, soap: 8790, tag: 15000, gastosAdm: 50000 },
};

it('suma precio, impuestos y gastos', () => {
  const q = buildQuote(completo);
  expect(q.faltan).toEqual([]);
  expect(q.neto).toBe(15957983);
  expect(q.iv).toMatchObject({ status: 'ok', clp: 239776 });
  if (q.permiso?.status !== 'ok') throw new Error('sin permiso');
  expect(q.gastosTotal).toBe(239776 + q.permiso.clp + 163350);
  expect(q.total).toBe(18990000 + q.gastosTotal);
});

it('rebaja el permiso de enchufables y eléctricos', () => {
  expect(buildQuote({ ...completo, enchufable: true }).permiso).toMatchObject({ factor: 0.25 });
  expect(buildQuote({ ...completo, vehicle: { ...baleno, tipoLey: 'Electrico' } }).permiso).toMatchObject({ factor: 0.25 });
});

it('indica lo que falta y no inventa un total', () => {
  const vacio = buildQuote({ ...completo, vehicle: null, precio: 0 });
  expect(vacio.faltan).toEqual(['elegir el vehículo', 'el precio ofrecido']);
  expect(vacio.total).toBe(0);
  expect(buildQuote({ ...completo, vehicle: { ...baleno, nox: 0, rendimiento: 0 } }).faltan)
    .toEqual(['datos del vehículo para el impuesto verde (avisa al administrador)']);
  expect(buildQuote({ ...completo, mes: '2027-05' }).faltan).toEqual(['la UTM del mes']);
  expect(buildQuote({ ...completo, gastos: { ...completo.gastos, soap: null } }).faltan).toEqual(['el SOAP']);
});
