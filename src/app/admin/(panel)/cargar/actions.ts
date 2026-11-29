'use server';

import { revalidatePath } from 'next/cache';
import { diffCatalog, type CatalogDiff } from '@/lib/catalog/diff';
import { readSiiFile } from '@/lib/catalog/file';
import type { RowError } from '@/lib/catalog/parse';
import { isPluginHybrid } from '@/lib/catalog/plugin';
import { getCatalog } from '@/lib/data/catalog';
import { getAdmin } from '@/lib/supabase/server';

const EXPIRED = 'Tu sesión terminó. Vuelve a ingresar.';

export type Preview = { total: number; resumen: CatalogDiff; errors: RowError[] } | { error: string };
export type Applied = { total: number } | { error: string };

async function parse(form: FormData) {
  const file = form.get('file');
  if (!(file instanceof File) || file.size === 0) throw new Error('Elige un archivo');
  return { file, ...(await readSiiFile(file)) };
}

export async function previewImport(form: FormData): Promise<Preview> {
  const admin = await getAdmin();
  if (!admin) return { error: EXPIRED };
  try {
    const { vehicles, errors } = await parse(form);
    const current = await getCatalog(admin.supabase);
    return { total: vehicles.length, resumen: diffCatalog(current, vehicles), errors: errors.slice(0, 200) };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'No se pudo leer el archivo' };
  }
}

export async function applyImport(form: FormData, confirmed: boolean): Promise<Applied> {
  const admin = await getAdmin();
  if (!admin) return { error: EXPIRED };
  try {
    const { file, vehicles, errors } = await parse(form);
    // Se vuelve a comparar aquí: la confirmación no depende solo de la pantalla.
    const current = await getCatalog(admin.supabase);
    if (diffCatalog(current, vehicles).sospechoso && !confirmed) {
      return { error: 'El archivo parece incompleto. Confirma que quieres reemplazar el catálogo.' };
    }
    const { data, error } = await admin.supabase.rpc('replace_catalog', {
      rows: vehicles,
      archivo: file.name.slice(0, 200),
      rechazadas: errors.length,
      enchufables_iniciales: vehicles.filter(isPluginHybrid).map((v) => v.cit),
    });
    if (error) return { error: 'No se pudo guardar. El catálogo anterior sigue igual.' };
    revalidatePath('/admin/cargar');
    return { total: data as number };
  } catch (error) {
    return { error: error instanceof Error ? error.message : 'No se pudo cargar el archivo' };
  }
}
