/*
 * Prueba del flujo de Captura rápida (P7) con toques simulados a 390 px.
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/probar-captura.js [carpeta-capturas]
 */
const { chromium } = require('playwright');
const D = process.argv[2] || 'capturas'; require('fs').mkdirSync(D, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 1 });
  const p = await c.newPage();
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html#/';
  await p.goto(B + 'captura'); await p.waitForTimeout(200);
  ok(await p.locator('.lista-actividades li').count() === 3, 'inicio: 3 actividades sin calificar');
  await p.locator('.actividad-opcion').first().tap(); await p.waitForTimeout(200);
  const ruta = await p.evaluate(() => location.hash);
  ok(/#\/captura\/\w+\/\w+-act8/.test(ruta), 'abre la captura: ' + ruta);
  await p.goto(B + 'captura/2B/2B-act8'); await p.waitForTimeout(200);
  // tamaños de botones
  const chicos = await p.evaluate(() => [...document.querySelectorAll('.opciones-calificacion label, .opcion-ne, .cambiar-escala button')].filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; }).length);
  ok(chicos === 0, 'botones de calificación de 44 px o más (chicos: ' + chicos + ')');
  // califica 3 alumnos
  await p.locator('label[for="cal-2B-01-10"]').tap();
  await p.locator('label[for="cal-2B-02-5"]').tap();
  await p.locator('label[for="cal-2B-03-ne"]').tap();
  ok((await p.textContent('#avance-cuenta')) === '3 de 27 calificados', 'contador: ' + await p.textContent('#avance-cuenta'));
  ok((await p.textContent('#avance-promedio')).includes('Promedio 7.5'), 'promedio en vivo: ' + await p.textContent('#avance-promedio'));
  ok((await p.textContent('#ir-faltante')).includes('Faltan 24'), 'botón faltan');
  ok(await p.locator('.cambiar-escala button[data-escala="niveles"]').count() === 1, 'selector de escala visible');
  await p.locator('.cambiar-escala button[data-escala="niveles"]').tap(); await p.waitForTimeout(200);
  ok((await p.evaluate(() => Datos.actividades.find(a => a.id === '2B-act8').escala)) === '5a10', 'no cambia escala con marcas');
  // borrador: sale y vuelve
  await p.goto(B + 'captura/2B'); await p.waitForTimeout(200);
  ok((await p.textContent('.lista-actividades')).includes('Cambios sin guardar'), 'lista marca cambios sin guardar');
  await p.locator('a[href="#/captura/2B/2B-act8"]').tap(); await p.waitForTimeout(200);
  ok(await p.locator('#cal-2B-01-10').isChecked(), 'borrador restaurado');
  ok(await p.locator('#descartar-borrador').count() === 1, 'aviso de borrador');
  await p.locator('#ir-faltante').tap(); await p.waitForTimeout(600);
  ok(await p.evaluate(() => document.activeElement && document.activeElement.id) === 'cal-2B-04-5', 'ir al que falta enfoca alumno 4');
  await p.screenshot({ path: D + '/f1-captura.png' });
  await p.locator('#guardar-captura').tap(); await p.waitForTimeout(300);
  ok(await p.locator('#dialogo-faltan').evaluate(d => d.open), 'diálogo de faltantes abierto');
  ok((await p.textContent('#dialogo-texto')).includes('Faltan 24'), 'texto diálogo');
  await p.screenshot({ path: D + '/f2-dialogo.png' });
  await p.locator('#dialogo-ne').tap(); await p.waitForTimeout(300);
  ok((await p.evaluate(() => location.hash)) === '#/captura/2B/2B-act8/resumen', 'va al resumen');
  const st = await p.evaluate(() => { const v = Datos.calificaciones['2B-act8']; return { n: Object.keys(v).length, ne: Object.values(v).filter(x => x === null).length, cal: Datos.actividades.find(a => a.id === '2B-act8').calificada }; });
  ok(st.n === 27 && st.ne === 25 && st.cal, 'guardado completo: ' + JSON.stringify(st));
  await p.screenshot({ path: D + '/f3-resumen.png', fullPage: true });
  await p.locator('#boton-regresar').tap(); await p.waitForTimeout(200);
  ok((await p.evaluate(() => location.hash)) === '#/captura/2B', 'regresar desde resumen va al grupo');
  // Mi día ya no avisa 2B act8
  await p.goto(B + 'hoy'); await p.waitForTimeout(200);
  ok(!(await p.textContent('#contenido')).includes('transistor'), 'Mi día ya no la pide');
  // Nueva actividad con niveles
  await p.goto(B + 'captura/1A/nueva'); await p.waitForTimeout(200);
  await p.locator('button[type=submit]').tap(); await p.waitForTimeout(100);
  ok((await p.textContent('#nueva-error')).includes('Escribe'), 'valida nombre vacío');
  await p.fill('#nueva-nombre', 'revisión de cuaderno 1'); await p.locator('button[type=submit]').tap(); await p.waitForTimeout(100);
  ok((await p.textContent('#nueva-error')).includes('Ya tienes'), 'valida repetido');
  await p.fill('#nueva-nombre', 'Exposición: el diodo');
  await p.selectOption('#nueva-criterio', 'participacion');
  await p.locator('label[for="escala-niveles"]').tap();
  await p.screenshot({ path: D + '/f4-nueva.png' });
  await p.locator('button[type=submit]').tap(); await p.waitForTimeout(300);
  const h = await p.evaluate(() => location.hash);
  ok(/#\/captura\/1A\/1A-act9$/.test(h), 'creada: ' + h);
  ok(await p.locator('.opciones-niveles').count() === 28, 'escala de niveles');
  const n = await p.locator('.fila-captura').count();
  for (let i = 1; i <= n; i++) {
    const id = '1A-' + String(i).padStart(2, '0');
    await p.locator(`label[for="cal-${id}-${(i % 4) + 1}"]`).tap();
  }
  ok((await p.textContent('#ir-faltante')).includes('Todos'), 'todos calificados');
  await p.screenshot({ path: D + '/f5-niveles.png' });
  await p.locator('#guardar-captura').tap(); await p.waitForTimeout(300);
  ok((await p.evaluate(() => location.hash)).endsWith('/resumen'), 'guarda sin diálogo cuando están todos');
  ok((await p.textContent('#contenido')).includes('Requieren apoyo'), 'resumen niveles');
  await p.screenshot({ path: D + '/f6-resumen-niveles.png', fullPage: true });
  // guardar avance parcial
  await p.goto(B + 'captura/3A/3A-act8'); await p.waitForTimeout(200);
  await p.locator('#guardar-captura').tap(); await p.waitForTimeout(200);
  ok(!(await p.locator('#dialogo-faltan').evaluate(d => d.open)), 'sin marcas no abre diálogo');
  await p.locator('label[for="cal-3A-01-8"]').tap();
  await p.locator('#guardar-captura').tap(); await p.waitForTimeout(200);
  await p.locator('#dialogo-avance').tap(); await p.waitForTimeout(300);
  ok((await p.textContent('#contenido')).includes('Avance guardado: 1 de 26'), 'avance parcial');
  ok(!(await p.evaluate(() => Datos.actividades.find(a => a.id === '3A-act8').calificada)), 'parcial sigue pendiente');
  await p.goto(B + 'captura/3A/3A-act8'); await p.waitForTimeout(200);
  ok(await p.locator('.cambiar-escala').count() === 0, 'ya no deja cambiar escala con avance');
  // cambio de escala en una sin nada (crear otra)
  await p.goto(B + 'captura/2B/nueva'); await p.waitForTimeout(200);
  await p.fill('#nueva-nombre', 'Tarea 1'); await p.locator('button[type=submit]').tap(); await p.waitForTimeout(300);
  await p.locator('.cambiar-escala button[data-escala="niveles"]').tap(); await p.waitForTimeout(300);
  ok(await p.locator('.opciones-niveles').count() > 0, 'cambia a niveles sin marcas');
  // rutas inválidas
  await p.goto(B + 'captura/9Z'); await p.waitForTimeout(200);
  ok((await p.textContent('#contenido')).includes('No encontramos ese grupo'), 'grupo inválido');
  await p.goto(B + 'captura/1A/xx'); await p.waitForTimeout(200);
  ok((await p.textContent('#contenido')).includes('No encontramos esa actividad'), 'actividad inválida');
  await p.goto(B + 'captura/2B/1A-act1'); await p.waitForTimeout(200);
  ok((await p.textContent('#contenido')).includes('No encontramos esa actividad'), 'actividad de otro grupo');
  // escritorio
  const c2 = await b.newContext({ viewport: { width: 1280, height: 800 } });
  const p2 = await c2.newPage(); p2.on('pageerror', e => errores.push(e.message));
  await p2.goto(B + 'captura/1A/1A-act4'); await p2.waitForTimeout(300);
  await p2.screenshot({ path: D + '/f7-pc.png' });

  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'SIN ERRORES');
  await b.close();
})();
