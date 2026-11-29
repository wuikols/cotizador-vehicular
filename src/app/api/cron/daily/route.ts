import { NextResponse, type NextRequest } from 'next/server';
import { runDaily } from '@/lib/data/daily';
import { serviceClient } from '@/lib/supabase/service';

export const dynamic = 'force-dynamic';

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get('authorization') !== `Bearer ${secret}`) {
    return NextResponse.json({ error: 'No autorizado' }, { status: 401 });
  }
  await runDaily(serviceClient());
  return NextResponse.json({ ok: true });
}
