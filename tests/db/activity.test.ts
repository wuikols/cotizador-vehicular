import { beforeEach, expect, it } from 'vitest';
import { recordBeat } from '@/lib/data/activity';
import { anonClient, serviceClient } from './helpers';

const db = serviceClient();
const sesion = '33333333-3333-4333-8333-333333333333';
const rows = async () => (await db.from('actividad').select()).data ?? [];
let lookups = 0;
const locate = async () => {
  lookups++;
  return { ciudad: 'Santiago', region: 'RM' };
};
const at = (seconds: number) => new Date(Date.UTC(2026, 10, 28, 15, 0, seconds));

beforeEach(async () => {
  await db.from('actividad').delete().gte('dia', '2000-01-01');
  lookups = 0;
});

it('guarda el latido sin la IP y consulta la ciudad una sola vez', async () => {
  const cit = (await db.from('vehiculos').select('cit').limit(1)).data?.[0]?.cit ?? '';
  await recordBeat(db, { sesion, cit, precio: 100 }, '190.20.30.40', at(0), locate);
  await recordBeat(db, { sesion, cit, precio: 200 }, '190.20.30.40', at(30), locate);
  const saved = await rows();
  expect(saved).toHaveLength(1);
  expect(saved[0]).toMatchObject({ precio: 200, ciudad: 'Santiago', dia: '2026-11-28' });
  expect(JSON.stringify(saved)).not.toContain('190.20.30.40');
  expect(lookups).toBe(1);
});

it('ignora latidos demasiado seguidos y vehículos inexistentes', async () => {
  await recordBeat(db, { sesion, cit: 'NO-EXISTE', precio: 100 }, '', at(0), locate);
  await recordBeat(db, { sesion, cit: '', precio: 999 }, '', at(2), locate);
  expect(await rows()).toMatchObject([{ cit: '', precio: 100 }]);
});

it('un visitante no puede leer la actividad', async () => {
  await recordBeat(db, { sesion, cit: '', precio: null }, '', at(0), locate);
  expect((await anonClient().from('actividad').select()).data ?? []).toHaveLength(0);
});
