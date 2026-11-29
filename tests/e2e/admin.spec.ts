import { expect, test, type Page } from '@playwright/test';
import { serviceClient, TEST_PASSWORD } from '../db/helpers';

async function login(page: Page, email: string) {
  await page.goto('/admin/login');
  await page.getByLabel('Usuario').fill(email);
  await page.getByLabel('Clave').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
}

const tagInDb = async () => (await serviceClient().from('parametros').select('tag').eq('id', 1).single()).data!.tag;

test.afterEach(async () => {
  await serviceClient().from('parametros').update({ tag: 15000 }).eq('id', 1);
});

test('el portal exige sesión de administrador', async ({ page }) => {
  await page.goto('/admin/parametros');
  await expect(page).toHaveURL(/\/admin\/login$/);
  await login(page, 'otro@prueba.test');
  await expect(page.getByRole('alert').filter({ hasText: 'Usuario o clave incorrectos' })).toBeVisible();
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('el administrador cambia un gasto y la calculadora lo toma', async ({ page }) => {
  await login(page, 'admin@prueba.test');
  await expect(page).toHaveURL(/\/admin\/parametros$/);
  await page.getByLabel('TAG').fill('20000');
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByRole('status')).toHaveText('Cambios guardados');
  await page.goto('/');
  await expect(page.getByLabel('TAG')).toHaveValue('20.000');
});

test('sin sesión no se guarda nada', async ({ page, context }) => {
  await login(page, 'admin@prueba.test');
  await page.getByLabel('TAG').fill('30000');
  await context.clearCookies();
  await page.getByRole('button', { name: 'Guardar cambios' }).click();
  await expect(page.getByRole('alert').filter({ hasText: 'Tu sesión terminó. Vuelve a ingresar.' })).toBeVisible();
  expect(await tagInDb()).toBe(15000);
});

test('salir cierra la sesión', async ({ page }) => {
  await login(page, 'admin@prueba.test');
  await page.getByRole('button', { name: 'Salir' }).click();
  await expect(page).toHaveURL(/\/$/);
  await page.goto('/admin/parametros');
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test('salir vuelve a la calculadora con una dirección fija, que resiste nuevas publicaciones', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByLabel('Usuario').fill('admin@prueba.test');
  await page.getByLabel('Clave').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/parametros$/);
  await expect(page.locator('form[action="/admin/salir"]')).toHaveCount(1);
  await page.getByRole('button', { name: 'Salir' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('link', { name: 'Acceso administrador' })).toBeVisible();
  await page.goto('/admin/parametros');
  await expect(page).toHaveURL(/login$/);
});

test('la sesión se mantiene al ir a la calculadora', async ({ page }) => {
  await page.goto('/admin/login');
  await page.getByLabel('Usuario').fill('admin@prueba.test');
  await page.getByLabel('Clave').fill(TEST_PASSWORD);
  await page.getByRole('button', { name: 'Ingresar' }).click();
  await expect(page).toHaveURL(/parametros$/);
  await page.getByRole('link', { name: 'Calculadora' }).click();
  await expect(page).toHaveURL(/\/$/);
  await expect(page.getByRole('button', { name: 'Salir' })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Acceso administrador' })).toHaveCount(0);
  await page.reload();
  await page.getByRole('link', { name: 'Parámetros' }).click();
  await expect(page).toHaveURL(/parametros$/);
  await page.goto('/admin/login');
  await expect(page).toHaveURL(/parametros$/);
});
