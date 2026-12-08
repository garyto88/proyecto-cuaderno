/*
 * Prueba de "Planes y precios" (P13): precio, lo que incluye y el botón "Me interesa"
 * con la encuesta vacía (mensaje amable) y con un enlace puesto en js/config.js.
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/probar-precios.js [carpeta-capturas]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const opciones = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-MX', serviceWorkers: 'block' };
  const errores = [];
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  const vigilar = p => { p.on('pageerror', e => errores.push(e.message)); p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); }); };
  const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html#/';

  // 1. Encuesta sin configurar (como viene en el repositorio)
  let c = await b.newContext(opciones); let p = await c.newPage(); vigilar(p);
  await p.goto(B + 'mas'); await p.waitForTimeout(200);
  ok((await p.locator('a[href="#/precios"] .insignia').count()) === 0, 'menú Más sin "Próximamente" en precios');
  await p.locator('a[href="#/precios"]').tap(); await p.waitForTimeout(200);
  ok((await p.textContent('#titulo-pantalla')).trim() === 'Planes y precios', 'título');
  ok((await p.textContent('.plan-cifra')).replace(/\s/g, '') === '$99MXNalmes', 'precio $99 MXN al mes');
  ok((await p.textContent('.plan-dia')).includes('$3.30'), 'equivale a unos $3.30 al día');
  ok(await p.locator('.plan-incluye li').count() === 5, '5 cosas que incluye');
  ok(await p.locator('.comparacion-fila').count() === 4, '4 filas de "Lo que cambia en tu semana"');
  const btn = p.locator('#me-interesa');
  ok((await btn.evaluate(e => e.tagName)) === 'BUTTON', 'sin enlace, "Me interesa" es un botón');
  ok(!(await p.locator('#mensaje-encuesta').isVisible()), 'mensaje oculto al inicio');
  await p.screenshot({ path: D + '/precios-1.png', fullPage: true });
  await btn.tap(); await p.waitForTimeout(150);
  ok(await p.locator('#mensaje-encuesta').isVisible() && (await p.textContent('#mensaje-encuesta')).includes('todavía no está lista'), 'muestra el mensaje amable');
  ok(p.url().endsWith('#/precios') && c.pages().length === 1, 'no sale de la página ni abre otra');
  await p.screenshot({ path: D + '/precios-2-mensaje.png' });
  // Regresar vuelve a Más; desde Acerca de también se llega
  await p.locator('#boton-regresar').tap(); await p.waitForTimeout(200);
  ok(p.url().endsWith('#/mas'), 'Regresar vuelve a Más');
  await p.goto(B + 'acerca'); await p.waitForTimeout(200);
  await p.locator('a[href="#/precios"]').tap(); await p.waitForTimeout(200);
  ok(p.url().endsWith('#/precios'), 'el botón de "Acerca de" lleva a precios');
  await c.close();

  // 2. Con enlace puesto por Edgar (sin https:// a propósito)
  c = await b.newContext(opciones); p = await c.newPage(); vigilar(p);
  await p.route('**/js/config.js', r => r.fulfill({ contentType: 'text/javascript', body: "var URL_ENCUESTA = ' forms.gle/Ejemplo123 ';" }));
  await p.goto(B + 'precios'); await p.waitForTimeout(250);
  const a = p.locator('#me-interesa');
  ok((await a.evaluate(e => e.tagName)) === 'A', 'con enlace, "Me interesa" es un enlace');
  ok((await a.getAttribute('href')) === 'https://forms.gle/Ejemplo123', 'agrega https:// y quita espacios');
  ok((await a.getAttribute('target')) === '_blank' && (await a.getAttribute('rel')) === 'noopener', 'abre en otra pestaña de forma segura');
  await p.route('https://forms.gle/**', r => r.fulfill({ contentType: 'text/html', body: '<title>Encuesta</title>ok' }));
  const [nueva] = await Promise.all([c.waitForEvent('page'), a.tap()]);
  await nueva.waitForLoadState();
  ok(nueva.url() === 'https://forms.gle/Ejemplo123', 'abre la encuesta');
  await c.close();

  // 3. Escritorio
  c = await b.newContext({ viewport: { width: 1280, height: 800 }, serviceWorkers: 'block' }); p = await c.newPage(); vigilar(p);
  await p.goto(B + 'precios'); await p.waitForTimeout(250);
  await p.screenshot({ path: D + '/precios-pc.png', fullPage: true });
  await b.close();
  console.log(errores.length ? '\nProblemas: ' + errores.join(' | ') : '\nSin fallas');
  process.exit(errores.length ? 1 : 0);
})();
