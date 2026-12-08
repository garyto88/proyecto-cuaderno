/*
 * Prueba del "Generador de exámenes" (P12): formulario, generación simulada, vista previa,
 * "Mostrar respuestas" y descarga del PDF.
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/probar-examenes.js [carpeta-capturas]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true, locale: 'es-MX' });
  const p = await c.newPage();
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html#/';

  // Menú Planear: ya no dice "Próximamente"
  await p.goto(B + 'planear'); await p.waitForTimeout(200);
  ok((await p.locator('a[href="#/examenes"] .insignia').count()) === 0, 'menú sin "Próximamente" en Exámenes');
  await p.locator('a[href="#/examenes"]').tap(); await p.waitForTimeout(200);
  ok((await p.textContent('#titulo-pantalla')).trim() === 'Generador de exámenes', 'título de la pantalla');
  ok((await p.inputValue('#ex-temas')).split('\n').length === 5, 'formulario precargado con 5 temas');
  ok(await p.locator('.tipo-pregunta input:checked').count() === 3, 'los 3 tipos de pregunta marcados');

  // Validación
  await p.fill('#ex-temas', ' \n  \n');
  for (const l of await p.locator('.tipo-pregunta').all()) await l.tap();
  ok(await p.locator('.tipo-pregunta input:checked').count() === 0, 'se pueden desmarcar los tipos tocando la tarjeta');
  await p.locator('#ex-generar').tap(); await p.waitForTimeout(150);
  ok((await p.textContent('#ex-error')) === 'Escribe al menos un tema. Elige al menos un tipo de pregunta.', 'valida temas y tipos: ' + await p.textContent('#ex-error'));
  ok(await p.locator('#form-examen').isVisible(), 'no avanza si falta algo');

  // Cambios del docente
  await p.fill('#ex-temas', 'Ley de Ohm\nPotencia eléctrica');
  await p.locator('.tipo-pregunta').first().tap();
  ok((await p.textContent('#ex-error')) === '', 'el error se borra al corregir');
  await p.selectOption('#ex-grado', '3°');
  await p.locator('#ex-generar').tap(); await p.waitForTimeout(300);
  ok(await p.locator('#generando').isVisible(), 'muestra la espera de generación');
  await p.screenshot({ path: D + '/e1-generando.png' });
  await p.waitForTimeout(2200);
  ok((await p.evaluate(() => location.hash)) === '#/examenes/vista', 'llega a la vista previa');
  ok((await p.textContent('#titulo-pantalla')).trim() === 'Tu examen', 'título "Tu examen"');
  const aviso = (await p.textContent('.aviso-cambios')).trim();
  ok(aviso.includes('el grado, los temas y los tipos de pregunta'), 'avisa qué cambió: ' + aviso.slice(0, 80));
  ok((await p.textContent('.resultado-ok')).includes('17 preguntas, 20 puntos'), 'resumen 17 preguntas y 20 puntos');
  ok(await p.locator('.preguntas-examen > li').count() === 12, '10 de opción múltiple + 2 problemas');
  ok(await p.locator('.conceptos-examen li').count() === 5 && await p.locator('.descripciones-examen li').count() === 6, 'relaciona: 5 conceptos y 6 descripciones');
  ok(await p.locator('.figura-examen svg').count() === 2, 'dos dibujos (resistencia y divisor)');

  // Mostrar respuestas
  ok(await p.locator('.respuesta-docente:visible').count() === 0, 'respuestas ocultas al inicio');
  const sw = p.locator('#mostrar-respuestas');
  ok((await sw.getAttribute('role')) === 'switch' && (await sw.getAttribute('aria-checked')) === 'false', 'interruptor accesible apagado');
  await sw.tap(); await p.waitForTimeout(150);
  ok((await sw.getAttribute('aria-checked')) === 'true', 'interruptor encendido');
  const correctas = await p.$$eval('.opcion-correcta', els => els.map(e => e.querySelector('b').textContent));
  ok(correctas.join('') === 'b)d)c)a)c)b)d)a)b)c)', 'marca las 10 respuestas correctas: ' + correctas.join(''));
  ok(await p.locator('.opcion-correcta .respuesta-docente').first().isVisible(), 'texto "(respuesta correcta)" visible');
  const letras = await p.$$eval('.conceptos-examen .respuesta-docente', els => els.map(e => e.textContent.replace(/\W/g, '')).join(''));
  ok(letras === 'CEAFB', 'letras de relaciona: ' + letras);
  ok((await p.textContent('.hoja-examen')).includes('9 × 20 ÷ 30 = 6 V'), 'solución del problema 17');
  ok(await p.locator('.temas-examen').isVisible(), 'temas evaluados visibles');
  await p.locator('.preguntas-examen > li').nth(2).scrollIntoViewIfNeeded();
  await p.screenshot({ path: D + '/e2-respuestas.png' });
  // Teclado: Enter y espacio
  await sw.focus(); await p.keyboard.press('Space'); await p.waitForTimeout(100);
  ok((await sw.getAttribute('aria-checked')) === 'false' && await p.locator('.respuesta-docente:visible').count() === 0, 'espacio lo apaga y se ocultan las respuestas');

  // Descarga
  const [descarga] = await Promise.all([p.waitForEvent('download'), p.locator('#descargar-pdf').tap()]);
  ok(descarga.suggestedFilename() === 'examen-ejemplo.pdf', 'nombre del PDF');
  await descarga.saveAs(D + '/descargado.pdf');
  ok(fs.readFileSync(D + '/descargado.pdf').equals(fs.readFileSync('ejemplos/examen-ejemplo.pdf')), 'el archivo descargado es el del repositorio');

  // Regresar conserva lo escrito; sin cambios no hay aviso
  await p.locator('#boton-regresar').tap(); await p.waitForTimeout(200);
  ok((await p.inputValue('#ex-temas')) === 'Ley de Ohm\nPotencia eléctrica', 'el formulario conserva lo escrito');
  ok(await p.locator('a[href="#/examenes/vista"]').count() === 1, 'enlace al último examen');
  await p.evaluate(() => location.reload()); await p.waitForTimeout(400);
  await p.locator('#ex-generar').tap(); await p.waitForTimeout(2600);
  ok(await p.locator('.aviso-cambios').count() === 0, 'sin cambios no aparece el aviso');
  await p.locator('#boton-regresar').tap(); await p.waitForTimeout(200);
  ok((await p.evaluate(() => location.hash)) === '#/examenes', 'Regresar desde la vista lleva al formulario');
  await p.locator('#boton-regresar').tap(); await p.waitForTimeout(200);
  ok((await p.evaluate(() => location.hash)) === '#/planear', 'Regresar desde el formulario lleva a Planear');

  await b.close();
  console.log(errores.length ? '\nProblemas: ' + errores.length : '\nSin fallas');
  process.exit(errores.length ? 1 : 0);
})();
