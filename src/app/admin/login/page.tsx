import { redirect } from 'next/navigation';
import { getAdmin } from '@/lib/supabase/server';
import LoginForm from './LoginForm';

export const dynamic = 'force-dynamic';

export default async function LoginPage() {
  if (await getAdmin()) redirect('/admin/parametros');
  return <LoginForm />;
}
