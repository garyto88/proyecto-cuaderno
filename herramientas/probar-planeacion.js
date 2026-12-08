/*
 * Prueba de "Planeación con IA" (P10): formulario, generación simulada, vista previa y descarga del Word.
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/probar-planeacion.js [carpeta-capturas]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true });
  const p = await c.newPage();
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html#/';

  await p.goto(B + 'planear'); await p.waitForTimeout(200);
  ok((await p.locator('a[href="#/planeacion"] .insignia').count()) === 0, 'menú sin "Próximamente" en Planeación');
  await p.locator('a[href="#/planeacion"]').tap(); await p.waitForTimeout(200);
  ok((await p.inputValue('#pl-contenido')).startsWith('Usos e implicaciones'), 'formulario precargado');

  // Validación
  await p.fill('#pl-pda', ''); await p.fill('#pl-semana', '  ');
  await p.locator('#pl-generar').tap(); await p.waitForTimeout(150);
  ok((await p.textContent('#pl-error')) === 'Falta escribir el PDA y la semana.', 'valida campos vacíos: ' + await p.textContent('#pl-error'));
  // Cambios del docente
  await p.fill('#pl-pda', 'Mi PDA de prueba'); await p.fill('#pl-semana', 'Semana 20');
  await p.selectOption('#pl-grado', '3°');
  await p.locator('[data-sesiones="1"]').tap(); await p.locator('[data-sesiones="1"]').tap();
  ok((await p.textContent('#pl-sesiones')) === '5', 'contador de sesiones');
  await p.locator('#pl-generar').tap(); await p.waitForTimeout(300);
  ok(await p.locator('#generando').isVisible(), 'muestra la espera de generación');
  await p.screenshot({ path: D + '/p1-generando.png' });
  await p.waitForTimeout(2200);
  ok((await p.evaluate(() => location.hash)) === '#/planeacion/vista', 'llega a la vista previa');
  const aviso = await p.textContent('.aviso-cambios');
  ok(aviso.includes('grado, PDA, semana y número de sesiones'), 'avisa qué cambió: ' + aviso.trim().slice(0, 70));
  ok(await p.locator('.sesion-plan').count() === 3 && await p.locator('.sesion-plan[open]').count() === 1, '3 sesiones, la primera abierta');
  await p.screenshot({ path: D + '/p2-vista.png' });

  // Descarga
  const [descarga] = await Promise.all([p.waitForEvent('download'), p.locator('#descargar-word').tap()]);
  ok(descarga.suggestedFilename() === 'planeacion-tecnologia-2.docx', 'nombre del Word');
  await descarga.saveAs(D + '/descargada.docx');
  const igual = fs.readFileSync(D + '/descargada.docx').equals(fs.readFileSync('ejemplos/planeacion-tecnologia-2.docx'));
  ok(igual, 'el archivo descargado es el del repositorio');

  // Regresar y datos conservados; sin cambios no hay aviso
  await p.locator('#boton-regresar').tap(); await p.waitForTimeout(200);
  ok((await p.inputValue('#pl-pda')) === 'Mi PDA de prueba', 'el formulario conserva lo escrito');
  ok(await p.locator('a[href="#/planeacion/vista"]').count() === 1, 'enlace a la última planeación');
  await p.evaluate(() => location.reload()); await p.waitForTimeout(400);
  await p.locator('#pl-generar').tap(); await p.waitForTimeout(2600);
  ok(await p.locator('.aviso-cambios').count() === 0, 'sin cambios no aparece el aviso');
  // P11: actividades por niveles (pestañas)
  ok(await p.locator('#panel-esperado').isVisible() && !(await p.locator('#panel-apoyo').isVisible()), 'empieza en la versión esperada');
  await p.locator('#pestana-apoyo').tap(); await p.waitForTimeout(100);
  ok(await p.locator('#panel-apoyo').isVisible() && (await p.getAttribute('#pestana-apoyo', 'aria-selected')) === 'true', 'toque en Apoyo muestra su versión');
  await p.locator('#pestana-apoyo').focus(); await p.keyboard.press('ArrowLeft'); await p.waitForTimeout(100);
  ok(await p.locator('#panel-avanzado').isVisible() && (await p.evaluate(() => document.activeElement.id)) === 'pestana-avanzado', 'flecha izquierda da la vuelta a Avanzado');
  await p.locator('#panel-avanzado').scrollIntoViewIfNeeded();
  await p.screenshot({ path: D + '/p3-niveles.png' });
  // Enlace desde "Alumnos que necesitan apoyo"
  await p.goto(B + 'apoyo'); await p.waitForTimeout(200);
  await p.locator('a[href="#/planeacion/vista/niveles/apoyo"]').tap(); await p.waitForTimeout(400);
  ok(await p.locator('#panel-apoyo').isVisible(), 'el enlace de apoyo abre la versión de apoyo');
  const y = await p.evaluate(() => document.querySelector('#niveles-plan').getBoundingClientRect().top);
  ok(y >= 0 && y < 300, 'lleva directo a la sección de niveles (top ' + Math.round(y) + ')');
  await p.locator('#boton-regresar').tap(); await p.waitForTimeout(300);
  ok((await p.evaluate(() => location.hash)) === '#/apoyo', 'Regresar vuelve a apoyo');
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'SIN ERRORES');
  await b.close();
})();
