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

type Row = [label: string, help: string, value: string];

function Group({ step, title, subtotal, rows }: { step: number; title: string; subtotal: number; rows: Row[] }) {
  return (
    <section className="pd-group">
      <h2>
        <i>{step}</i>
        {title}
        <b>{formatCLP(subtotal)}</b>
      </h2>
      {rows.map(([label, help, value]) => (
        <div className="pd-row" key={label}>
          <div>
            <p>{label}</p>
            <small>{help}</small>
          </div>
          <span>{value}</span>
        </div>
      ))}
    </section>
  );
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
  const taxes = (quote.iv?.status === 'ok' ? quote.iv.clp : 0) + (quote.permiso?.status === 'ok' ? quote.permiso.clp : 0);
  const fees = quote.gastosTotal - taxes;
  const money = (value: string) => formatCLP(parseCLP(value));
  const share = (n: number) => ({ width: `${(n / (quote.total || 1)) * 100}%` });
  return (
    <div className="print-doc">
      <header>
        <div className="pd-brand"><Logo size={34} /> Cotizauto</div>
        <div className="pd-date">
          Cotización de vehículo nuevo
          <b suppressHydrationWarning>{new Date().toLocaleDateString('es-CL', { timeZone: 'America/Santiago', dateStyle: 'long' })}</b>
        </div>
      </header>

      <div className="pd-hero">
        <div>
          <span>Vehículo</span>
          <h1>{vehicle.marca} {vehicle.modelo}</h1>
          <small>Código CIT {vehicle.cit} · Facturación y pago en {month.toLowerCase()}</small>
        </div>
        <div className="pd-total">
          <span>Total a pagar</span>
          <strong>{formatCLP(quote.total)}</strong>
        </div>
        <div className="pd-bar">
          <i style={share(precio)} /><i style={share(taxes)} /><i style={share(fees)} />
        </div>
        <div className="pd-legend">
          <span>Vehículo <b>{formatCLP(precio)}</b></span>
          <span>Impuestos <b>{formatCLP(taxes)}</b></span>
          <span>Inscripción y entrega <b>{formatCLP(fees)}</b></span>
        </div>
      </div>

      <Group step={1} title="Vehículo" subtotal={precio} rows={[
        ['Precio del vehículo', `Neto ${formatCLP(quote.neto)} + IVA ${formatCLP(precio - quote.neto)}`, formatCLP(precio)],
      ]} />
      <Group step={2} title="Impuestos" subtotal={taxes} rows={[
        ['Impuesto verde', 'Se paga una sola vez, según rendimiento, emisiones y precio del vehículo', greenTaxLine(quote).value],
        ['Permiso de circulación', 'Pago a la municipalidad, proporcional a los meses que quedan del periodo', permitLine(quote).value],
      ]} />
      <Group step={3} title="Inscripción y entrega" subtotal={fees} rows={[
        ['Inscripción y placas', 'Registro del vehículo a tu nombre en el Registro Civil', money(expenses.inscripcion)],
        ['SOAP', 'Seguro obligatorio de accidentes personales', money(expenses.soap)],
        ['TAG', 'Dispositivo para circular por autopistas', money(expenses.tag)],
        ['Gastos administrativos', 'Gestión del concesionario', money(expenses.gastosAdm)],
      ]} />

      <p className="pd-legal">
        Valores estimados para facturar y pagar en {month.toLowerCase()}. Impuesto verde y permiso de circulación se calculan
        con la UTM vigente y pueden variar si cambia el mes, el precio o la normativa. El cobro definitivo lo determinan la
        factura, el SII y la municipalidad.
      </p>
    </div>
  );
}
