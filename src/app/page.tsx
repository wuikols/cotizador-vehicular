import AdminNav from '@/components/AdminNav';
import Calculator from '@/components/Calculator';
import Sidebar from '@/components/Sidebar';
import { currentIndicators } from '@/lib/data/indicators';
import { getSettings } from '@/lib/data/settings';
import { getAdmin } from '@/lib/supabase/server';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const [stored, admin] = await Promise.all([getSettings(), getAdmin()]);
  const settings = { ...stored, indicadores: await currentIndicators(stored.indicadores) };
  return (
    <>
      <div className="app">
        {admin ? <AdminNav /> : <Sidebar />}
        <Calculator settings={settings} />
      </div>
    </>
  );
}
