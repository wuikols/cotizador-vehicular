import { expect, it } from 'vitest';
import { parseParams } from '@/lib/admin/params';

const form = (extra: Record<string, string> = {}) => {
  const data = new FormData();
  const values = { inscripcion: '89.560', soapAuto: '8.790', soapCamioneta: '13.890', soapFurgon: '15.180', tag: '15.000', gastosAdm: '50.000', ...extra };
  for (const [key, value] of Object.entries(values)) data.set(key, value);
  return data;
};

it('lee los montos con formato chileno', () => {
  expect(parseParams(form())).toEqual({
    params: { inscripcion: 89560, soapAuto: 8790, soapCamioneta: 13890, soapFurgon: 15180, tag: 15000, gastosAdm: 50000 },
  });
});

it('rechaza vacíos, negativos y montos absurdos en vez de guardar 0', () => {
  for (const tag of ['', '-1', 'abc', '999999999999']) {
    expect(parseParams(form({ tag }))).toEqual({ error: 'Revisa el valor de TAG' });
  }
  expect(parseParams(form({ tag: '0' }))).toHaveProperty('params.tag', 0);
});
