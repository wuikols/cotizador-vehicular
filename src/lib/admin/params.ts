import type { Params } from '@/lib/calc/types';

export const PARAM_FIELDS: { key: keyof Params; label: string }[] = [
  { key: 'inscripcion', label: 'Inscripción y placas' },
  { key: 'soapAuto', label: 'SOAP automóvil' },
  { key: 'soapCamioneta', label: 'SOAP camioneta' },
  { key: 'soapFurgon', label: 'SOAP furgón' },
  { key: 'tag', label: 'TAG' },
  { key: 'gastosAdm', label: 'Gastos administrativos' },
];

const MAX = 10_000_000;

/** Un campo vacío o inválido se rechaza: nunca se guarda como 0 por accidente. */
export function parseParams(form: FormData): { params: Params } | { error: string } {
  const params = {} as Params;
  for (const { key, label } of PARAM_FIELDS) {
    const text = String(form.get(key) ?? '').trim();
    const value = Number(text.replace(/\./g, ''));
    if (!/^\d[\d.]*$/.test(text) || value > MAX) return { error: `Revisa el valor de ${label}` };
    params[key] = value;
  }
  return { params };
}
