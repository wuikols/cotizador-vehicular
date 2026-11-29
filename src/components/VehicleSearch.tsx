'use client';

import { useEffect, useRef, useState } from 'react';
import type { Vehicle } from '@/lib/calc/types';
import { searchVehicles } from '@/lib/catalog/search';

interface Props {
  vehicles: Vehicle[];
  selected: Vehicle | null;
  onSelect: (vehicle: Vehicle) => void;
  status: 'loading' | 'ready' | 'error';
}

const name = (v: Vehicle) => `${v.marca} ${v.modelo}`;

export default function VehicleSearch({ vehicles, selected, onSelect, status }: Props) {
  const [query, setQuery] = useState<string | null>(null);
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  const open = query !== null && query.trim() !== '';
  const result = open ? searchVehicles(vehicles, query) : { total: 0, items: [] };

  useEffect(() => {
    list.current?.children[active]?.scrollIntoView({ block: 'nearest' });
  }, [active]);

  const choose = (vehicle: Vehicle | undefined) => {
    if (!vehicle) return;
    onSelect(vehicle);
    setQuery(null);
  };

  return (
    <div>
      <label className="label" htmlFor="search">Buscar por marca, modelo o CIT</label>
      <div className="combo">
        <input
          id="search"
          role="combobox"
          aria-expanded={open}
          aria-controls="results"
          aria-autocomplete="list"
          aria-activedescendant={open && result.items[active] ? `option-${active}` : undefined}
          autoComplete="off"
          className={`search${selected && query === null ? ' picked' : ''}`}
          disabled={status !== 'ready'}
          placeholder={status === 'loading' ? 'Cargando vehículos…' : 'Ej: Suzuki Baleno'}
          value={query ?? (selected ? name(selected) : '')}
          onChange={(e) => {
            setQuery(e.target.value);
            setActive(0);
          }}
          onFocus={(e) => e.target.select()}
          // Si se sale sin elegir, el campo recupera el vehículo que se está calculando.
          onBlur={() => setQuery(null)}
          onKeyDown={(e) => {
            if (!open) return;
            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
              e.preventDefault();
              const step = e.key === 'ArrowDown' ? 1 : -1;
              setActive((i) => Math.max(0, Math.min(result.items.length - 1, i + step)));
            } else if (e.key === 'Enter') {
              e.preventDefault();
              choose(result.items[active]);
            } else if (e.key === 'Escape') setQuery(null);
          }}
        />
        {selected && query === null && <span className="tick" aria-hidden="true">✓</span>}
        {open && (
          <div className="matches">
            <small aria-live="polite">
              {result.total === 0
                ? 'Sin coincidencias'
                : result.total > result.items.length
                  ? `${result.total} coincidencias, se muestran ${result.items.length}. Sigue escribiendo.`
                  : `${result.total} ${result.total === 1 ? 'coincidencia' : 'coincidencias'}`}
            </small>
            <ul id="results" role="listbox" ref={list}>
              {result.items.map((v, i) => (
                <li
                  key={v.cit}
                  id={`option-${i}`}
                  role="option"
                  aria-selected={i === active}
                  onMouseDown={(e) => {
                    e.preventDefault();
                    choose(v);
                    (document.activeElement as HTMLElement | null)?.blur();
                  }}
                >
                  <b>{name(v)}</b>
                  <span>{v.tipo} · {v.tipoLey} · {v.cit}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
      </div>
      {status === 'error' && <p className="missing" role="alert">No se pudo cargar el catálogo. Recarga la página.</p>}
    </div>
  );
}
