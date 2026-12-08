/*
 * Genera las capturas de la página de presentación (P24) en imagenes/pantallas/*.webp.
 * Son pantallas de la DEMOSTRACIÓN (alumnos inventados), a 390 px, con el reloj fijo en un
 * martes a las 8:00 para que Mi día se vea con una clase "Ahora".
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/generar-capturas-presentacion.js
 * Necesita Playwright y sharp (npm install -g sharp).
 */
const { chromium } = require('playwright');
const sharp = require('sharp');
const path = require('path');
const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html#/';
const SALIDA = path.join(__dirname, '..', 'imagenes', 'pantallas');
const PANTALLAS = [
  { ruta: 'hoy', archivo: 'mi-dia' },
  { ruta: 'lista/2B', archivo: 'pase-de-lista', antes: async p => { await p.locator('.fila-lista').nth(2).locator('label.opcion-F').click(); await p.locator('.fila-lista').nth(5).locator('label.opcion-R').click(); } },
  { ruta: 'trimestre/2B', archivo: 'trimestre' },
  { ruta: 'reporte/2B/2B-08', archivo: 'reporte' }
];
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 780 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true, locale: 'es-MX', serviceWorkers: 'block' });
  await c.clock.setFixedTime(new Date('2026-12-08T08:05:00'));
  const p = await c.newPage();
  await p.goto(B + 'hoy');
  await p.evaluate(() => localStorage.setItem('cuaderno.bienvenida-vista', '1'));
  for (const s of PANTALLAS) {
    await p.goto(B + s.ruta); await p.waitForTimeout(400);
    if (s.antes) { await s.antes(p); await p.waitForTimeout(200); }
    await p.evaluate(() => window.scrollTo(0, 0));
    const png = await p.screenshot();
    const destino = path.join(SALIDA, s.archivo + '.webp');
    await sharp(png).resize(390 * 1.5).webp({ quality: 72 }).toFile(destino);
    console.log(destino);
  }
  await b.close();
})();
