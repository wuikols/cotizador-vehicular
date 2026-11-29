// Dibuja los tres conceptos de logo y la hoja comparativa: node mockups/logo/render.mjs
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';

const dir = new URL('.', import.meta.url);
const pt = (r, deg) => {
  const a = (deg * Math.PI) / 180;
  return `${(128 + r * Math.cos(a)).toFixed(2)} ${(128 + r * Math.sin(a)).toFixed(2)}`;
};
const svg = (body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256">${body}</svg>\n`;

// A: placa patente (con su marco interior) cuyo contenido es el signo "="
const placa = `<path fill="#000" fill-rule="evenodd" d="M36 56H220A28 28 0 0 1 248 84V172A28 28 0 0 1 220 200H36A28 28 0 0 1 8 172V84A28 28 0 0 1 36 56ZM38 72A14 14 0 0 0 24 86V170A14 14 0 0 0 38 184H218A14 14 0 0 0 232 170V86A14 14 0 0 0 218 72ZM64 94H192V116H64ZM64 140H192V162H64Z"/>`;

// B: una C hecha camino, con línea central segmentada
const ruta =
  `<path fill="#000" d="M${pt(114, 45)}A114 114 0 1 1 ${pt(114, 315)}L${pt(50, 315)}A50 50 0 1 0 ${pt(50, 45)}Z"/>` +
  [65, 126, 187, 248]
    .map((from) => `<path fill="none" stroke="#fff" stroke-width="12" d="M${pt(82, from)}A82 82 0 0 1 ${pt(82, from + 33)}"/>`)
    .join('');

// C: una rueda sobre la doble línea con que se cierra un total
const total = `<path fill="#000" fill-rule="evenodd" d="M128 12A82 82 0 1 1 128 176A82 82 0 1 1 128 12ZM128 56A38 38 0 1 0 128 132A38 38 0 1 0 128 56ZM46 192H210V212H46ZM46 228H210V248H46Z"/>`;

const marks = [
  ['a-placa', placa, 'A — Placa', 'La placa patente con el signo “=”: aquí está el total para circular.'],
  ['b-ruta', ruta, 'B — Ruta', 'Una C hecha camino: del precio a la calle.'],
  ['c-total', total, 'C — Total', 'Una rueda sobre la doble línea con que se cierra un total.'],
];
for (const [name, body] of marks) writeFileSync(new URL(`${name}.svg`, dir), svg(body));

const read = (body) => `data:image/svg+xml;base64,${Buffer.from(svg(body)).toString('base64')}`;
const card = ([, body, title, idea]) => `<section><h2>${title}</h2><img class="big" src="${read(body)}"><p>${idea}</p>
<div class="lock"><img src="${read(body)}">Cotizador vehicular</div><div class="lock dark"><img src="${read(body)}">Cotizador vehicular</div>
<div class="sizes">${[64, 32, 16].map((s) => `<img width="${s}" height="${s}" src="${read(body)}">`).join('')}</div></section>`;

const html = `<!doctype html><meta charset="utf-8">
<link href="https://fonts.googleapis.com/css2?family=Manrope:wght@500;800&display=swap" rel="stylesheet">
<style>body{margin:0;padding:32px;font:500 15px Manrope,sans-serif;background:#fff;color:#14171c;display:grid;grid-template-columns:repeat(3,360px);gap:32px}
section{border:1px solid #e3e5e9;border-radius:16px;padding:24px;display:flex;flex-direction:column;gap:20px}
h2{margin:0;font-size:18px;font-weight:800}p{margin:0;color:#3d434d;min-height:44px}.big{width:200px;height:200px;align-self:center}
.lock{display:flex;align-items:center;gap:12px;font-weight:800;font-size:22px;letter-spacing:-.02em}.lock img{width:44px;height:44px}
.sizes{display:flex;align-items:end;gap:20px}.dark{background:#14171c;border-radius:12px;padding:16px;color:#fff}.dark img{filter:invert(1)}</style>
${marks.map(card).join('')}`;

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1208, height: 600 } });
await page.setContent(html, { waitUntil: 'networkidle' });
await page.screenshot({ path: fileURLToPath(new URL('conceptos.png', dir)), fullPage: true });
await browser.close();
