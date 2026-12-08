/*
 * Prueba del recorrido de bienvenida (P23): sale la primera vez al entrar a la demostración,
 * avanza y retrocede (botones, puntos, teclado y deslizar), se puede saltar (botón y Esc),
 * no vuelve a salir y se puede volver a ver desde Más.
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/probar-bienvenida.js [carpeta-capturas]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html';

(async () => {
  const b = await chromium.launch();
  const errores = [];
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  const nuevo = async (opc) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-MX', serviceWorkers: 'block' }, opc || {}));
    const p = await c.newPage();
    p.on('pageerror', e => errores.push('JS: ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errores.push('consola: ' + m.text()); });
    return { c, p };
  };
  const espera = (p, ms) => p.waitForTimeout(ms || 450);
  const abierto = p => p.evaluate(() => !!document.querySelector('.dialogo-bienvenida[open]'));
  const tituloPaso = p => p.textContent('#bienvenida-titulo');

  let { c, p } = await nuevo();
  await p.goto(B); await espera(p, 300);
  ok(!(await abierto(p)), 'no sale en la pantalla de entrada');
  await p.locator('#probar-demo').tap(); await espera(p);
  ok(await abierto(p) && (await p.textContent('#titulo-pantalla')).trim() === 'Mi día', 'al tocar "Probar la demostración" sale el recorrido sobre Mi día');
  ok((await tituloPaso(p)) === 'Bienvenido a Proyecto Cuaderno' && (await p.textContent('.bienvenida-contador')) === 'Paso 1 de 5', 'paso 1 de 5');
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id === 'bienvenida-titulo'), 'el foco queda en el título del paso');
  ok(await p.locator('[data-accion="anterior"]').isDisabled(), 'en el paso 1 "Anterior" está desactivado');
  await p.screenshot({ path: D + '/bienvenida-1.png' });
  await p.locator('[data-accion="siguiente"]').tap(); await espera(p, 300);
  ok((await p.textContent('.bienvenida-contador')) === 'Paso 2 de 5', 'Siguiente → paso 2');
  await p.keyboard.press('ArrowRight'); await espera(p, 300);
  ok((await p.textContent('.bienvenida-contador')) === 'Paso 3 de 5', 'flecha derecha → paso 3');
  await p.keyboard.press('ArrowLeft'); await espera(p, 300);
  ok((await p.textContent('.bienvenida-contador')) === 'Paso 2 de 5', 'flecha izquierda → paso 2');
  // Deslizar a la izquierda (siguiente)
  await p.evaluate(() => {
    const d = document.querySelector('.dialogo-bienvenida');
    const t = (x) => new Touch({ identifier: 1, target: d, clientX: x, clientY: 400 });
    d.dispatchEvent(new TouchEvent('touchstart', { touches: [t(300)], changedTouches: [t(300)], bubbles: true }));
    d.dispatchEvent(new TouchEvent('touchend', { touches: [], changedTouches: [t(120)], bubbles: true }));
  }); await espera(p, 300);
  ok((await p.textContent('.bienvenida-contador')) === 'Paso 3 de 5', 'deslizar a la izquierda → paso 3');
  await p.locator('.bienvenida-punto').nth(4).tap(); await espera(p, 300);
  ok((await p.textContent('.bienvenida-contador')) === 'Paso 5 de 5' && (await p.textContent('[data-accion="siguiente"]')) === '¡Empezar!', 'punto 5 → último paso con "¡Empezar!"');
  ok(!(await p.locator('.bienvenida-saltar').isVisible()), 'en el último paso no se muestra "Saltar"');
  await p.screenshot({ path: D + '/bienvenida-5.png' });
  await p.locator('[data-accion="siguiente"]').tap(); await espera(p, 300);
  ok(!(await abierto(p)), '"¡Empezar!" cierra el recorrido');
  ok(await p.evaluate(() => localStorage.getItem('cuaderno.bienvenida-vista')) === '1', 'queda recordado');
  // No vuelve a salir
  await p.goto(B + '#/entrada'); await p.reload(); await espera(p, 300);
  await p.locator('#probar-demo').tap(); await espera(p);
  ok(!(await abierto(p)), 'la segunda vez ya no sale');
  // Volver a verlo desde Más
  await p.goto(B + '#/mas'); await espera(p, 300);
  await p.locator('#ver-recorrido').tap(); await espera(p);
  ok(await abierto(p) && (await p.textContent('.bienvenida-contador')) === 'Paso 1 de 5', 'Más → "Ver recorrido" lo abre desde el paso 1');
  await p.keyboard.press('Escape'); await espera(p, 300);
  ok(!(await abierto(p)), 'Esc lo cierra');

  // Cambiar de pantalla (botón Atrás) cierra el recorrido
  await p.goto(B + '#/hoy'); await espera(p, 300);
  await p.goto(B + '#/mas'); await espera(p, 300);
  await p.locator('#ver-recorrido').tap(); await espera(p);
  await p.goBack(); await espera(p, 300);
  ok(!(await abierto(p)), 'el botón Atrás cierra el recorrido');
  await c.close();

  // Saltar en el primer paso
  ({ c, p } = await nuevo());
  await p.goto(B); await espera(p, 300);
  await p.locator('#probar-demo').tap(); await espera(p);
  await p.locator('.bienvenida-saltar').tap(); await espera(p, 300);
  ok(!(await abierto(p)) && await p.evaluate(() => localStorage.getItem('cuaderno.bienvenida-vista')) === '1', '"Saltar" cierra y queda recordado');
  // Enlace directo: no sale
  await c.close();
  ({ c, p } = await nuevo());
  await p.goto(B + '#/grupos'); await espera(p);
  ok(!(await abierto(p)), 'quien llega por un enlace directo no ve el recorrido');
  await c.close();

  // Escritorio
  ({ c, p } = await nuevo({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false }));
  await p.goto(B); await espera(p, 300);
  await p.locator('#probar-demo').click(); await espera(p);
  ok(await abierto(p), 'en escritorio también sale');
  await p.screenshot({ path: D + '/bienvenida-pc.png' });
  const caja = await p.locator('.dialogo-bienvenida').boundingBox();
  ok(caja.width <= 440 && caja.x > 300, 'ventana centrada y de ancho moderado en escritorio');
  await c.close();

  await b.close();
  if (errores.length) { console.log('\nERRORES:\n' + errores.join('\n')); process.exit(1); }
  console.log('\nTodo bien.');
})().catch(e => { console.error(e); process.exit(1); });
