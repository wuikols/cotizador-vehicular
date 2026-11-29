import { NextResponse, type NextRequest } from 'next/server';
import { serverClient } from '@/lib/supabase/server';

/**
 * Cierra la sesión. Es una ruta fija y no una acción de servidor: así "Salir" funciona
 * aunque la pestaña sea anterior a la última publicación.
 */
export async function POST(request: NextRequest) {
  const supabase = await serverClient();
  await supabase.auth.signOut();
  return NextResponse.redirect(new URL('/', request.url), 303);
}
