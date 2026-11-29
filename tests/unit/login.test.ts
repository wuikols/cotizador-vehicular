import { expect, it } from 'vitest';
import { loginEmail } from '@/lib/admin/login';

it('permite entrar con un nombre de usuario o con un correo', () => {
  expect(loginEmail(' Admin ')).toBe('admin@cotizador.local');
  expect(loginEmail('persona@empresa.cl')).toBe('persona@empresa.cl');
  expect(loginEmail('')).toBe('');
});
