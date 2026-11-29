import { expect, test } from '@playwright/test';

test('la tarea diaria exige el secreto', async ({ request }) => {
  expect((await request.get('/api/cron/daily')).status()).toBe(401);
  expect((await request.get('/api/cron/daily', { headers: { authorization: 'Bearer otro' } })).status()).toBe(401);
});

test('sin IP pública la ubicación queda vacía sin fallar', async ({ request }) => {
  const response = await request.get('/api/location');
  expect(await response.json()).toEqual({ ubicacion: null });
});
