const number = new Intl.NumberFormat('es-CL', { maximumFractionDigits: 0 });

export function formatCLP(n: number): string {
  return `$${number.format(Math.round(n))}`;
}

export function parseCLP(s: string): number {
  return Number(s.replace(/\D/g, '')) || 0;
}

/** Formatea lo que se va escribiendo en un campo de dinero. */
export function formatMoneyInput(s: string): string {
  const digits = s.replace(/\D/g, '');
  return digits ? number.format(Number(digits)) : '';
}
