/** Textos de cada impuesto, compartidos por la pantalla y el documento impreso. */
import { formatCLP } from '@/lib/calc/format';
import { monthLabel } from '@/lib/calc/months';
import type { Quote } from '@/lib/calc/quote';

export interface Line {
  value: string;
  note: string;
  free?: boolean;
}

export function greenTaxLine(quote: Quote): Line {
  const iv = quote.iv;
  if (!iv) return { value: '—', note: 'Elige un vehículo y un precio' };
  switch (iv.status) {
    case 'ok':
      return { value: formatCLP(iv.clp), note: `${iv.utmAmount.toLocaleString('es-CL', { minimumFractionDigits: 2 })} UTM, sobre el precio ofrecido` };
    case 'exempt':
      return { value: 'Exento', note: iv.reason, free: true };
    case 'no-data':
      return { value: 'Sin datos', note: 'El archivo no trae datos para este vehículo' };
    case 'no-utm':
      return { value: 'Sin UTM', note: `Falta la UTM de ${monthLabel(iv.mes).toLowerCase()}` };
  }
}

export function permitLine(quote: Quote): Line {
  const p = quote.permiso;
  if (!p) return { value: '—', note: 'Elige un vehículo y un precio' };
  if (p.status === 'no-utm') return { value: 'Sin UTM', note: `Falta la UTM de ${monthLabel(p.mes).toLowerCase()}` };
  const reduced = p.factor < 1 ? `, paga ${Math.round(p.factor * 100)} %` : '';
  return {
    value: formatCLP(p.clp),
    note: `Sobre el neto ${formatCLP(quote.neto)}, ${p.meses} ${p.meses === 1 ? 'mes' : 'meses'}, UTM de ${monthLabel(p.utmMes).split(' ')[0].toLowerCase()}${reduced}`,
  };
}
