// Casos hallados en la revisión final de la rama.
import { expect, it } from 'vitest';
import { runDaily } from '@/lib/data/daily';
import { anonClient, serviceClient } from './helpers';

const db = serviceClient();

it('avisa si la UTM recibida es de un mes anterior y falta la del actual', async () => {
  await db.from('utm').delete().eq('mes', '2027-02');
  await db.from('avisos').delete().gt('id', 0);
  await runDaily(db, new Date('2027-02-05T12:00:00Z'), async () => ({ utm: { mes: '2026-12', valor: 72802 } }));
  const { data } = await db.from('avisos').select('mes').eq('resuelto', false);
  expect(data).toEqual([{ mes: '2027-02' }]);
  await db.from('avisos').delete().gt('id', 0);
});

it('un visitante no tiene permiso de escritura, aun sin contar las políticas RLS', async () => {
  const anon = anonClient();
  for (const [table, column] of [['vehiculos', 'cit'], ['utm', 'mes'], ['actividad', 'cit'], ['avisos', 'mensaje']]) {
    const { error } = await anon.from(table).delete().eq(column, 'x');
    expect(error?.message, table).toContain('permission denied');
  }
});
