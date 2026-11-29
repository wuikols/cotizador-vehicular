import type { Vehicle } from '@/lib/calc/types';

const grams = (n: number) => n.toLocaleString('es-CL', { maximumFractionDigits: 5 });

export default function VehicleData({ vehicle }: { vehicle: Vehicle | null }) {
  const rows: [string, string][] = [
    ['Tipo', vehicle?.tipo ?? '—'],
    ['Tipo ley', vehicle?.tipoLey ?? '—'],
    ['Rendimiento urbano', vehicle?.rendimiento ? `${vehicle.rendimiento.toLocaleString('es-CL')} km/l` : vehicle ? 'No aplica' : '—'],
    ['NOx', vehicle?.nox ? `${grams(vehicle.nox)} g/km` : vehicle ? 'No aplica' : '—'],
    ['Código CIT', vehicle?.cit ?? '—'],
  ];
  return (
    <>
      <p className="data-title">Datos del vehículo</p>
      <dl className="data">
        {rows.map(([label, value]) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
    </>
  );
}
