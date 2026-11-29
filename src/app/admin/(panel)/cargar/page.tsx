import PageTitle from '@/components/PageTitle';
import { requireAdmin } from '@/lib/supabase/server';
import ImportForm from './ImportForm';

const number = new Intl.NumberFormat('es-CL');

export default async function ImportPage() {
  const { supabase } = await requireAdmin();
  const [vehicles, last] = await Promise.all([
    supabase.from('vehiculos').select('*', { count: 'exact', head: true }),
    supabase.from('cargas').select('creado_en, archivo, filas, rechazadas').order('id', { ascending: false }).limit(1).maybeSingle(),
  ]);
  return (
    <>
      <PageTitle title="Cargar vehículos" />
      <main className="view admin">
        <div className="stats">
          <div className="card"><span>Vehículos cargados</span><b>{number.format(vehicles.count ?? 0)}</b></div>
          <div className="card">
            <span>Última carga</span>
            <b>{last.data ? new Date(last.data.creado_en).toLocaleDateString('es-CL', { timeZone: 'America/Santiago' }) : '—'}</b>
          </div>
          <div className="card">
            <span>Filas con error</span>
            <b className={last.data ? (last.data.rechazadas ? 'warn' : 'ok') : undefined}>
              {last.data ? number.format(last.data.rechazadas) : '—'}
            </b>
          </div>
          <div className="card"><span>Archivo</span><b className="small">{last.data?.archivo ?? '—'}</b></div>
        </div>
        <section className="card">
          <h2>Subir archivo del SII</h2>
          <p className="hint">Antes de aplicar verás qué cambia. El catálogo actual se mantiene hasta que confirmes.</p>
          <ImportForm />
        </section>
      </main>
    </>
  );
}
