import { NextResponse, type NextRequest } from 'next/server';
import { clientIp } from '@/lib/external/location';
import { parseHelp } from '@/lib/help';
import { createLimiter } from '@/lib/limiter';
import { serviceClient } from '@/lib/supabase/service';

export const dynamic = 'force-dynamic';

const MAX_BODY = 16_384;
const MAX_PER_DAY = 200;
const allow = createLimiter(5, 600_000);

const empty = (status: number) => new NextResponse(null, { status });

/** Recibe los mensajes del botón de ayuda. La IP solo sirve para limitar envíos y no se guarda. */
export async function POST(request: NextRequest) {
  const text = await request.text();
  if (text.length > MAX_BODY) return empty(413);
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return empty(400);
  }
  const message = parseHelp(body);
  if (!message) return empty(400);
  if (!allow(clientIp(request.headers))) return empty(429);
  try {
    const db = serviceClient();
    const since = new Date(Date.now() - 86_400_000).toISOString();
    const { count, error: countError } = await db.from('mensajes').select('*', { count: 'exact', head: true }).gte('creado_en', since);
    if (countError) return empty(503);
    if ((count ?? 0) >= MAX_PER_DAY) return empty(429);
    const { error } = await db.from('mensajes').insert(message);
    if (error) return empty(503);
  } catch {
    return empty(503);
  }
  return empty(204);
}
