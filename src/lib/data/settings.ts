import type { SupabaseClient } from '@supabase/supabase-js';
import type { Params, UtmTable } from '@/lib/calc/types';
import { publicClient } from '@/lib/supabase/public';

export interface Indicator {
  valor: number;
  fecha: string;
}

export interface Settings {
  params: Params;
  paramsUpdatedAt: string;
  utm: UtmTable;
  catalogVersion: number;
  indicadores: Record<string, Indicator>;
}

export async function getSettings(client: SupabaseClient = publicClient()): Promise<Settings> {
  const [params, utm, indicators] = await Promise.all([
    client.from('parametros').select('*').eq('id', 1).single(),
    client.from('utm').select('mes, valor').order('mes'),
    client.from('indicadores').select('codigo, valor, fecha'),
  ]);
  for (const result of [params, utm, indicators]) {
    if (result.error) throw new Error(result.error.message);
  }
  const p = params.data!;
  return {
    params: {
      inscripcion: p.inscripcion,
      soapAuto: p.soap_auto,
      soapCamioneta: p.soap_camioneta,
      soapFurgon: p.soap_furgon,
      tag: p.tag,
      gastosAdm: p.gastos_adm,
    },
    paramsUpdatedAt: p.actualizado_en,
    utm: Object.fromEntries(utm.data!.map((u) => [u.mes, u.valor])),
    catalogVersion: p.catalogo_version,
    indicadores: Object.fromEntries(indicators.data!.map((i) => [i.codigo, { valor: Number(i.valor), fecha: i.fecha }])),
  };
}
