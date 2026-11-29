'use server';

import { summarize, type ActivityRow, type LiveSummary } from '@/lib/activity';
import { santiagoDay } from '@/lib/data/activity';
import { paginate } from '@/lib/data/paginate';
import { getAdmin } from '@/lib/supabase/server';

export async function getLive(): Promise<LiveSummary | null> {
  const admin = await getAdmin();
  if (!admin) return null;
  const now = new Date();
  type Row = Omit<ActivityRow, 'vehiculo'>;
  const rows = await paginate<Row>((from, to) =>
    admin.supabase
      .from('actividad')
      .select('sesion, cit, precio, ciudad, visto_en')
      .eq('dia', santiagoDay(now))
      .order('sesion')
      .order('cit')
      .range(from, to),
  );
  const cits = [...new Set(rows.map((r) => r.cit).filter(Boolean))].slice(0, 300);
  const { data } = cits.length
    ? await admin.supabase.from('vehiculos').select('cit, marca, modelo').in('cit', cits)
    : { data: [] };
  const names = new Map((data ?? []).map((v) => [v.cit, `${v.marca} ${v.modelo}`]));
  return summarize(rows.map((r) => ({ ...r, vehiculo: names.get(r.cit) ?? null })), now);
}
