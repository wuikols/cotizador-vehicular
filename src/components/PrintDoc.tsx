import { formatCLP, parseCLP } from '@/lib/calc/format';
import { monthLabel } from '@/lib/calc/months';
import type { Quote } from '@/lib/calc/quote';
import type { Vehicle, YearMonth } from '@/lib/calc/types';
import type { Expenses } from './Summary';
import Logo from './Logo';
import { greenTaxLine, permitLine } from './lines';

interface Props {
  vehicle: Vehicle | null;
  precio: number;
  mes: YearMonth;
  quote: Quote;
  expenses: Expenses;
}

/** Documento que recibe el cliente: solo lo que debe ver. */
export default function PrintDoc({ vehicle, precio, mes, quote, expenses }: Props) {
  if (!vehicle || quote.total === null || quote.faltan.length > 0) {
    return (
      <div className="print-doc">
        <h1>Cotización incompleta</h1>
        <p>Falta: {quote.faltan.join(', ')}.</p>
      </div>
    );
  }
  const month = monthLabel(mes);
  const money = (value: string) => formatCLP(parseCLP(value));
  const rows: [string, string][] = [
    ['Precio del vehículo', formatCLP(precio)],
    ['Impuesto verde', greenTaxLine(quote).value],
    ['Permiso de circulación', permitLine(quote).value],
    ['Inscripción y placas', money(expenses.inscripcion)],
    ['SOAP', money(expenses.soap)],
    ['TAG', money(expenses.tag)],
    ['Gastos administrativos', money(expenses.gastosAdm)],
  ];
  return (
    <div className="print-doc">
      <header>
        <h1><Logo size={28} /> Cotización de vehículo nuevo</h1>
        <p suppressHydrationWarning>Fecha: {new Date().toLocaleDateString('es-CL', { timeZone: 'America/Santiago' })}</p>
      </header>
      <dl>
        <dt>Vehículo</dt><dd>{vehicle.marca} {vehicle.modelo}</dd>
        <dt>Código CIT</dt><dd>{vehicle.cit}</dd>
        <dt>Facturación y pago</dt><dd>{month}</dd>
      </dl>
      <table>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}><td>{label}</td><td>{value}</td></tr>
          ))}
          <tr className="sum"><td>Total a pagar</td><td>{formatCLP(quote.total)}</td></tr>
        </tbody>
      </table>
      <p className="legal">
        Valores estimados para facturar y pagar en {month.toLowerCase()}. Impuesto verde y permiso de circulación se calculan
        con la UTM vigente y pueden variar si cambia el mes, el precio o la normativa. El cobro definitivo lo determinan la
        factura, el SII y la municipalidad.
      </p>
    </div>
  );
}
