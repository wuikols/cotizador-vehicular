import type { SupabaseClient } from '@supabase/supabase-js';
import type { Vehicle } from '@/lib/calc/types';
import { publicClient } from '@/lib/supabase/public';
import { paginate } from './paginate';

interface Row {
  cit: string;
  marca: string;
  tipo: string;
  modelo: string;
  tipo_ley: string;
  carga_kg: number | null;
  asientos: number | null;
  nox: number | null;
  rendimiento: number | null;
  vigencia: string | null;
}

export async function getCatalogVersion(client: SupabaseClient = publicClient()): Promise<number> {
  const { data, error } = await client.from('parametros').select('catalogo_version').eq('id', 1).single();
  if (error) throw new Error(error.message);
  return data.catalogo_version;
}

export async function getCatalog(client: SupabaseClient = publicClient()): Promise<Vehicle[]> {
  const rows = await paginate<Row>((from, to) =>
    client.from('vehiculos').select('*').order('marca').order('modelo').order('cit').range(from, to),
  );
  return rows.map((r) => ({
    cit: r.cit,
    marca: r.marca,
    tipo: r.tipo,
    modelo: r.modelo,
    tipoLey: r.tipo_ley,
    cargaKg: r.carga_kg,
    asientos: r.asientos,
    nox: r.nox,
    rendimiento: r.rendimiento,
    vigencia: r.vigencia,
  }));
}
