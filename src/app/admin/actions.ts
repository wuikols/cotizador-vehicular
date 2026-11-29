'use server';

import { redirect } from 'next/navigation';
import { loginEmail } from '@/lib/admin/login';
import { serverClient } from '@/lib/supabase/server';

export async function login(_previous: { error?: string }, form: FormData): Promise<{ error?: string }> {
  const supabase = await serverClient();
  const { error } = await supabase.auth.signInWithPassword({
    email: loginEmail(String(form.get('email') ?? '')),
    password: String(form.get('password') ?? ''),
  });
  // El mismo mensaje para cuenta inexistente, clave errada o cuenta sin permiso.
  const failed = { error: 'Usuario o clave incorrectos' };
  if (error) return failed;
  const { data: isAdmin } = await supabase.rpc('is_admin');
  if (!isAdmin) {
    await supabase.auth.signOut();
    return failed;
  }
  redirect('/admin/parametros');
}

export async function logout() {
  const supabase = await serverClient();
  await supabase.auth.signOut();
  redirect('/');
}
