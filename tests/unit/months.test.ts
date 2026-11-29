import { expect, it } from 'vitest';
import { addMonths, currentMonth, monthLabel, monthOptions } from '@/lib/calc/months';

it('usa la hora de Santiago para el mes actual', () => {
  // 01-01-2027 01:00 UTC todavía es 31 de diciembre en Santiago
  expect(currentMonth(new Date('2027-01-01T01:00:00Z'))).toBe('2026-12');
});

it('cruza años al sumar y restar meses', () => {
  expect(addMonths('2027-01', -2)).toBe('2026-11');
  expect(addMonths('2026-12', 1)).toBe('2027-01');
});

it('ofrece mes anterior, actual y siguiente', () => {
  expect(monthOptions(new Date('2026-12-15T12:00:00Z'))).toEqual(['2026-11', '2026-12', '2027-01']);
  expect(monthLabel('2026-11')).toBe('Noviembre 2026');
});
