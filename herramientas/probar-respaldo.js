/*
 * Prueba de respaldo y exportación (P19): descargar el respaldo .json, restaurarlo en "otro teléfono"
 * (otro navegador limpio), archivos que no son respaldo, recordatorio de respaldo y Excel de asistencia.
 * SheetJS se sirve desde una copia local (igual que probar-trimestre.js).
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) SHEETJS=ruta/xlsx.full.min.js node herramientas/probar-respaldo.js [carpeta-salida]
 * Después revisa el Excel con:  python3 herramientas/revisar-excel-asistencia.py [carpeta-salida]/asistencia.xlsx
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html#/';
if (!process.env.SHEETJS) { console.log('Falta SHEETJS=ruta/xlsx.full.min.js'); process.exit(2); }

(async () => {
  const b = await chromium.launch();
  const errores = [];
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  let cdn = true;
  const nuevo = async () => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-MX', serviceWorkers: 'block', acceptDownloads: true });
    const p = await c.newPage();
    p.on('pageerror', e => errores.push('JS: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errores.push('consola: ' + m.text()); });
    await p.route('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/**', r => cdn ? r.fulfill({ path: process.env.SHEETJS, contentType: 'application/javascript' }) : r.abort());
    return { c, p };
  };
  const espera = p => p.waitForTimeout(250);
  const titulo = async p => (await p.textContent('#titulo-pantalla')).trim();

  // ---------- Teléfono 1: datos y respaldo ----------
  let { c, p } = await nuevo();
  await p.goto(B + 'hoy'); await espera(p);
  await p.evaluate(() => {
    localStorage.clear(); Almacen._reiniciarMemoria();
    const g1 = Almacen.crearGrupo({ nombre: '2° B', asignatura: 'Tecnología', color: '#2E7D32' }).grupo;
    Almacen.agregarAlumnos(g1.id, [{ nombre: 'Ávila Peña Ana', numero: 1 }, { nombre: 'Beltrán Ruiz Luis', numero: 2 }, { nombre: 'Castro Díaz Eva', numero: 4 }]);
    const [a, l, e] = Almacen.alumnosDe(g1.id);
    Almacen.guardarLista(g1.id, '2026-12-01', { [a.id]: 'A', [l.id]: 'F', [e.id]: 'R' });
    Almacen.guardarLista(g1.id, '2026-12-02', { [a.id]: 'J', [l.id]: 'F', [e.id]: 'A' });
    Almacen.guardarLista(g1.id, '2026-12-03', { [a.id]: 'A', [l.id]: 'A', [e.id]: 'A' });
    const g2 = Almacen.crearGrupo({ nombre: 'Robót.: 3/A [x]?' }).grupo;
    Almacen.agregarAlumnos(g2.id, ['Ñúñez Óscar']);
    Almacen.ponerModo('real');
  });
  await p.goto(B + 'mis-grupos'); await espera(p);
  ok((await p.textContent('.aviso-respaldo')).includes('Todavía no tienes un respaldo'), 'Mis grupos recuerda hacer un respaldo (3 listas, ninguno)');
  ok(await p.locator('a.opcion-menu[href="#/mi-respaldo"]').count() === 1, 'Mis grupos tiene "Respaldo y Excel"');
  await p.goto(B + 'mas'); await espera(p);
  ok(await p.locator('a.opcion-menu[href="#/mi-respaldo"]').count() === 1 && (await p.locator('a.opcion-menu[href="#/mi-respaldo"] .insignia').count()) === 0, 'Más tiene "Respaldo de mis datos" (sin "Próximamente")');
  await p.locator('a.opcion-menu[href="#/mi-respaldo"]').tap(); await espera(p);
  ok(await titulo(p) === 'Respaldo y Excel', 'pantalla Respaldo y Excel');
  ok((await p.textContent('#contenido')).includes('2 grupos') && (await p.textContent('#contenido')).includes('4 alumnos') && (await p.textContent('#contenido')).includes('3 listas'), 'dice qué incluye: 2 grupos, 4 alumnos, 3 listas');
  await p.screenshot({ path: D + '/respaldo-1.png', fullPage: true });
  const [d1] = await Promise.all([p.waitForEvent('download'), p.locator('#descargar-respaldo').tap()]);
  const hoy = await p.evaluate(() => Almacen.hoy());
  ok(d1.suggestedFilename() === 'respaldo-cuaderno-' + hoy + '.json', 'nombre del respaldo: ' + d1.suggestedFilename());
  const rutaRespaldo = path.join(D, 'respaldo.json');
  await d1.saveAs(rutaRespaldo);
  const json = JSON.parse(fs.readFileSync(rutaRespaldo, 'utf8'));
  ok(json.tipo === 'respaldo' && json.formato === 1 && json.datos.grupos.length === 2 && json.datos.alumnos.length === 4, 'el respaldo trae los 2 grupos y 4 alumnos');
  ok(Object.keys(Object.values(json.datos.asistencias)[0]).length === 3, 'y las 3 listas');
  await p.waitForTimeout(500);
  ok((await p.textContent('#contenido')).includes('Último respaldo descargado'), 'muestra la fecha del último respaldo');
  await p.goto(B + 'mis-grupos'); await espera(p);
  ok(await p.locator('.aviso-respaldo').count() === 0, 'después del respaldo ya no aparece el recordatorio');
  // Respaldo con 8 días: vuelve a recordar
  await p.evaluate(() => localStorage.setItem('cuaderno.mis-datos.v1.ultimo-respaldo', new Date(Date.now() - 8 * 86400000).toISOString()));
  await p.reload(); await espera(p);
  ok((await p.textContent('.aviso-respaldo')).includes('8 días'), 'con un respaldo de hace 8 días vuelve a recordar');

  // Excel de asistencia
  await p.goto(B + 'mi-respaldo'); await espera(p);
  const [d2] = await Promise.all([p.waitForEvent('download'), p.locator('#exportar-asistencia').tap()]);
  ok(d2.suggestedFilename() === 'asistencia-' + hoy + '.xlsx', 'Excel: ' + d2.suggestedFilename());
  await d2.saveAs(path.join(D, 'asistencia.xlsx'));
  await espera(p);
  ok(!(await p.locator('#exportar-asistencia').isDisabled()), 'el botón de Excel vuelve a quedar activo');
  cdn = false;
  await p.evaluate(() => { delete window.XLSX; });
  await p.goto(B + 'hoy'); await p.reload(); await p.goto(B + 'mi-respaldo'); await espera(p);
  await p.locator('#exportar-asistencia').tap(); await p.waitForTimeout(800);
  ok((await p.textContent('#aviso-flotante')).includes('se necesita internet'), 'Excel sin internet: aviso amable');
  cdn = true;
  await c.close();

  // ---------- Teléfono 2: restaurar ----------
  ({ c, p } = await nuevo());
  await p.goto(B + 'hoy'); await espera(p);
  await p.evaluate(() => { localStorage.clear(); Almacen._reiniciarMemoria(); });
  await p.goto(B + 'mi-respaldo'); await espera(p);
  ok(await p.locator('#descargar-respaldo').isDisabled() && await p.locator('#exportar-asistencia').isDisabled(), 'sin datos: botones de respaldo y Excel desactivados');
  // Archivos que no sirven
  const malos = {
    'no-es.json': '{esto no es json',
    'otro.json': JSON.stringify({ hola: 1 }),
    'futuro.json': JSON.stringify({ tipo: 'respaldo', formato: 2, datos: {} }),
    'vacio.json': JSON.stringify({ tipo: 'respaldo', formato: 1, datos: { grupos: [], alumnos: [] } })
  };
  const esperado = { 'no-es.json': 'no se pudo leer', 'otro.json': 'no es un respaldo', 'futuro.json': 'versión más nueva', 'vacio.json': 'no tiene grupos' };
  for (const [nombre, texto] of Object.entries(malos)) {
    await p.setInputFiles('#archivo-respaldo', { name: nombre, mimeType: 'application/json', buffer: Buffer.from(texto) }); await espera(p);
    ok((await p.textContent('#error-respaldo')).includes(esperado[nombre]) && await p.locator('#confirmar-restaurar').count() === 0, nombre + ': ' + (await p.textContent('#error-respaldo')));
  }
  await p.setInputFiles('#archivo-respaldo', rutaRespaldo); await espera(p);
  ok((await p.textContent('.previa-respaldo')).includes('2 grupos, 4 alumnos y 3 listas'), 'vista previa del respaldo antes de cambiar nada');
  ok(await p.evaluate(() => Almacen.grupos().length) === 0, 'todavía no cambió nada');
  ok((await p.textContent('#confirmar-restaurar')).trim() === 'Restaurar este respaldo', 'sin datos aquí: "Restaurar este respaldo"');
  await p.screenshot({ path: D + '/respaldo-2-previa.png', fullPage: true });
  await p.locator('#confirmar-restaurar').tap(); await espera(p);
  ok(await titulo(p) === 'Mis grupos reales' && await p.locator('.tarjeta-mi-grupo').count() === 2, 'restaurado: 2 grupos en Mis grupos reales');
  const h = await p.evaluate(() => { const g = Almacen.grupos().find(x => x.nombre === '2° B'); const l = Almacen.alumnosDe(g.id).find(a => a.nombre.startsWith('Beltrán')); return { h: Almacen.historialAlumno(l.id), color: g.color, numeros: Almacen.alumnosDe(g.id).map(a => a.numero).join(',') }; });
  ok(h.h.F === 2 && h.h.clases === 3 && h.color === '#2E7D32' && h.numeros === '1,2,4', 'restaurado con asistencia, color y números de lista iguales');
  await p.reload(); await espera(p);
  ok(await p.locator('.tarjeta-mi-grupo').count() === 2, 'se conserva al recargar');
  // Reemplazar cuando ya hay datos
  await p.evaluate(() => { const g = Almacen.crearGrupo({ nombre: '1° Z' }).grupo; Almacen.agregarAlumnos(g.id, ['Solo Uno']); });
  await p.goto(B + 'mi-respaldo'); await espera(p);
  await p.setInputFiles('#archivo-respaldo', rutaRespaldo); await espera(p);
  ok((await p.textContent('.previa-respaldo')).includes('reemplaza todo') && (await p.textContent('#confirmar-restaurar')).includes('Reemplazar'), 'con datos aquí: avisa que reemplaza todo');
  await p.locator('#confirmar-restaurar').tap(); await espera(p);
  const despues = await p.evaluate(() => ({ n: Almacen.grupos().map(g => g.nombre).join('|'), antes: JSON.parse(localStorage.getItem('cuaderno.mis-datos.v1.antes-de-restaurar')).grupos.length }));
  ok(!despues.n.includes('1° Z') && despues.antes === 3, 'reemplazó todo y apartó lo anterior (3 grupos) por si hay que rescatarlo');
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'sin desbordamiento a 390 px');
  await c.close();

  await b.close();
  if (errores.length) { console.log('\nERRORES:\n' + errores.join('\n')); process.exit(1); }
  console.log('\nTodo bien.');
})().catch(e => { console.error(e); process.exit(1); });
