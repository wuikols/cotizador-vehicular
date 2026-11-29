import PageTitle from '@/components/PageTitle';
import { formatCLP } from '@/lib/calc/format';
import { monthLabel } from '@/lib/calc/months';
import { getSettings } from '@/lib/data/settings';
import { requireAdmin } from '@/lib/supabase/server';
import { fixUtm } from './actions';
import ParamsForm from './ParamsForm';

export default async function ParamsPage() {
  const { supabase } = await requireAdmin();
  const settings = await getSettings(supabase);
  const { data: notices } = await supabase.from('avisos').select('id, mes, mensaje').eq('resuelto', false).order('id');
  const updated = new Date(settings.paramsUpdatedAt).toLocaleDateString('es-CL', { timeZone: 'America/Santiago' });
  const months = Object.keys(settings.utm).sort().reverse().slice(0, 12);

  return (
    <>
      <PageTitle title="Parámetros" />
      <main className="view admin">
        {notices?.map((notice) => (
          <section className="card warning" key={notice.id}>
            <p>{notice.mensaje}</p>
            {notice.mes && (
              <form action={fixUtm} className="inline-form">
                <input type="hidden" name="mes" value={notice.mes} />
                <label className="label" htmlFor={`utm-${notice.id}`}>UTM de {monthLabel(notice.mes)}</label>
                <input className="search" id={`utm-${notice.id}`} name="valor" inputMode="numeric" required />
                <button className="btn">Corregir</button>
              </form>
            )}
          </section>
        ))}
        <section className="card">
          <h2>Gastos que fija el administrador</h2>
          <p className="hint">Son los valores con que parte cada cotización. Último cambio: {updated}.</p>
          <ParamsForm params={settings.params} />
        </section>
        <section className="card">
          <h2>UTM</h2>
          <p className="hint">Se actualiza sola cada día. Si la consulta falla, aquí aparece un aviso para corregirla.</p>
          <div className="scroll">
            <table>
              <thead><tr><th>Mes</th><th>UTM</th></tr></thead>
              <tbody>
                {months.map((month) => (
                  <tr key={month}><td>{monthLabel(month)}</td><td>{formatCLP(settings.utm[month])}</td></tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
