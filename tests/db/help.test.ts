import { beforeEach, expect, it } from 'vitest';
import { anonClient, serviceClient, signedIn } from './helpers';

const db = serviceClient();
const row = { nombre: 'Ana', contacto: '912345678', mensaje: 'Hola' };

beforeEach(async () => {
  await db.from('mensajes').delete().gt('id', 0);
  expect((await db.from('mensajes').insert(row)).error).toBeNull();
});

it('un visitante no puede leer ni escribir mensajes', async () => {
  expect((await anonClient().from('mensajes').select()).data ?? []).toHaveLength(0);
  expect((await anonClient().from('mensajes').insert(row)).error).not.toBeNull();
});

it('un usuario que no es administrador no los ve ni los resuelve', async () => {
  const other = await signedIn('otro@prueba.test', false);
  expect((await other.from('mensajes').select()).data ?? []).toHaveLength(0);
  await other.from('mensajes').update({ resuelto: true }).gt('id', 0);
  expect((await db.from('mensajes').select('resuelto')).data).toEqual([{ resuelto: false }]);
});

it('el administrador los lee y los marca resueltos, pero no cambia su texto', async () => {
  const admin = await signedIn('admin@prueba.test', true);
  expect((await admin.from('mensajes').select('nombre')).data).toEqual([{ nombre: 'Ana' }]);
  expect((await admin.from('mensajes').update({ resuelto: true }).gt('id', 0)).error).toBeNull();
  expect((await db.from('mensajes').select('resuelto')).data).toEqual([{ resuelto: true }]);
  expect((await admin.from('mensajes').update({ mensaje: 'otro' }).gt('id', 0)).error).not.toBeNull();
});

it('las imágenes solo las sube el servidor y solo las ve el administrador', async () => {
  const path = 'prueba.png';
  const png = new Blob([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], { type: 'image/png' });
  const bucket = db.storage.from('ayuda');
  await bucket.remove([path]);
  expect((await bucket.upload(path, png)).error).toBeNull();
  try {
    const other = await signedIn('otro@prueba.test', false);
    for (const client of [anonClient(), other]) {
      expect((await client.storage.from('ayuda').upload('intruso.png', png)).error).not.toBeNull();
      expect((await client.storage.from('ayuda').download(path)).error).not.toBeNull();
      expect((await client.storage.from('ayuda').createSignedUrl(path, 60)).error).not.toBeNull();
    }
    const admin = await signedIn('admin@prueba.test', true);
    expect((await admin.storage.from('ayuda').createSignedUrl(path, 60)).error).toBeNull();
  } finally {
    await bucket.remove([path, 'intruso.png']);
  }
});
