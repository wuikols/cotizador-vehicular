import { expect, it } from 'vitest';
import { contactLink, parseHelp, sniffImage } from '@/lib/help';

const ok = { nombre: ' Ana ', contacto: ' 912345678 ', mensaje: ' No carga un auto ' };

it('acepta un mensaje completo y le quita los espacios', () => {
  expect(parseHelp(ok)).toEqual({ nombre: 'Ana', contacto: '912345678', mensaje: 'No carga un auto' });
});

it('rechaza campos vacíos, de otro tipo o demasiado largos, y el campo trampa', () => {
  for (const bad of [null, 'x', {}, { ...ok, nombre: '  ' }, { ...ok, contacto: 5 }, { ...ok, mensaje: 'a'.repeat(2001) }, { ...ok, sitio: 'http://spam' }]) {
    expect(parseHelp(bad)).toBeNull();
  }
});

it('arma el enlace de respuesta solo para teléfonos chilenos y correos', () => {
  expect(contactLink('912345678')).toBe('https://wa.me/56912345678');
  expect(contactLink('+56 9 1234 5678')).toBe('https://wa.me/56912345678');
  expect(contactLink('ana@correo.cl')).toBe('mailto:ana@correo.cl');
  for (const other of ['javascript:alert(1)', 'javascript:alert(1)//a@b.cl', 'a@b.cl?bcc=x@y.cl', 'llámame', '123']) {
    expect(contactLink(other)).toBeNull();
  }
});

it('reconoce JPEG, PNG y WebP por su contenido y nada más', () => {
  const bytes = (values: number[] | string) => new Uint8Array(typeof values === 'string' ? [...Buffer.from(values)] : values);
  expect(sniffImage(bytes([0xff, 0xd8, 0xff, 0xe0]))).toEqual({ ext: 'jpg', type: 'image/jpeg' });
  expect(sniffImage(bytes([0x89, 0x50, 0x4e, 0x47, 0x0d]))).toEqual({ ext: 'png', type: 'image/png' });
  expect(sniffImage(bytes('RIFF0000WEBPVP8 '))).toEqual({ ext: 'webp', type: 'image/webp' });
  for (const other of ['', 'GIF89a', '<svg onload=alert(1)>', '<html>', 'RIFF0000WAVE']) expect(sniffImage(bytes(other))).toBeNull();
});
