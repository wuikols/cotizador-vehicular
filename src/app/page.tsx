import Calculator from '@/components/Calculator';
import Sidebar from '@/components/Sidebar';
import { currentIndicators } from '@/lib/data/indicators';
import { getSettings } from '@/lib/data/settings';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const stored = await getSettings();
  const settings = { ...stored, indicadores: await currentIndicators(stored.indicadores) };
  return (
    <>
      <div className="app">
        <Sidebar />
        <Calculator settings={settings} />
      </div>
    </>
  );
}
