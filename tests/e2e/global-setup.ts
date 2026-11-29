/** Deja la base local con el catálogo real y los parámetros iniciales. */
import { readFileSync } from 'node:fs';
import { parseSiiRows, readCsv } from '../../src/lib/catalog/parse';
import { isPluginHybrid } from '../../src/lib/catalog/plugin';
import { serviceClient, signedIn } from '../db/helpers';

export default async function globalSetup() {
  const service = serviceClient();
  await service.from('enchufables').delete().neq('cit', '');
  await service.from('parametros').update({ inscripcion: 89560, soap_auto: 8790, soap_camioneta: 13890, soap_furgon: 15180, tag: 15000, gastos_adm: 50000 }).eq('id', 1);
  const admin = await signedIn('admin@prueba.test', true);
  await signedIn('otro@prueba.test', false);
  const { vehicles, errors } = parseSiiRows(readCsv(readFileSync('VehiculosHomologados.csv', 'latin1')));
  const { error } = await admin.rpc('replace_catalog', {
    rows: vehicles,
    archivo: 'VehiculosHomologados.csv',
    rechazadas: errors.length,
    enchufables_iniciales: vehicles.filter(isPluginHybrid).map((v) => v.cit),
  });
  if (error) throw new Error(error.message);
}
