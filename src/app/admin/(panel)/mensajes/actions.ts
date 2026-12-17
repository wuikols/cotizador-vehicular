'use server';

import { getAdmin } from '@/lib/supabase/server';

export interface StoredMessage {
  id: number;
  creado_en: string;
  nombre: string;
  contacto: string;
  mensaje: string;
  resuelto: boolean;
  imagen: string | null;
  /** Enlace temporal a la imagen, solo para la sesión del administrador. */
  imagenUrl: string | null;
}

/** null significa que no hay sesión de administrador. */
export async function getMessages(): Promise<StoredMessage[] | null> {
  const admin = await getAdmin();
  if (!admin) return null;
  const { data, error } = await admin.supabase
    .from('mensajes')
    .select('id, creado_en, nombre, contacto, mensaje, resuelto, imagen')
    .order('resuelto')
    .order('id', { ascending: false })
    .limit(300);
  if (error) throw new Error(error.message);
  const paths = data.flatMap((m) => (m.imagen ? [m.imagen as string] : []));
  const urls = new Map<string | null, string>();
  if (paths.length) {
    const { data: signed } = await admin.supabase.storage.from('ayuda').createSignedUrls(paths, 3600);
    for (const item of signed ?? []) if (item.signedUrl) urls.set(item.path, item.signedUrl);
  }
  return data.map((m) => ({ ...m, imagenUrl: urls.get(m.imagen) ?? null }) as StoredMessage);
}

export async function countPending(): Promise<number | null> {
  const admin = await getAdmin();
  if (!admin) return null;
  const { count, error } = await admin.supabase.from('mensajes').select('*', { count: 'exact', head: true }).eq('resuelto', false);
  if (error) throw new Error(error.message);
  return count ?? 0;
}

export async function setResolved(id: number, resuelto: boolean): Promise<boolean> {
  const admin = await getAdmin();
  if (!admin || !Number.isSafeInteger(id) || typeof resuelto !== 'boolean') return false;
  const { data, error } = await admin.supabase.from('mensajes').update({ resuelto }).eq('id', id).select('id');
  return !error && Boolean(data?.length);
}
