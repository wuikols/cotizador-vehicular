import { createClient } from '@supabase/supabase-js';

/** Cliente sin sesión, solo para lecturas públicas desde el servidor. */
export function publicClient() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
