import { createClient } from '@supabase/supabase-js';

/** Cliente con la clave de servicio. Solo para rutas del servidor: se salta los permisos. */
export function serviceClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (typeof window !== 'undefined' || !key) throw new Error('Clave de servicio no disponible');
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
