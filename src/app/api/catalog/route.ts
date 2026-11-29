import { NextResponse, type NextRequest } from 'next/server';
import { getCatalog, getCatalogVersion } from '@/lib/data/catalog';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  try {
    const version = await getCatalogVersion();
    const vehicles = await getCatalog();
    // La CDN solo guarda la respuesta si la dirección pide justo la versión vigente:
    // una carga nueva cambia la dirección y nunca se entregan datos antiguos.
    const current =
      request.nextUrl.searchParams.get('v') === String(version) && (await getCatalogVersion()) === version;
    return NextResponse.json(vehicles, {
      headers: { 'Cache-Control': current ? 'public, max-age=0, s-maxage=31536000' : 'no-store' },
    });
  } catch {
    return NextResponse.json({ error: 'No se pudo leer el catálogo' }, { status: 503 });
  }
}
