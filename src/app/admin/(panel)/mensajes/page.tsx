import PageTitle from '@/components/PageTitle';
import { requireAdmin } from '@/lib/supabase/server';
import MessageList from './MessageList';

export default async function MessagesPage() {
  await requireAdmin();
  return (
    <>
      <PageTitle title="Mensajes" />
      <main className="view admin">
        <MessageList />
      </main>
    </>
  );
}
