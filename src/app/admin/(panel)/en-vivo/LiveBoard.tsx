'use client';

import { useEffect, useState } from 'react';
import type { LiveSummary } from '@/lib/activity';
import { formatCLP } from '@/lib/calc/format';
import { getLive } from './actions';

export default function LiveBoard() {
  const [data, setData] = useState<LiveSummary | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const load = () =>
      getLive()
        .then((result) => {
          if (!active) return;
          setData(result);
          setError(result ? null : 'Tu sesión terminó. Vuelve a ingresar.');
        })
        .catch(() => active && setError('No se pudo actualizar. Se reintenta solo.'));
    load();
    const timer = setInterval(load, 5000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);

  return (
    <>
      {error && <p className="missing flush" role="alert">{error}</p>}
      <div className="stats">
        <div className="card"><span>Conectados ahora</span><b>{data?.conectados.length ?? '—'}</b></div>
        <div className="card"><span>Consultas hoy</span><b>{data?.consultasHoy ?? '—'}</b></div>
        <div className="card"><span>Vehículo más consultado hoy</span><b className="small">{data?.masConsultado ?? '—'}</b></div>
        <div className="card"><span>Ciudades activas</span><b>{data?.ciudades ?? '—'}</b></div>
      </div>
      <section className="card">
        <h2>Quién está consultando</h2>
        <div className="scroll">
          <table>
            <thead><tr><th>Visitante</th><th>Ubicación aproximada</th><th>Vehículo</th><th>Precio ofrecido</th><th>Última actividad</th></tr></thead>
            <tbody>
              {data?.conectados.map((v) => (
                <tr key={v.nombre}>
                  <td>{v.nombre}</td>
                  <td>{v.ciudad ?? '—'}</td>
                  <td>{v.vehiculo ?? '—'}</td>
                  <td>{v.precio ? formatCLP(v.precio) : '—'}</td>
                  <td>{v.hace < 10 ? 'Ahora' : `Hace ${v.hace} s`}</td>
                </tr>
              ))}
              {data && data.conectados.length === 0 && (
                <tr><td colSpan={5}>Nadie está consultando en este momento.</td></tr>
              )}
            </tbody>
          </table>
        </div>
      </section>
    </>
  );
}
