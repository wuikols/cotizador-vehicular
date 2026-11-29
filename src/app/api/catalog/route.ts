import { NextResponse } from 'next/server';
import { getCatalog } from '@/lib/data/catalog';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    // La CDN guarda el catálogo un minuto: supera el límite de la caché de datos de Next.
    return NextResponse.json(await getCatalog(), {
      headers: { 'Cache-Control': 'public, max-age=0, s-maxage=60, stale-while-revalidate=600' },
    });
  } catch {
    return NextResponse.json({ error: 'No se pudo leer el catálogo' }, { status: 503 });
  }
}
