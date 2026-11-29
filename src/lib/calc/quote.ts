import { circulationPermit, greenTax, netPrice, type GreenTax, type Permit } from './taxes';
import type { UtmTable, Vehicle, YearMonth } from './types';

export interface QuoteInput {
  vehicle: Vehicle | null;
  precio: number;
  mes: YearMonth;
  utm: UtmTable;
  enchufable: boolean;
  activoFijo: boolean;
  exentoEspecial: boolean;
  gastos: { inscripcion: number; soap: number | null; tag: number; gastosAdm: number };
}

export interface Quote {
  neto: number;
  iv: GreenTax | null;
  permiso: Permit | null;
  gastosTotal: number;
  /** null cuando un impuesto no se pudo calcular: un total parcial engañaría al cliente. */
  total: number | null;
  /** Lo que impide entregar la cotización al cliente. */
  faltan: string[];
}

export function buildQuote(i: QuoteInput): Quote {
  const faltan: string[] = [];
  if (!i.vehicle) faltan.push('elegir el vehículo');
  if (!i.precio) faltan.push('el precio ofrecido');
  const neto = netPrice(i.precio);
  if (!i.vehicle || !i.precio) {
    return { neto, iv: null, permiso: null, gastosTotal: 0, total: 0, faltan };
  }
  const iv = greenTax(i.vehicle, i);
  const reducido = i.vehicle.tipoLey === 'Electrico' || i.enchufable;
  const permiso = circulationPermit({ neto, mes: i.mes, utm: i.utm, reducido });
  if (iv.status === 'no-data') faltan.push('datos del vehículo para el impuesto verde (avisa al administrador)');
  if (iv.status === 'no-utm' || permiso.status === 'no-utm') faltan.push('la UTM del mes');
  if (i.gastos.soap === null) faltan.push('el SOAP');
  const gastosTotal =
    (iv.status === 'ok' ? iv.clp : 0) +
    (permiso.status === 'ok' ? permiso.clp : 0) +
    i.gastos.inscripcion + (i.gastos.soap ?? 0) + i.gastos.tag + i.gastos.gastosAdm;
  const incompleto = iv.status === 'no-data' || iv.status === 'no-utm' || permiso.status === 'no-utm';
  return { neto, iv, permiso, gastosTotal, total: incompleto ? null : i.precio + gastosTotal, faltan };
}
