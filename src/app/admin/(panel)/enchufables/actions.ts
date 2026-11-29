'use server';

import { getAdmin } from '@/lib/supabase/server';

export async function setPlugin(cit: string, value: boolean): Promise<{ error?: string }> {
  const admin = await getAdmin();
  if (!admin) return { error: 'Tu sesión terminó. Vuelve a ingresar.' };
  if (typeof cit !== 'string' || !cit || cit.length > 40) return { error: 'Vehículo no válido' };
  const table = admin.supabase.from('enchufables');
  const { error } = value ? await table.upsert({ cit }) : await table.delete().eq('cit', cit);
  return error ? { error: 'No se pudo guardar la marca' } : {};
}
