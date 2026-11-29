import { strToU8, zipSync } from 'fflate';
import { expect, it } from 'vitest';
import { readSiiFile } from '@/lib/catalog/file';

const HEADER = ['Cit', 'Marca', 'Tipo', 'Modelo', 'Tipo Ley', 'Carga (Kg)', 'Numero de Asientos', 'Nox (gr/Km)', 'Rendimiento Urbano (Km/l)', 'Vigencia'];
const ROW = ['AA1', 'Citroën', 'Sedan', 'X', 'Automovil', '-1', '-1', '0.019', '11.6', '13/7/2021'];

/** Libro .xlsx mínimo con las celdas como texto. */
function xlsx(rows: string[][]): Uint8Array<ArrayBuffer> {
  const cell = (value: string, column: number, row: number) =>
    `<c r="${String.fromCharCode(65 + column)}${row + 1}" t="inlineStr"><is><t>${value}</t></is></c>`;
  const sheet = `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows
    .map((r, i) => `<row r="${i + 1}">${r.map((value, column) => cell(value, column, i)).join('')}</row>`)
    .join('')}</sheetData></worksheet>`;
  const rel = (type: string, target: string) =>
    `<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/${type}" Target="${target}"/></Relationships>`;
  const zipped = zipSync({
    '[Content_Types].xml': strToU8('<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="xml" ContentType="application/xml"/><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/></Types>'),
    '_rels/.rels': strToU8(rel('officeDocument', 'xl/workbook.xml')),
    'xl/workbook.xml': strToU8('<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Hoja 1" sheetId="1" r:id="rId1"/></sheets></workbook>'),
    'xl/_rels/workbook.xml.rels': strToU8(rel('worksheet', 'worksheets/sheet1.xml')),
    'xl/worksheets/sheet1.xml': strToU8(sheet),
  });
  return new Uint8Array(zipped);
}

const csv = [HEADER, ROW].map((r) => r.map((c) => `"${c}"`).join(';')).join('\r\n');

it('lee CSV en latin-1 y en UTF-8 sin romper los acentos', async () => {
  for (const encoding of ['latin1', 'utf8'] as const) {
    const file = new File([new Uint8Array(Buffer.from(csv, encoding))], 'datos.csv');
    expect((await readSiiFile(file)).vehicles[0]).toMatchObject({ marca: 'Citroën', nox: 0.019 });
  }
});

it('lee un .xlsx con las mismas columnas', async () => {
  const result = await readSiiFile(new File([xlsx([HEADER, ROW])], 'datos.XLSX'));
  expect(result.vehicles[0]).toMatchObject({ cit: 'AA1', nox: 0.019, rendimiento: 11.6, vigencia: '2021-07-13' });
});

it('rechaza un .xlsx que al descomprimirse es gigante', async () => {
  const bomb = new Uint8Array(zipSync({ 'xl/worksheets/sheet1.xml': new Uint8Array(61 * 1024 * 1024) }));
  expect(bomb.length).toBeLessThan(1024 * 1024);
  await expect(readSiiFile(new File([bomb], 'datos.xlsx'))).rejects.toThrow('demasiado grande al abrirlo');
});

it('rechaza archivos con demasiadas filas', async () => {
  const rows = csv + '\r\n' + 'a\r\n'.repeat(100_001);
  await expect(readSiiFile(new File([rows], 'datos.csv'))).rejects.toThrow('demasiadas filas');
});

it('rechaza otros formatos, archivos enormes y archivos sin vehículos', async () => {
  await expect(readSiiFile(new File(['x'], 'datos.pdf'))).rejects.toThrow('Sube un archivo .csv o .xlsx');
  await expect(readSiiFile(new File([new Uint8Array(4 * 1024 * 1024 + 1)], 'datos.csv'))).rejects.toThrow('más de 4 MB');
  await expect(readSiiFile(new File([csv.split('\r\n')[0]], 'datos.csv'))).rejects.toThrow('no trae vehículos');
  await expect(readSiiFile(new File(['no es un excel'], 'datos.xlsx'))).rejects.toThrow('No se pudo leer el Excel');
});
