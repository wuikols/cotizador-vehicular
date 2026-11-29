import type { SupabaseClient } from '@supabase/supabase-js';
import { beforeAll, expect, it } from 'vitest';
import { getCatalog } from '@/lib/data/catalog';
import { getSettings } from '@/lib/data/settings';
import { baleno } from '../unit/fixtures';
import { anonClient, serviceClient, signedIn } from './helpers';

const rows = (n: number) => Array.from({ length: n }, (_, i) => ({ ...baleno, cit: `T${String(i).padStart(5, '0')}` }));
const load = (client: SupabaseClient, data: unknown[], enchufables: string[] = []) =>
  client.rpc('replace_catalog', { rows: data, archivo: 'prueba.csv', rechazadas: 0, enchufables_iniciales: enchufables });

let admin: SupabaseClient;
let other: SupabaseClient;

beforeAll(async () => {
  admin = await signedIn('admin@prueba.test', true);
  other = await signedIn('otro@prueba.test', false);
  await serviceClient().from('enchufables').delete().neq('cit', '');
});

it('un visitante lee pero no escribe', async () => {
  const anon = anonClient();
  expect((await anon.from('vehiculos').select().limit(1)).error).toBeNull();
  const update = await anon.from('parametros').update({ tag: 1 }).eq('id', 1).select();
  expect(update.data ?? []).toHaveLength(0);
  expect((await anon.from('actividad').select()).data ?? []).toHaveLength(0);
  expect((await anon.from('admins').select()).data ?? []).toHaveLength(0);
});

it('solo el administrador carga vehículos', async () => {
  expect((await load(anonClient(), rows(1))).error).not.toBeNull();
  expect((await load(other, rows(1))).error).not.toBeNull();
  expect((await other.from('parametros').update({ tag: 1 }).eq('id', 1).select()).data ?? []).toHaveLength(0);
});

it('llegan todas las filas aunque superen el límite de 1.000', async () => {
  expect((await load(admin, rows(2500), ['T00001'])).error).toBeNull();
  expect(await getCatalog(anonClient())).toHaveLength(2500);
});

it('una fila inválida aborta toda la carga', async () => {
  const result = await load(admin, [baleno, { ...baleno, cit: '' }]);
  expect(result.error).not.toBeNull();
  expect(await getCatalog(anonClient())).toHaveLength(2500);
  expect((await load(admin, [])).error).not.toBeNull();
});

it('conserva las marcas de enchufables en cargas siguientes', async () => {
  expect((await load(admin, rows(3), ['T00002'])).error).toBeNull();
  const settings = await getSettings(anonClient());
  expect(settings.enchufables).toEqual(['T00001']);
  expect(settings.params).toMatchObject({ inscripcion: 89560, soapAuto: 8790, tag: 15000, gastosAdm: 50000 });
  expect(settings.utm['2026-11']).toBe(72440);
});
