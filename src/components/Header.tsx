'use client';

import { useEffect, useState } from 'react';
import { formatCLP } from '@/lib/calc/format';
import type { Indicator } from '@/lib/data/settings';

const decimal = new Intl.NumberFormat('es-CL', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export default function Header({ indicadores, utm }: { indicadores: Record<string, Indicator>; utm?: number }) {
  const [location, setLocation] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    fetch('/api/location')
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (active && data?.ubicacion) setLocation(`${data.ubicacion.ciudad}, ${data.ubicacion.region}`);
      })
      .catch(() => {});
    return () => {
      active = false;
    };
  }, []);

  const { uf, dolar, ipc } = indicadores;
  return (
    <header className="top">
      <div>
        <h1>Calculadora</h1>
        <p>Gastos de compra de un vehículo nuevo</p>
      </div>
      <div className="strip">
        {uf && <span>UF <b>${decimal.format(uf.valor)}</b></span>}
        {utm && <span>UTM <b>{formatCLP(utm)}</b></span>}
        {dolar && <span>Dólar <b>${decimal.format(dolar.valor)}</b></span>}
        {ipc && <span>IPC <b>{ipc.valor.toLocaleString('es-CL')} %</b></span>}
        {location && <span className="where">Ubicación aproximada: {location}</span>}
      </div>
    </header>
  );
}
