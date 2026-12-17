import { expect, test } from '@playwright/test';
import { serviceClient, TEST_PASSWORD } from '../db/helpers';

test.beforeEach(async () => {
  await serviceClient().from('mensajes').delete().gt('id', 0);
});

test('el endpoint de ayuda rechaza entradas abusivas', async ({ request }) => {
  const post = (data: unknown) => request.post('/api/ayuda', { data: data as string });
  expect((await post({ nombre: 'Ana' })).status()).toBe(400);
  expect((await post('no es json')).status()).toBe(400);
  expect((await post({ nombre: 'a'.repeat(20000) })).status()).toBe(413);
});

test('un vendedor pide ayuda y el administrador la recibe y la resuelve', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ayuda' }).click();
  const dialog = page.getByRole('dialog', { name: '¿Necesitas ayuda?' });
  await dialog.getByLabel('Nombre').fill('Ana Pérez');
  await dialog.getByLabel('WhatsApp o correo').fill('912345678');
  await dialog.getByLabel('Mensaje').fill('No encuentro un vehículo');
  await dialog.getByRole('button', { name: 'Enviar' }).click();
  await expect(dialog.getByText('Mensaje enviado')).toBeVisible();

  await page.goto('/admin/login');
  await page.getByLabel('Usuario').fill('admin@prueba.test');
  await page.getByLabel('Clave').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/parametros$/);
  await expect(page.getByTestId('mensajes-pendientes')).toHaveText('1');

  await page.getByRole('link', { name: /Mensajes/ }).click();
  await expect(page.getByText('No encuentro un vehículo')).toBeVisible();
  await expect(page.getByRole('link', { name: 'Responder por WhatsApp' })).toHaveAttribute('href', 'https://wa.me/56912345678');
  await page.getByRole('button', { name: 'Marcar resuelto' }).click();
  await expect(page.getByRole('button', { name: 'Reabrir' })).toBeVisible();
  await expect(page.getByTestId('mensajes-pendientes')).toHaveCount(0);
});

const PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAgAAAAICAIAAABLbSncAAAAEUlEQVR4nGO4uSAaK2IYWhIA1ut1AfKzStIAAAAASUVORK5CYII=', 'base64');

test('rechaza un archivo que dice ser imagen y no lo es', async ({ request }) => {
  const response = await request.post('/api/ayuda', {
    multipart: { nombre: 'Ana', contacto: 'x', mensaje: 'x', imagen: { name: 'foto.png', mimeType: 'image/png', buffer: Buffer.from('<html>') } },
  });
  expect(response.status()).toBe(400);
  expect((await serviceClient().from('mensajes').select()).data).toHaveLength(0);
});

test('un vendedor adjunta una imagen y el administrador la ve', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Ayuda' }).click();
  const dialog = page.getByRole('dialog', { name: '¿Necesitas ayuda?' });
  await dialog.getByLabel('Nombre').fill('Ana');
  await dialog.getByLabel('WhatsApp o correo').fill('912345678');
  await dialog.getByLabel('Mensaje').fill('Te mando la captura');
  await dialog.locator('input[type=file]').setInputFiles({ name: 'captura.png', mimeType: 'image/png', buffer: PNG });
  await expect(dialog.getByRole('button', { name: 'Quitar imagen' })).toBeVisible();
  await dialog.getByRole('button', { name: 'Enviar' }).click();
  await expect(dialog.getByText('Mensaje enviado')).toBeVisible();

  await page.goto('/admin/login');
  await page.getByLabel('Usuario').fill('admin@prueba.test');
  await page.getByLabel('Clave').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/parametros$/);
  await page.goto('/admin/mensajes');
  const image = page.getByRole('img', { name: 'Imagen adjunta de Ana' });
  await expect(image).toBeVisible();
  await expect.poll(() => image.evaluate((el: HTMLImageElement) => el.naturalWidth)).toBeGreaterThan(0);
  const bucket = serviceClient().storage.from('ayuda');
  await bucket.remove(((await bucket.list()).data ?? []).map((f) => f.name));
});

test('las imágenes simultáneas no sobrepasan el cupo diario', async ({ request }) => {
  const db = serviceClient();
  const filler = Array.from({ length: 29 }, () => ({ nombre: 'x', contacto: 'x', mensaje: 'x', imagen: 'cupo' }));
  expect((await db.from('mensajes').insert(filler)).error).toBeNull();
  const responses = await Promise.all(
    Array.from({ length: 4 }, (_, i) =>
      request.post('/api/ayuda', {
        headers: { 'x-forwarded-for': `203.0.113.${i + 1}` },
        multipart: { nombre: 'Ana', contacto: 'x', mensaje: 'x', imagen: { name: 'a.png', mimeType: 'image/png', buffer: PNG } },
      }),
    ),
  );
  expect(responses.filter((r) => r.status() === 204).length).toBeLessThanOrEqual(1);
  const { count } = await db.from('mensajes').select('*', { count: 'exact', head: true }).not('imagen', 'is', null);
  expect(count).toBeLessThanOrEqual(30);
  const bucket = db.storage.from('ayuda');
  await bucket.remove(((await bucket.list()).data ?? []).map((f) => f.name));
});
