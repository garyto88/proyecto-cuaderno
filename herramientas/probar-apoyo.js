/*
 * Prueba de "Alumnos que necesitan apoyo" (P9): niveles, filtro por grupo y mensaje para la familia.
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/probar-apoyo.js [carpeta-capturas]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true });
  await c.grantPermissions(['clipboard-read', 'clipboard-write'], { origin: new URL(process.env.BASE || 'http://localhost:8123/').origin });
  const p = await c.newPage();
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html#/';

  // Desde Mi día
  await p.goto(B + 'hoy'); await p.waitForTimeout(200);
  await p.locator('a[href="#/apoyo"]').tap(); await p.waitForTimeout(300);
  ok((await p.textContent('#titulo-pantalla')) === 'Niveles de apoyo', 'Mi día lleva a Niveles de apoyo');
  await p.screenshot({ path: D + '/a1-inicio.png' });

  const cuentas = await p.$$eval('.resumen-nivel strong', xs => xs.map(x => +x.textContent));
  ok(cuentas.reduce((s, n) => s + n, 0) === 81, 'los 3 niveles suman 81 alumnos: ' + cuentas.join('+'));
  const filas = await p.$$eval('.seccion-nivel', ds => ds.map(d => d.querySelectorAll('.fila-apoyo').length));
  ok(JSON.stringify(filas) === JSON.stringify(cuentas), 'cada sección lista a sus alumnos');
  // Los casos fijos de 3 faltas seguidas deben estar en apoyo.
  const apoyoTxt = await p.textContent('#nivel-apoyo');
  const casos = await p.evaluate(() => ['2B-04', '2B-11', '2B-19', '1A-15', '3A-08'].map(id => Datos.nombreLista(Datos.alumno(id))));
  ok(casos.every(n => apoyoTxt.includes(n)), 'casos fijos (faltas seguidas y bajo promedio) aparecen en apoyo');
  // Regla: nadie de avanzado con promedio < 9
  const regla = await p.evaluate(() => Datos.alumnos.every(a => { const r = Calculos.alumno(a.id); const n = Calculos.nivel(r);
    if (n.nivel === 'avanzado') return r.promedio >= 9 && r.noEntregadas === 0 && n.asistencia >= 90;
    if (n.nivel === 'esperado') return r.promedio >= 7 && n.asistencia >= 80 && n.faltasSeguidas < 3 && r.noEntregadas < 3;
    return n.motivos.length > 0; }));
  ok(regla, 'los niveles respetan los umbrales en los 81 alumnos');

  // Botón del resumen abre y lleva a "Nivel esperado"
  ok(!(await p.locator('#nivel-esperado').evaluate(d => d.open)), 'esperado empieza cerrado');
  await p.locator('[data-ir="esperado"]').tap(); await p.waitForTimeout(700);
  ok(await p.locator('#nivel-esperado').evaluate(d => d.open), 'tocar el resumen abre la sección');

  // Mensaje a la familia
  await p.goto(B + 'apoyo/2B'); await p.waitForTimeout(300);
  ok((await p.textContent('#titulo-pantalla')) === 'Apoyo 2° B', 'filtro por grupo');
  const total2B = (await p.$$eval('.resumen-nivel strong', xs => xs.map(x => +x.textContent))).reduce((s, n) => s + n, 0);
  ok(total2B === 27, '2° B suma 27');
  const boton = p.locator('[data-mensaje="2B-11"]');
  await boton.scrollIntoViewIfNeeded(); await boton.tap(); await p.waitForTimeout(300);
  ok(await p.locator('#dialogo-mensaje').evaluate(d => d.open), 'abre el mensaje');
  const texto = await p.inputValue('#mensaje-texto');
  ok(/faltas seguidas/.test(texto) && texto.includes('2° B') && texto.includes('Secundaria Técnica Ejemplo'), 'mensaje con motivos, grupo y escuela');
  console.log('   «' + texto.replace(/\n+/g, ' ') + '»');
  await p.screenshot({ path: D + '/a2-mensaje.png' });
  await p.locator('#mensaje-copiar').tap(); await p.waitForTimeout(300);
  ok(!(await p.locator('#dialogo-mensaje').evaluate(d => d.open)), 'se cierra al copiar');
  ok((await p.textContent('#aviso-flotante')).includes('copiado'), 'aviso de copiado');
  ok((await p.evaluate(() => navigator.clipboard.readText())) === texto, 'el portapapeles tiene el mensaje');

  // Grupo inválido
  await p.goto(B + 'apoyo/9Z'); await p.waitForTimeout(200);
  ok((await p.textContent('#contenido')).includes('No encontramos ese grupo'), 'grupo inválido');
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'SIN ERRORES');
  await b.close();
})();
