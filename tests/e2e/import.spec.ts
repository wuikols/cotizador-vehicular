import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { serviceClient, TEST_PASSWORD } from '../db/helpers';

const SOURCE = readFileSync('VehiculosHomologados.csv', 'latin1');

const count = async () => (await serviceClient().from('vehiculos').select('*', { count: 'exact', head: true })).count;
const upload = (page: Page, name: string, content: string) =>
  page.getByLabel('Archivo del SII').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(content, 'latin1') });

test.beforeEach(async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByLabel('Usuario').fill('admin@prueba.test');
  await page.getByLabel('Clave').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/parametros$/);
});

test('muestra el resumen del archivo real antes de aplicar', async ({ page }) => {
  await page.goto('/admin/cargar');
  await upload(page, 'VehiculosHomologados.csv', SOURCE);
  await page.getByRole('button', { name: 'Revisar archivo' }).click();
  await expect(page.getByText('9.421 vehículos en el archivo')).toBeVisible();
  await expect(page.getByText('VehiculosHomologados.csv').first()).toBeVisible();
  await expect(page.getByText('Filas corregidas automáticamente')).toBeVisible();
  await expect(page.getByRole('cell', { name: '8054' })).toBeVisible();
  await page.getByRole('button', { name: 'Aplicar cambios' }).click();
  await expect(page.getByRole('status')).toHaveText('Catálogo actualizado: 9.421 vehículos');
});

test('rechaza un archivo con otras columnas sin tocar el catálogo', async ({ page }) => {
  await page.goto('/admin/cargar');
  await upload(page, 'otro.csv', 'a;b;c\n1;2;3\n');
  await page.getByRole('button', { name: 'Revisar archivo' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Faltan columnas' })).toBeVisible();
  expect(await count()).toBe(9421);
});

test('exige confirmar un archivo incompleto', async ({ page }) => {
  await page.goto('/admin/cargar');
  await upload(page, 'corto.csv', SOURCE.split('\r\n').slice(0, 101).join('\r\n'));
  await page.getByRole('button', { name: 'Revisar archivo' }).click();
  const apply = page.getByRole('button', { name: 'Aplicar cambios' });
  await expect(apply).toBeDisabled();
  await page.getByLabel('Entiendo que se eliminarán vehículos').check();
  await expect(apply).toBeEnabled();
  expect(await count()).toBe(9421);
});

test('el catálogo solo se guarda en la CDN cuando se pide la versión vigente', async ({ request }) => {
  const { data } = await serviceClient().from('parametros').select('catalogo_version').eq('id', 1).single();
  const cache = async (url: string) => (await request.get(url)).headers()['cache-control'];
  expect(await cache(`/api/catalog?v=${data!.catalogo_version}`)).toContain('s-maxage');
  expect(await cache(`/api/catalog?v=${data!.catalogo_version + 1}`)).toBe('no-store');
  expect(await cache('/api/catalog')).toBe('no-store');
});
