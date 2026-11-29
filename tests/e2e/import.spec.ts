import { readFileSync } from 'node:fs';
import { expect, test, type Page } from '@playwright/test';
import { serviceClient, TEST_PASSWORD } from '../db/helpers';

const SOURCE = readFileSync('VehiculosHomologados.csv', 'latin1');

const count = async () => (await serviceClient().from('vehiculos').select('*', { count: 'exact', head: true })).count;
const upload = (page: Page, name: string, content: string) =>
  page.getByLabel('Archivo del SII').setInputFiles({ name, mimeType: 'text/csv', buffer: Buffer.from(content, 'latin1') });

test.beforeEach(async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByLabel('Correo').fill('admin@prueba.test');
  await page.getByLabel('Clave').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/parametros$/);
});

test('muestra el resumen del archivo real antes de aplicar', async ({ page }) => {
  await page.goto('/admin/cargar');
  await upload(page, 'VehiculosHomologados.csv', SOURCE);
  await page.getByRole('button', { name: 'Revisar archivo' }).click();
  await expect(page.getByText('9.421 vehículos en el archivo')).toBeVisible();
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

test('la marca de enchufable llega a la calculadora y sobrevive a otra carga', async ({ page }) => {
  await serviceClient().from('enchufables').delete().eq('cit', 'SZ10649E60826S00-0');
  await page.goto('/admin/enchufables');
  await page.getByLabel('Buscar vehículo').fill('suzuki baleno 1.5 isg 5mt');
  const box = page.getByRole('checkbox', { name: 'Enchufable: Suzuki Baleno 1.5 ISG 5MT' });
  await box.check();
  await expect(box).toBeChecked();
  await expect.poll(async () => (await serviceClient().from('enchufables').select().eq('cit', 'SZ10649E60826S00-0')).data?.length).toBe(1);

  await page.goto('/admin/cargar');
  await upload(page, 'VehiculosHomologados.csv', SOURCE);
  await page.getByRole('button', { name: 'Revisar archivo' }).click();
  await page.getByRole('button', { name: 'Aplicar cambios' }).click();
  await expect(page.getByRole('status')).toBeVisible();

  await page.goto('/');
  const search = page.getByRole('combobox', { name: 'Buscar por marca, modelo o CIT' });
  await expect(search).toBeEnabled();
  await search.fill('suzuki baleno 1.5 isg 5mt');
  await search.press('Enter');
  await page.getByLabel('Precio ofrecido').fill('18990000');
  await expect(page.getByText('paga 25 %')).toBeVisible();
  await serviceClient().from('enchufables').delete().eq('cit', 'SZ10649E60826S00-0');
});
