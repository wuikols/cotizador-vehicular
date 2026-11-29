import { NextResponse, type NextRequest } from 'next/server';
import { parseBeat } from '@/lib/activity';
import { recordBeat } from '@/lib/data/activity';
import { clientIp } from '@/lib/external/location';
import { serviceClient } from '@/lib/supabase/service';

export const dynamic = 'force-dynamic';

const MAX_BODY = 1024;

export async function POST(request: NextRequest) {
  const text = await request.text();
  if (text.length > MAX_BODY) return new NextResponse(null, { status: 413 });
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    return new NextResponse(null, { status: 400 });
  }
  const beat = parseBeat(body);
  if (!beat) return new NextResponse(null, { status: 400 });
  try {
    await recordBeat(serviceClient(), beat, clientIp(request.headers));
  } catch {
    return new NextResponse(null, { status: 503 });
  }
  return new NextResponse(null, { status: 204 });
}
