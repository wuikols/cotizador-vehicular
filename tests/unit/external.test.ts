import { expect, it } from 'vitest';
import { fetchIndicators, isAnomalous } from '@/lib/external/indicators';
import { fetchLocation } from '@/lib/external/location';

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status });
const fake = (handler: (url: string) => Response | Promise<Response>) => (async (url: string | URL | Request) => handler(String(url))) as typeof fetch;

const boostr = json.bind(null, {
  status: 'success',
  data: { uf: { date: '2026-11-28', value: 41426.11 }, utm: { date: '2026-11-01', value: 72440 }, dolar: { date: '2026-11-27', value: 1037.91 }, ipc: { date: '2026-10-01', value: 0.5 } },
});

it('lee los indicadores de Boostr', async () => {
  const r = await fetchIndicators(fake(() => boostr()));
  expect(r.utm).toEqual({ mes: '2026-11', valor: 72440 });
  expect(r.uf).toEqual({ valor: 41426.11, fecha: '2026-11-28' });
  expect(r.ipc?.valor).toBe(0.5);
});

it('usa el respaldo para la UTM cuando Boostr limita las consultas', async () => {
  const r = await fetchIndicators(
    fake((url) => (url.includes('boostr') ? json({}, 429) : json({ serie: [{ fecha: '2026-11-01T03:00:00.000Z', valor: 72440 }] }))),
  );
  expect(r.utm).toEqual({ mes: '2026-11', valor: 72440 });
  expect(r.uf).toBeUndefined();
});

it('no inventa valores si todo falla o responde raro', async () => {
  expect(await fetchIndicators(fake(() => new Response('<html>', { status: 200 })))).toEqual({});
  expect(await fetchIndicators(fake(() => { throw new Error('sin red'); }))).toEqual({});
  expect(await fetchIndicators(fake(() => json({ status: 'success', data: { utm: { date: 'x', value: 'nada' } }, serie: [] })))).toEqual({});
});

it('detecta valores anómalos de UTM', () => {
  expect(isAnomalous(72440, 724.4)).toBe(true);
  expect(isAnomalous(72440, 0)).toBe(true);
  expect(isAnomalous(72440, 72802)).toBe(false);
  expect(isAnomalous(undefined, 72440)).toBe(false);
});

it('ubica una IP pública y calla ante cualquier problema', async () => {
  const ok = fake(() => json({ status: 'success', data: { city: 'Santiago', regionName: 'Región Metropolitana' } }));
  expect(await fetchLocation('190.20.30.40', ok)).toEqual({ ciudad: 'Santiago', region: 'Región Metropolitana' });
  expect(await fetchLocation('190.20.30.40', fake(() => json({}, 429)))).toBeNull();
  expect(await fetchLocation('190.20.30.40', fake(() => new Response('<html>')))).toBeNull();
  let calls = 0;
  const spy = fake(() => { calls++; return json({}); });
  for (const ip of ['127.0.0.1', '10.0.0.1', '192.168.1.5', '', '../admin', '::1']) {
    expect(await fetchLocation(ip, spy)).toBeNull();
  }
  expect(calls).toBe(0);
});
