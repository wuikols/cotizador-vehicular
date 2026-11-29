import PageTitle from '@/components/PageTitle';
import { getSettings } from '@/lib/data/settings';
import { requireAdmin } from '@/lib/supabase/server';
import PluginList from './PluginList';

export default async function PluginPage() {
  const { supabase } = await requireAdmin();
  const { enchufables } = await getSettings(supabase);
  return (
    <>
      <PageTitle title="Híbridos enchufables" />
      <main className="view admin">
        <section className="card">
          <PluginList marked={enchufables} />
        </section>
      </main>
    </>
  );
}
