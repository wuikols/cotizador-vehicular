import Calculator from '@/components/Calculator';
import Sidebar from '@/components/Sidebar';
import { getSettings } from '@/lib/data/settings';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const settings = await getSettings();
  return (
    <>
      <div className="app">
        <Sidebar />
        <Calculator settings={settings} />
      </div>
    </>
  );
}
