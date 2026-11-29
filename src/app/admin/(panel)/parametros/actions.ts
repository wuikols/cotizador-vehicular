'use server';

import { revalidatePath } from 'next/cache';
import { parseParams } from '@/lib/admin/params';
import { getAdmin } from '@/lib/supabase/server';

export interface FormState {
  error?: string;
  saved?: boolean;
}

const EXPIRED = 'Tu sesión terminó. Vuelve a ingresar.';

export async function saveParams(_previous: FormState, form: FormData): Promise<FormState> {
  const admin = await getAdmin();
  if (!admin) return { error: EXPIRED };
  const parsed = parseParams(form);
  if ('error' in parsed) return parsed;
  const p = parsed.params;
  const { data, error } = await admin.supabase
    .from('parametros')
    .update({
      inscripcion: p.inscripcion,
      soap_auto: p.soapAuto,
      soap_camioneta: p.soapCamioneta,
      soap_furgon: p.soapFurgon,
      tag: p.tag,
      gastos_adm: p.gastosAdm,
      actualizado_en: new Date().toISOString(),
    })
    .eq('id', 1)
    .select('id');
  if (error || !data?.length) return { error: 'No se pudo guardar. Inténtalo de nuevo.' };
  revalidatePath('/admin/parametros');
  return { saved: true };
}

/** Corrige a mano la UTM de un mes cuando la consulta automática dejó un aviso. */
export async function fixUtm(form: FormData): Promise<void> {
  const admin = await getAdmin();
  if (!admin) return;
  const mes = String(form.get('mes') ?? '');
  const valor = Number(String(form.get('valor') ?? '').replace(/\./g, ''));
  if (!/^\d{4}-(0[1-9]|1[0-2])$/.test(mes) || !Number.isInteger(valor) || valor < 1000 || valor > 1_000_000) return;
  const { error } = await admin.supabase
    .from('utm')
    .upsert({ mes, valor, fuente: 'administrador', actualizado_en: new Date().toISOString() });
  if (!error) await admin.supabase.from('avisos').update({ resuelto: true }).eq('mes', mes);
  revalidatePath('/admin/parametros');
}
