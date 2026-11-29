import type { SupabaseClient } from '@supabase/supabase-js';
import type { Beat } from '@/lib/activity';
import { fetchLocation, type Location } from '@/lib/external/location';
import { createLimiter } from '@/lib/limiter';

const MIN_SECONDS = 5;
const MAX_ROWS_PER_SESSION = 200;
const MAX_ROWS_PER_DAY = 5000;
const newSessions = createLimiter(60, 3_600_000);

export const santiagoDay = (now: Date) => new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Santiago' }).format(now);

/** Registra un latido. La IP solo sirve para ubicar la ciudad y no se guarda. */
export async function recordBeat(
  db: SupabaseClient,
  beat: Beat,
  ip: string,
  now = new Date(),
  locate: (ip: string) => Promise<Location | null> = fetchLocation,
  allowNewSession: (ip: string) => boolean = (key) => newSessions(key),
): Promise<void> {
  const dia = santiagoDay(now);
  const { data: mine } = await db.from('actividad').select('cit, ciudad, visto_en').eq('dia', dia).eq('sesion', beat.sesion);
  const rows = mine ?? [];
  if (rows.some((r) => now.getTime() - Date.parse(r.visto_en) < MIN_SECONDS * 1000)) return;
  // Evita llenar la tabla inventando sesiones. Holgado para varios vendedores en una misma red.
  if (!rows.length && ip && !allowNewSession(ip)) return;

  let cit = '';
  if (beat.cit) {
    const { data } = await db.from('vehiculos').select('cit').eq('cit', beat.cit).maybeSingle();
    cit = data?.cit ?? '';
  }
  const known = rows.some((r) => r.cit === cit);
  if (!known) {
    if (rows.length >= MAX_ROWS_PER_SESSION) return;
    const { count } = await db.from('actividad').select('*', { count: 'exact', head: true }).eq('dia', dia);
    if ((count ?? 0) >= MAX_ROWS_PER_DAY) return;
  }

  // La ciudad se consulta una vez por sesión.
  const ciudad = rows.length ? (rows.find((r) => r.ciudad)?.ciudad ?? null) : ((await locate(ip))?.ciudad ?? null);
  const { error } = await db
    .from('actividad')
    .upsert({ dia, sesion: beat.sesion, cit, precio: beat.precio, ciudad, visto_en: now.toISOString() });
  if (error) throw new Error(error.message);
}
