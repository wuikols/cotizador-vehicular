import PageTitle from '@/components/PageTitle';
import { requireAdmin } from '@/lib/supabase/server';
import LiveBoard from './LiveBoard';

export default async function LivePage() {
  await requireAdmin();
  return (
    <>
      <PageTitle title="En vivo" />
      <main className="view admin">
        <LiveBoard />
      </main>
    </>
  );
}
