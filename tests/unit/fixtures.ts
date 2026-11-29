import type { Params, UtmTable, Vehicle } from '@/lib/calc/types';

export const UTM_2026: UtmTable = {
  '2026-01': 69751, '2026-02': 69611, '2026-03': 69889, '2026-04': 69889, '2026-05': 70588, '2026-06': 71506,
  '2026-07': 71649, '2026-08': 71649, '2026-09': 71721, '2026-10': 72151, '2026-11': 72440, '2026-12': 72802,
};

export const PARAMS: Params = {
  inscripcion: 89560, soapAuto: 8790, soapCamioneta: 13890, soapFurgon: 15180, tag: 15000, gastosAdm: 50000,
};

export const baleno: Vehicle = {
  cit: 'SZ10649E60826S00-0', marca: 'Suzuki', tipo: 'Hatchback', modelo: 'Baleno 1.5 ISG 5MT', tipoLey: 'Automovil',
  cargaKg: null, asientos: null, nox: 0.005, rendimiento: 15.2, vigencia: null,
};

export const reev: Vehicle = {
  ...baleno, cit: 'CN10637E60826S00-7', marca: 'Changan', modelo: 'Deepal S05 REEV', nox: 0.00728, rendimiento: 0,
};

export const jacPhev: Vehicle = {
  ...baleno, cit: 'JC10606E60726M00-0', marca: 'Jac', modelo: 'T9 2.0 PHEV', tipoLey: 'Camioneta',
  cargaKg: 915, nox: 0.01527, rendimiento: 0,
};
