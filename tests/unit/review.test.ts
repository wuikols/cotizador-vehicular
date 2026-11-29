// Casos hallados en la revisión final de la rama.
import { expect, it } from 'vitest';
import { buildQuote, type QuoteInput } from '@/lib/calc/quote';
import { greenTax } from '@/lib/calc/taxes';
import { fetchIndicators } from '@/lib/external/indicators';
import { UTM_2026, baleno } from './fixtures';

const completo: QuoteInput = {
  vehicle: baleno, precio: 18990000, mes: '2026-11', utm: UTM_2026,
  enchufable: false, activoFijo: false, exentoEspecial: false,
  gastos: { inscripcion: 89560, soap: 8790, tag: 15000, gastosAdm: 50000 },
};

it('no muestra un total cuando falta un impuesto', () => {
  expect(buildQuote({ ...completo, vehicle: { ...baleno, nox: 0, rendimiento: 0 } }).total).toBeNull();
  // Enero 2027: el permiso usa noviembre, pero el impuesto verde no tiene UTM.
  expect(buildQuote({ ...completo, mes: '2027-01' }).total).toBeNull();
  expect(buildQuote({ ...completo, mes: '2027-05' }).total).toBeNull();
});

it('redondea hacia arriba los empates exactos del impuesto verde', () => {
  const tax = (rendimiento: number, precio: number) =>
    greenTax({ ...baleno, rendimiento, nox: 0 }, { precio, mes: '2026-11', utm: UTM_2026 });
  expect(tax(14, 6_700_000)).toMatchObject({ utmAmount: 1.01 }); // 1,005 UTM
  expect(tax(10, 15_500_000)).toMatchObject({ utmAmount: 3.26 }); // 3,255 UTM
});

it('si Boostr sigue en el mes anterior, consulta el respaldo', async () => {
  const answer = (body: unknown) => new Response(JSON.stringify(body));
  const fake = (async (url: string | URL | Request) =>
    String(url).includes('boostr')
      ? answer({ data: { utm: { date: '2026-11-01', value: 72440 } } })
      : answer({ serie: [{ fecha: '2026-12-01T03:00:00.000Z', valor: 72802 }] })) as typeof fetch;
  const r = await fetchIndicators(fake, new Date('2026-12-02T12:00:00Z'));
  expect(r.utm).toEqual({ mes: '2026-12', valor: 72802 });
});
