import { addMonths, monthNumber } from './months';
import type { Params, UtmTable, Vehicle, YearMonth } from './types';

export type GreenTax =
  | { status: 'ok'; utmAmount: number; clp: number }
  | { status: 'exempt'; reason: string }
  | { status: 'no-data' }
  | { status: 'no-utm'; mes: YearMonth };

export type Permit =
  | { status: 'ok'; clp: number; meses: number; utmMes: YearMonth; factor: number }
  | { status: 'no-utm'; mes: YearMonth };

const LAW_TYPES = ['Automovil', 'Camioneta', 'Electrico', 'Furgon cerrado', 'Transporte de pasajeros'];

/** Escala progresiva del art. 12 del DL 3.063: [tope en UTM, tasa]. */
const BRACKETS: [number, number][] = [[60, 0.01], [120, 0.02], [250, 0.03], [400, 0.04], [Infinity, 0.045]];

function exemption(v: Vehicle, o: { activoFijo?: boolean; exentoEspecial?: boolean }): string | null {
  if (o.exentoEspecial) return 'Exento: taxi o vehículo especial';
  if (v.tipoLey === 'Electrico') return 'Exento: propulsión eléctrica';
  if (v.tipoLey === 'Furgon cerrado') return 'Exento: furgón cerrado';
  if ((v.cargaKg ?? 0) >= 2000) return 'Exento: carga de 2.000 kg o más';
  if ((v.asientos ?? 0) > 9) return 'Exento: más de 9 asientos';
  if (o.activoFijo && v.tipoLey === 'Camioneta') return 'Exento: activo fijo de empresa con IVA';
  return null;
}

/** Impuesto verde (art. 3, Ley 20.780). El SII redondea a 2 decimales en UTM antes de pasar a pesos. */
export function greenTax(
  v: Vehicle,
  o: { precio: number; mes: YearMonth; utm: UtmTable; activoFijo?: boolean; exentoEspecial?: boolean },
): GreenTax {
  const reason = exemption(v, o);
  if (reason) return { status: 'exempt', reason };
  const rendimiento = v.rendimiento ?? 0;
  const nox = v.nox ?? 0;
  if (!LAW_TYPES.includes(v.tipoLey) || (rendimiento <= 0 && nox <= 0)) return { status: 'no-data' };
  const utm = o.utm[o.mes];
  if (!utm) return { status: 'no-utm', mes: o.mes };
  const raw = ((rendimiento > 0 ? 35 / rendimiento : 0) + 120 * nox) * (o.precio * 0.00000006);
  // toFixed quita el error binario: 1,005 se guarda como 1,00499999… y bajaría en vez de subir.
  const utmAmount = Math.round(Number((raw * 100).toFixed(6))) / 100;
  return { status: 'ok', utmAmount, clp: Math.round(utmAmount * utm) };
}

export function netPrice(precio: number): number {
  return Math.round(precio / 1.19);
}

/** Porcentaje que pagan eléctricos y enchufables según la fecha de pago (Ley 21.505). */
function reducedFactor(mes: YearMonth): number {
  if (mes <= '2027-01') return 0.25;
  if (mes <= '2029-01') return 0.5;
  if (mes <= '2031-01') return 0.75;
  return 1;
}

/** Permiso de un vehículo nuevo: UTM de dos meses antes, proporcional a los meses; el mínimo de media UTM es anual. */
export function circulationPermit(o: { neto: number; mes: YearMonth; utm: UtmTable; reducido: boolean }): Permit {
  const utmMes = addMonths(o.mes, -2);
  const utm = o.utm[utmMes];
  if (!utm) return { status: 'no-utm', mes: utmMes };
  const units = o.neto / utm;
  let annual = 0;
  let floor = 0;
  for (const [top, rate] of BRACKETS) {
    annual += Math.max(0, Math.min(units, top) - floor) * rate;
    floor = top;
  }
  const meses = 13 - monthNumber(o.mes);
  const factor = o.reducido ? reducedFactor(o.mes) : 1;
  // El mínimo de media UTM es del valor anual y se aplica antes de prorratear (así calcula Las Condes).
  const clp = Math.round(((Math.max(annual * factor, 0.5) * meses) / 12) * utm);
  return { status: 'ok', clp, meses, utmMes, factor };
}

export function soapFor(tipoLey: string, p: Params): number {
  if (tipoLey === 'Camioneta') return p.soapCamioneta;
  if (tipoLey === 'Furgon cerrado') return p.soapFurgon;
  return p.soapAuto;
}
