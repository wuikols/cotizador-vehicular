import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-11-28T12:00:00-03:00'));
  await page.goto('/');
});

async function pick(page: Page, query: string) {
  const search = page.getByRole('combobox', { name: 'Buscar por marca, modelo o CIT' });
  await expect(search).toBeEnabled();
  await search.fill(query);
  await expect(page.getByRole('option').first()).toBeVisible();
  await search.press('Enter');
}

test('calcula como el SII y limpia todo', async ({ page }) => {
  const print = page.getByRole('button', { name: 'Imprimir o guardar PDF' });
  await expect(print).toBeDisabled();
  await pick(page, 'suzuki baleno 1.5 isg 5mt');
  const price = page.getByLabel('Precio ofrecido');
  await price.fill('18990000');
  await expect(price).toHaveValue('18.990.000');
  await expect(page.getByTestId('iv')).toHaveText('$239.776');
  await expect(page.getByText('Sin IVA $15.957.983')).toBeVisible();
  await price.fill('19990000');
  await expect(page.getByTestId('permiso')).toHaveText('$62.475');
  await expect(print).toBeEnabled();
  await price.fill('23788100');
  await expect(page.getByTestId('permiso')).toHaveText('$81.867');
  await page.getByRole('button', { name: 'Limpiar' }).click();
  await expect(page.getByTestId('total')).toHaveText('$0');
  await expect(price).toHaveValue('');
  await expect(page.getByRole('combobox', { name: 'Buscar por marca, modelo o CIT' })).toHaveValue('');
  await expect(print).toBeDisabled();
});

test('el vendedor indica si se enchufa y la casilla solo aparece cuando corresponde', async ({ page }) => {
  const box = page.getByLabel('Se enchufa (híbrido enchufable o REEV): permiso rebajado');
  await pick(page, 'suzuki baleno 1.5 isg 5mt');
  await expect(box).toHaveCount(0);
  await pick(page, 'toyota rav4 2.5 phev awd');
  await page.getByLabel('Precio ofrecido').fill('19990000');
  await expect(box).toBeChecked();
  await box.uncheck();
  await expect(page.getByText('paga 25 %')).toHaveCount(0);
  await box.check();
  await expect(page.getByText('paga 25 %')).toBeVisible();
});

test('muestra el logo, el favicon y los indicadores', async ({ page, request }) => {
  await expect(page.locator('.nav .logo svg.mark')).toBeVisible();
  const href = await page.locator('link[rel="icon"]').first().getAttribute('href');
  expect(await (await request.get(href!)).text()).toContain('data-logo="ruta"');
  for (const label of ['UF', 'UTM', 'Dólar', 'IPC']) {
    await expect(page.locator('.strip').getByText(label)).toBeVisible({ timeout: 15000 });
  }
});

test('respeta enchufables, exentos e inscripción fija', async ({ page }) => {
  await pick(page, 'toyota rav4 2.5 phev awd');
  await page.getByLabel('Precio ofrecido').fill('19990000');
  await expect(page.getByText('paga 25 %')).toBeVisible();
  await expect(page.getByLabel('Inscripción y placas')).toHaveAttribute('readonly', '');
  await page.getByLabel('Taxi o vehículo especial (exento de impuesto verde)').check();
  await expect(page.getByTestId('iv')).toHaveText('Exento');
});

test('trata como eléctrico la fila dañada del SII y sirve en celular', async ({ page }) => {
  await pick(page, 'RD9600EL0824S00-5');
  await page.getByLabel('Precio ofrecido').fill('20000000');
  await expect(page.getByTestId('iv')).toHaveText('Exento');
  await expect(page.getByRole('button', { name: 'Imprimir o guardar PDF' })).toBeEnabled();
  await page.setViewportSize({ width: 390, height: 840 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test('abre en modo día aunque el equipo use modo oscuro', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
});

test('cambia entre día y noche y lo recuerda', async ({ page }) => {
  await page.getByRole('button', { name: 'Modo noche' }).click();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await page.reload();
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
});

test('el documento para el cliente se ve al imprimir', async ({ page }) => {
  await pick(page, 'suzuki baleno 1.5 isg 5mt');
  await page.getByLabel('Precio ofrecido').fill('18990000');
  await page.emulateMedia({ media: 'print' });
  const doc = page.locator('.print-doc');
  await expect(doc).toBeVisible();
  await expect(doc.getByText('Total a pagar')).toBeVisible();
  await expect(doc.getByText('$239.776')).toBeVisible();
  await expect(page.getByRole('button', { name: 'Limpiar' })).toBeHidden();
  await expect(page.locator('.nav')).toBeHidden();
  await expect(page.locator('.help-fab')).toBeHidden();
});
