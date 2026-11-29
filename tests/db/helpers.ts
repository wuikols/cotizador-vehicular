/** Utilidades contra el Supabase local (`npx supabase start`). */
import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';

const env = Object.fromEntries(
  readFileSync('.env.local', 'utf8')
    .split('\n')
    .filter((line) => line.includes('='))
    .map((line) => [line.slice(0, line.indexOf('=')), line.slice(line.indexOf('=') + 1).trim()]),
);

export const URL = env.NEXT_PUBLIC_SUPABASE_URL;
if (!/127\.0\.0\.1|localhost/.test(URL)) throw new Error('Las pruebas de base solo corren contra Supabase local');
export const ANON_KEY = env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

const options = { auth: { persistSession: false, autoRefreshToken: false } };

export const anonClient = () => createClient(URL, ANON_KEY, options);
export const serviceClient = () => createClient(URL, env.SUPABASE_SERVICE_ROLE_KEY, options);

export const TEST_PASSWORD = 'clave-de-prueba-123';

/** Crea (si falta) un usuario de prueba y devuelve un cliente con su sesión. */
export async function signedIn(email: string, admin: boolean): Promise<SupabaseClient> {
  const service = serviceClient();
  const { data: list } = await service.auth.admin.listUsers();
  let user = list.users.find((u) => u.email === email);
  if (!user) {
    const { data, error } = await service.auth.admin.createUser({ email, password: TEST_PASSWORD, email_confirm: true });
    if (error) throw error;
    user = data.user;
  }
  if (admin) await service.from('admins').upsert({ user_id: user.id });
  const client = anonClient();
  const { error } = await client.auth.signInWithPassword({ email, password: TEST_PASSWORD });
  if (error) throw error;
  return client;
}
