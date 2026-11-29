/** Mes calendario 'AAAA-MM'. */
export type YearMonth = string;

export type UtmTable = Record<YearMonth, number>;

export interface Vehicle {
  cit: string;
  marca: string;
  tipo: string;
  modelo: string;
  tipoLey: string;
  cargaKg: number | null;
  asientos: number | null;
  nox: number | null;
  rendimiento: number | null;
  vigencia: string | null;
}

export interface Params {
  inscripcion: number;
  soapAuto: number;
  soapCamioneta: number;
  soapFurgon: number;
  tag: number;
  gastosAdm: number;
}
