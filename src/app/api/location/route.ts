import { NextResponse, type NextRequest } from 'next/server';
import { clientIp, fetchLocation } from '@/lib/external/location';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const ubicacion = await fetchLocation(clientIp(request.headers));
  return NextResponse.json({ ubicacion }, { headers: { 'Cache-Control': 'private, max-age=3600' } });
}
