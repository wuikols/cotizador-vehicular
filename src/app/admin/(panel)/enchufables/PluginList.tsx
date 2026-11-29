'use client';

import { useEffect, useMemo, useState } from 'react';
import type { Vehicle } from '@/lib/calc/types';
import { maybePluginHybrid } from '@/lib/catalog/plugin';
import { searchVehicles } from '@/lib/catalog/search';
import { setPlugin } from './actions';

const LIMIT = 50;

export default function PluginList({ marked }: { marked: string[] }) {
  const [vehicles, setVehicles] = useState<Vehicle[] | null>(null);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(() => new Set(marked));
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/catalog')
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data: Vehicle[]) => active && setVehicles(data))
      .catch(() => active && setError('No se pudo cargar el catálogo. Recarga la página.'));
    return () => {
      active = false;
    };
  }, []);

  const candidates = useMemo(() => (vehicles ?? []).filter(maybePluginHybrid), [vehicles]);
  const searching = query.trim() !== '';
  const found = searching ? searchVehicles(vehicles ?? [], query, LIMIT) : { total: candidates.length, items: candidates.slice(0, LIMIT) };

  const toggle = async (cit: string, value: boolean) => {
    const apply = (on: boolean) =>
      setSelected((current) => {
        const next = new Set(current);
        if (on) next.add(cit);
        else next.delete(cit);
        return next;
      });
    apply(value);
    setError(null);
    const result = await setPlugin(cit, value);
    if (result.error) {
      apply(!value);
      setError(result.error);
    }
  };

  return (
    <>
      <p className="hint">
        Los vehículos marcados pagan el porcentaje rebajado del permiso de circulación. Marca solo los que se enchufan.{' '}
        {selected.size} marcados.
      </p>
      <label className="label" htmlFor="plugin-search">Buscar vehículo</label>
      <input id="plugin-search" className="search" autoComplete="off" value={query} onChange={(e) => setQuery(e.target.value)} />
      <p className="hint spaced">
        {!vehicles
          ? 'Cargando vehículos…'
          : searching
            ? `${found.total} coincidencias`
            : `${found.total} posibles enchufables según su nombre`}
        {found.total > LIMIT ? `, se muestran ${LIMIT}. Usa el buscador.` : ''}
      </p>
      {error && <p className="missing flush" role="alert">{error}</p>}
      <div className="scroll">
        <table>
          <thead><tr><th>Enchufable</th><th>Marca</th><th>Modelo</th><th>Código CIT</th></tr></thead>
          <tbody>
            {found.items.map((v) => (
              <tr key={v.cit}>
                <td>
                  <input
                    type="checkbox"
                    aria-label={`Enchufable: ${v.marca} ${v.modelo}`}
                    checked={selected.has(v.cit)}
                    onChange={(e) => toggle(v.cit, e.target.checked)}
                  />
                </td>
                <td>{v.marca}</td>
                <td>{v.modelo}</td>
                <td>{v.cit}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
