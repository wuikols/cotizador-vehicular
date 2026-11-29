import { expect, test } from '@playwright/test';
import { serviceClient, TEST_PASSWORD } from '../db/helpers';

test.beforeEach(async () => {
  await serviceClient().from('actividad').delete().gte('dia', '2000-01-01');
});

test('el endpoint rechaza entradas abusivas', async ({ request }) => {
  const post = (data: unknown) => request.post('/api/activity', { data: data as string });
  expect((await post({ sesion: 'x' })).status()).toBe(400);
  expect((await post({ sesion: '44444444-4444-4444-8444-444444444444', precio: -1 })).status()).toBe(400);
  expect((await post('no es json')).status()).toBe(400);
  expect((await post({ sesion: 'a'.repeat(5000) })).status()).toBe(413);
  expect((await post({ sesion: '44444444-4444-4444-8444-444444444444' })).status()).toBe(204);
});

test('el administrador ve en vivo lo que consulta un visitante', async ({ page, browser, baseURL }) => {
  const visitor = await (await browser.newContext({ baseURL })).newPage();
  await visitor.goto('/');
  await expect(visitor.getByText('Registramos la actividad de esta calculadora')).toBeVisible();
  const search = visitor.getByRole('combobox', { name: 'Buscar por marca, modelo o CIT' });
  await expect(search).toBeEnabled();
  await search.fill('suzuki baleno 1.5 isg 5mt');
  await search.press('Enter');
  await visitor.getByLabel('Precio ofrecido').fill('18990000');

  await page.goto('/admin/login');
  await page.getByLabel('Usuario').fill('admin@prueba.test');
  await page.getByLabel('Clave').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/parametros$/);
  await page.goto('/admin/en-vivo');
  await expect(page.getByRole('cell', { name: 'Suzuki Baleno 1.5 ISG 5MT' })).toBeVisible({ timeout: 40000 });
  await expect(page.getByRole('cell', { name: '$18.990.000' })).toBeVisible({ timeout: 40000 });
  await visitor.close();
});
