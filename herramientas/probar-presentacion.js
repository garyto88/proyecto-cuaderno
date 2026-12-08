/*
 * Prueba de la página de presentación (P24): secciones, capturas que cargan, precio,
 * botones "Probar la demostración" y que no desborde a 360/390 px ni en escritorio.
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/probar-presentacion.js [carpeta-capturas]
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
  for (const [nombre, ancho, alto, movil] of [['360', 360, 740, true], ['390', 390, 844, true], ['pc', 1280, 800, false]]) {
    const c = await b.newContext({ viewport: { width: ancho, height: alto }, isMobile: movil, hasTouch: movil, locale: 'es-MX', serviceWorkers: 'block' });
    const p = await c.newPage();
    p.on('pageerror', e => errores.push('JS: ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errores.push('consola: ' + m.text()); });
    p.on('response', r => { if (r.status() >= 400) errores.push('HTTP ' + r.status() + ' ' + r.url()); });
    await p.goto(B); await p.waitForTimeout(300);
    const t = await p.textContent('#contenido');
    ok((await p.textContent('.hero-titulo')).includes('Pasa lista, saca promedios y planea tu clase desde el celular'), `[${nombre}] titular`);
    ok(await p.locator('.lista-dolores li').count() === 3 && await p.locator('.beneficio').count() === 3, `[${nombre}] problema (3) y 3 beneficios`);
    ok(t.includes('$99') && t.includes('MXN al mes') && t.includes('no se cobra nada'), `[${nombre}] precio de prueba y aviso de que no se cobra`);
    ok(await p.locator('#probar-demo').isVisible(), `[${nombre}] botón principal visible sin desplazarse`);
    const enPantalla = await p.locator('#probar-demo').evaluate(e => e.getBoundingClientRect().bottom <= window.innerHeight);
    ok(enPantalla, `[${nombre}] "Probar la demostración" cabe en la primera pantalla`);
    for (let y = 0; y < 7000; y += 400) { await p.evaluate(v => window.scrollTo(0, v), y); await p.waitForTimeout(60); }
    await p.waitForTimeout(400);
    const imgs = await p.evaluate(() => Array.from(document.querySelectorAll('.captura-telefono img')).map(i => ({ ok: i.complete && i.naturalWidth === 585, alt: i.alt })));
    ok(imgs.length === 4 && imgs.every(i => i.ok && i.alt.length > 20), `[${nombre}] 4 capturas cargadas con texto alternativo`);
    ok(await p.evaluate(() => document.documentElement.scrollWidth) <= ancho, `[${nombre}] sin desbordamiento`);
    const chicos = await p.evaluate(() => Array.from(document.querySelectorAll('.presentacion a.boton, .presentacion button')).filter(e => e.getBoundingClientRect().height < 44).length);
    ok(chicos === 0, `[${nombre}] botones de 44 px o más`);
    await p.screenshot({ path: `${D}/presentacion-${nombre}.png`, fullPage: true });
    if (nombre === '390') {
      await p.locator('#probar-demo-2').tap(); await p.waitForTimeout(700);
      ok((await p.textContent('#titulo-pantalla')).trim() === 'Mi día' && await p.evaluate(() => !!document.querySelector('.dialogo-bienvenida[open]')), 'el botón final abre Mi día con el recorrido de bienvenida');
      await p.goto(B + '#/entrada'); await p.waitForTimeout(300);
      await p.locator('.presentacion-precio a').tap(); await p.waitForTimeout(300);
      ok((await p.textContent('#titulo-pantalla')).trim() === 'Planes y precios', '"Ver qué incluye" abre Planes y precios');
    }
    await c.close();
  }
  await b.close();
  if (errores.length) { console.log('\nERRORES:\n' + errores.join('\n')); process.exit(1); }
  console.log('\nTodo bien.');
})().catch(e => { console.error(e); process.exit(1); });
