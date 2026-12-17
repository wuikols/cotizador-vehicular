import type { SupabaseClient } from '@supabase/supabase-js';
import { addMonths, currentMonth, monthLabel } from '@/lib/calc/months';
import type { YearMonth } from '@/lib/calc/types';
import { fetchIndicators, isAnomalous, type Fetched } from '@/lib/external/indicators';

const today = (now: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(now);

async function notify(db: SupabaseClient, mes: YearMonth, mensaje: string) {
  const { data } = await db.from('avisos').select('id').eq('mes', mes).eq('resuelto', false).limit(1);
  if (!data?.length) await db.from('avisos').insert({ mes, mensaje });
}

async function storeUtm(db: SupabaseClient, utm: { mes: YearMonth; valor: number }) {
  const { data } = await db.from('utm').select('mes, valor, fuente').in('mes', [utm.mes, addMonths(utm.mes, -1)]);
  const same = data?.find((u) => u.mes === utm.mes);
  const previous = same ?? data?.find((u) => u.mes !== utm.mes);
  // Lo que corrigió el administrador manda.
  if (same?.fuente === 'administrador') return;
  if (isAnomalous(previous?.valor, utm.valor)) {
    await notify(db, utm.mes, `La UTM recibida para ${monthLabel(utm.mes)} (${utm.valor}) es anómala y no se guardó.`);
    return;
  }
  await db.from('utm').upsert({ ...utm, fuente: 'automática', actualizado_en: new Date().toISOString() });
  await db.from('avisos').update({ resuelto: true }).eq('mes', utm.mes);
}

/** Tarea diaria: UTM e indicadores, y limpieza de la actividad de días anteriores. */
export async function runDaily(
  db: SupabaseClient,
  now = new Date(),
  load: () => Promise<Fetched> = () => fetchIndicators(fetch, now),
) {
  const fetched = await load();
  if (fetched.utm) await storeUtm(db, fetched.utm);
  // Que aún no exista es normal (el SII la publica cerca del día 10): no genera aviso.
  if (fetched.utmSiguiente) await storeUtm(db, fetched.utmSiguiente);
  // Falte porque falló la consulta o porque llegó un mes anterior, el aviso permite corregirla.
  const mes = currentMonth(now);
  const { data: current } = await db.from('utm').select('mes').eq('mes', mes).maybeSingle();
  if (!current) await notify(db, mes, `No se pudo obtener la UTM de ${monthLabel(mes)}. Ingrésala a mano.`);
  for (const codigo of ['uf', 'dolar', 'ipc'] as const) {
    const value = fetched[codigo];
    if (value) await db.from('indicadores').upsert({ codigo, ...value });
  }
  const { error } = await db.from('actividad').delete().lt('dia', today(now));
  if (error) throw new Error(error.message);
}
