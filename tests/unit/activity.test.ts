import { expect, it } from 'vitest';
import { parseBeat, summarize, type ActivityRow } from '@/lib/activity';

const sesion = '11111111-1111-4111-8111-111111111111';
const otra = '22222222-2222-4222-8222-222222222222';

it('valida el latido', () => {
  expect(parseBeat({ sesion, cit: 'AA1', precio: 18990000 })).toEqual({ sesion, cit: 'AA1', precio: 18990000 });
  expect(parseBeat({ sesion })).toEqual({ sesion, cit: '', precio: null });
  for (const bad of [null, 'x', {}, { sesion: 'x' }, { sesion, precio: -1 }, { sesion, precio: 1.5 }, { sesion, precio: 2e9 }, { sesion, cit: 5 }, { sesion, cit: 'a'.repeat(41) }]) {
    expect(parseBeat(bad)).toBeNull();
  }
});

it('resume quién está conectado y qué se consultó hoy', () => {
  const now = new Date('2026-11-28T12:00:00Z');
  const at = (seconds: number) => new Date(now.getTime() - seconds * 1000).toISOString();
  const rows: ActivityRow[] = [
    { sesion, cit: 'A', precio: 100, ciudad: 'Santiago', visto_en: at(10), vehiculo: 'Suzuki Baleno' },
    { sesion, cit: 'B', precio: 200, ciudad: 'Santiago', visto_en: at(300), vehiculo: 'Kia Stonic' },
    { sesion: otra, cit: 'A', precio: null, ciudad: null, visto_en: at(120), vehiculo: 'Suzuki Baleno' },
    { sesion: otra, cit: '', precio: null, ciudad: null, visto_en: at(200), vehiculo: null },
  ];
  const s = summarize(rows, now);
  expect(s.conectados).toEqual([{ nombre: 'Visitante 1', ciudad: 'Santiago', vehiculo: 'Suzuki Baleno', precio: 100, hace: 10 }]);
  expect(s.consultasHoy).toBe(3);
  expect(s.masConsultado).toBe('Suzuki Baleno');
  expect(s.ciudades).toBe(1);
  expect(summarize([], now)).toEqual({ conectados: [], consultasHoy: 0, masConsultado: null, ciudades: 0 });
});
