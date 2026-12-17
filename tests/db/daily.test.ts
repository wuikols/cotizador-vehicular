import { beforeEach, expect, it } from 'vitest';
import { runDaily } from '@/lib/data/daily';
import { serviceClient } from './helpers';

const db = serviceClient();
const now = new Date('2027-01-05T12:00:00Z');
const month = async (mes: string) => (await db.from('utm').select('valor, fuente').eq('mes', mes).maybeSingle()).data;
const openNotices = async () => (await db.from('avisos').select().eq('resuelto', false)).data ?? [];
const withUtm = (value: number) => async () => ({ utm: { mes: '2027-01', valor: value }, uf: { valor: 41000, fecha: '2027-01-05' } });

beforeEach(async () => {
  await db.from('utm').delete().eq('mes', '2027-01');
  await db.from('avisos').delete().gt('id', 0);
  await db.from('actividad').delete().gte('dia', '2000-01-01');
});

it('guarda la UTM nueva y los indicadores, y borra la actividad antigua', async () => {
  await db.from('actividad').insert([
    { dia: '2027-01-04', sesion: '11111111-1111-4111-8111-111111111111' },
    { dia: '2027-01-05', sesion: '11111111-1111-4111-8111-111111111111' },
  ]);
  await runDaily(db, now, withUtm(73000));
  expect(await month('2027-01')).toEqual({ valor: 73000, fuente: 'automática' });
  expect((await db.from('indicadores').select().eq('codigo', 'uf')).data?.[0].valor).toBe(41000);
  expect((await db.from('actividad').select()).data).toHaveLength(1);
  expect(await openNotices()).toHaveLength(0);
  await db.from('indicadores').delete().eq('codigo', 'uf');
});

it('ante un valor anómalo no lo guarda y avisa una sola vez', async () => {
  await runDaily(db, now, withUtm(730));
  await runDaily(db, now, withUtm(730));
  expect(await month('2027-01')).toBeNull();
  expect(await openNotices()).toHaveLength(1);
  await db.from('indicadores').delete().eq('codigo', 'uf');
});

it('si la consulta falla avisa y conserva lo anterior; no pisa una corrección manual', async () => {
  await runDaily(db, now, async () => ({}));
  expect((await openNotices())[0].mes).toBe('2027-01');
  await db.from('utm').upsert({ mes: '2027-01', valor: 73100, fuente: 'administrador' });
  await runDaily(db, now, withUtm(73000));
  expect(await month('2027-01')).toEqual({ valor: 73100, fuente: 'administrador' });
  await db.from('indicadores').delete().eq('codigo', 'uf');
});

it('guarda también la UTM del mes siguiente cuando ya está publicada, y no avisa si aún no lo está', async () => {
  await db.from('utm').delete().eq('mes', '2027-02');
  await runDaily(db, now, withUtm(73000));
  expect(await month('2027-02')).toBeNull();
  expect(await openNotices()).toHaveLength(0);
  await runDaily(db, now, async () => ({ utm: { mes: '2027-01', valor: 73000 }, utmSiguiente: { mes: '2027-02', valor: 73400 } }));
  expect(await month('2027-02')).toEqual({ valor: 73400, fuente: 'automática' });
  await db.from('utm').delete().eq('mes', '2027-02');
  await db.from('indicadores').delete().eq('codigo', 'uf');
});
