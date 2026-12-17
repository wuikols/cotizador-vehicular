import { NextResponse, type NextRequest } from 'next/server';
import { clientIp } from '@/lib/external/location';
import { parseHelp, sniffImage } from '@/lib/help';
import { createLimiter } from '@/lib/limiter';
import { serviceClient } from '@/lib/supabase/service';

export const dynamic = 'force-dynamic';

const MAX_BODY = 16_384;
const MAX_UPLOAD = 2_400_000;
const MAX_IMAGE = 2_097_152;
const MAX_PER_DAY = 200;
/** Tope aparte para que el spam no llene el almacenamiento. */
const MAX_IMAGES_PER_DAY = 30;
const allow = createLimiter(5, 600_000);

const empty = (status: number) => new NextResponse(null, { status });

/** Recibe los mensajes del botón de ayuda. La IP solo sirve para limitar envíos y no se guarda. */
export async function POST(request: NextRequest) {
  let body: unknown;
  let file: File | null = null;
  if (request.headers.get('content-type')?.startsWith('multipart/form-data')) {
    if (Number(request.headers.get('content-length') ?? 0) > MAX_UPLOAD) return empty(413);
    try {
      const form = await request.formData();
      const attached = form.get('imagen');
      if (attached instanceof File && attached.size) file = attached;
      body = Object.fromEntries(form);
    } catch {
      return empty(400);
    }
  } else {
    const text = await request.text();
    if (text.length > MAX_BODY) return empty(413);
    try {
      body = JSON.parse(text);
    } catch {
      return empty(400);
    }
  }
  let image: { bytes: Uint8Array; ext: string; type: string } | null = null;
  if (file) {
    if (file.size > MAX_IMAGE) return empty(413);
    const bytes = new Uint8Array(await file.arrayBuffer());
    const kind = sniffImage(bytes);
    if (!kind) return empty(400);
    image = { bytes, ...kind };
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
    const imagen = image ? `${crypto.randomUUID()}.${image.ext}` : null;
    const { data: row, error } = await db.from('mensajes').insert({ ...message, imagen }).select('id').single();
    if (error) return empty(503);
    if (image && imagen) {
      const discard = () => db.from('mensajes').delete().eq('id', row.id);
      // El cupo se cuenta con la fila ya reservada: así las solicitudes simultáneas no lo sobrepasan.
      const { count: images, error: imagesError } = await db.from('mensajes').select('*', { count: 'exact', head: true }).gte('creado_en', since).not('imagen', 'is', null);
      if (imagesError || (images ?? 0) > MAX_IMAGES_PER_DAY) {
        await discard();
        return empty(imagesError ? 503 : 429);
      }
      const { error: uploadError } = await db.storage.from('ayuda').upload(imagen, image.bytes, { contentType: image.type });
      if (uploadError) {
        await discard();
        return empty(503);
      }
    }
  } catch {
    return empty(503);
  }
  return empty(204);
}
