import { expect, it } from 'vitest';
import { formatCLP, formatMoneyInput, parseCLP } from '@/lib/calc/format';

it('formatea y lee pesos chilenos', () => {
  expect(formatCLP(18990000)).toBe('$18.990.000');
  expect(formatCLP(0)).toBe('$0');
  expect(parseCLP('$ 18.990.000')).toBe(18990000);
  expect(parseCLP('')).toBe(0);
  expect(formatMoneyInput('18990000')).toBe('18.990.000');
  expect(formatMoneyInput('')).toBe('');
});
