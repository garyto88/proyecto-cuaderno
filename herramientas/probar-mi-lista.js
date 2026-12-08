/*
 * Prueba del pase de lista real (P18): guardado por fecha, historial por alumno y del grupo,
 * borrar listas, efectos de dar de baja o reemplazar, Mi día en modo real y uso SIN INTERNET
 * (con el service worker activo, como en el celular).
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/probar-mi-lista.js [carpeta-capturas]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:8123/';
const B = BASE + 'index.html#/';

(async () => {
  const b = await chromium.launch();
  const errores = [];
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  const vigilar = p => { p.on('pageerror', e => errores.push('JS: ' + e.message)); p.on('console', m => { if (m.type() === 'error' && !/ERR_INTERNET_DISCONNECTED|net::/.test(m.text())) errores.push('consola: ' + m.text()); }); };
  const espera = p => p.waitForTimeout(200);
  const titulo = async p => (await p.textContent('#titulo-pantalla')).trim();
  const opc = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-MX', serviceWorkers: 'block' };

  let c = await b.newContext(opc); let p = await c.newPage(); vigilar(p);
  await p.goto(B + 'hoy'); await espera(p);

  // ---------- 1. Almacen: asistencia ----------
  const U = await p.evaluate(() => {
    localStorage.clear(); Almacen._reiniciarMemoria();
    const r = {};
    const g = Almacen.crearGrupo({ nombre: '2° B' }).grupo;
    const otro = Almacen.crearGrupo({ nombre: '3° A' }).grupo;
    Almacen.agregarAlumnos(g.id, ['Ávila Ana', 'Beltrán Luis', 'Castro Eva']);
    Almacen.agregarAlumnos(otro.id, ['Intruso Uno']);
    const [ana, luis, eva] = Almacen.alumnosDe(g.id);
    const intruso = Almacen.alumnosDe(otro.id)[0];
    r.fechaMala = Almacen.guardarLista(g.id, '2026-02-30', { [ana.id]: 'A' }).ok;
    r.fechaMala2 = Almacen.esFecha('2026-13-01') || Almacen.esFecha('hoy');
    r.vacia = Almacen.guardarLista(g.id, '2026-11-02', { [intruso.id]: 'F' }).ok;
    Almacen.guardarLista(g.id, '2026-11-02', { [ana.id]: 'A', [luis.id]: 'F', [eva.id]: 'X', [intruso.id]: 'F' });
    r.limpia = Almacen.lista(g.id, '2026-11-02');
    Almacen.guardarLista(g.id, '2026-11-03', { [ana.id]: 'R', [luis.id]: 'F', [eva.id]: 'J' });
    Almacen.guardarLista(g.id, '2026-11-04', { [ana.id]: 'A', [luis.id]: 'F', [eva.id]: 'F' });
    Almacen.guardarLista(g.id, '2026-11-04', { [ana.id]: 'A', [luis.id]: 'F', [eva.id]: 'A' }); // corrección
    r.fechas = Almacen.fechasDeLista(g.id);
    r.hAna = Almacen.historialAlumno(ana.id);
    r.hLuis = Almacen.historialAlumno(luis.id);
    r.hEva = Almacen.historialAlumno(eva.id);
    // alumno nuevo: solo cuenta desde que está
    const nuevo = Almacen.agregarAlumnos(g.id, ['Díaz Saúl']).alumnos[0];
    r.hNuevo = Almacen.historialAlumno(nuevo.id);
    // se guarda y se lee igual tras recargar la memoria
    Almacen._reiniciarMemoria();
    r.trasRecargar = Almacen.historialAlumno(luis.id).F;
    // dar de baja borra su historial
    Almacen.borrarAlumno(luis.id);
    r.sinLuis = JSON.stringify(JSON.parse(localStorage.getItem('cuaderno.mis-datos.v1')).asistencias).includes(luis.id);
    // borrar una lista
    r.borrar = Almacen.borrarLista(g.id, '2026-11-02').ok && !Almacen.lista(g.id, '2026-11-02');
    r.borrarOtra = Almacen.borrarLista(g.id, '2026-11-02').ok;
    // datos raros en asistencias se limpian al leer
    const d = JSON.parse(localStorage.getItem('cuaderno.mis-datos.v1'));
    d.asistencias[g.id]['fecha-mala'] = { [ana.id]: 'A' };
    d.asistencias[g.id]['2026-11-05'] = { [ana.id]: 'Z', 'a-fantasma': 'A' };
    d.asistencias['g-fantasma'] = { '2026-11-05': { x: 'A' } };
    localStorage.setItem('cuaderno.mis-datos.v1', JSON.stringify(d));
    Almacen._reiniciarMemoria();
    r.fechasLimpias = Almacen.fechasDeLista(g.id);
    // reemplazar la lista borra la asistencia anterior
    Almacen.reemplazarAlumnos(g.id, ['Nuevo Uno']);
    r.trasReemplazo = Almacen.fechasDeLista(g.id).length;
    // borrar grupo borra su asistencia
    Almacen.guardarLista(otro.id, '2026-11-02', { [intruso.id]: 'A' });
    Almacen.borrarGrupo(otro.id);
    r.trasBorrarGrupo = otro.id in JSON.parse(localStorage.getItem('cuaderno.mis-datos.v1')).asistencias;
    return r;
  });
  ok(U.fechaMala === false && U.fechaMala2 === false, 'rechaza fechas que no existen (30 de febrero, mes 13)');
  ok(U.vacia === false, 'no guarda listas sin alumnos del grupo');
  ok(JSON.stringify(Object.values(U.limpia).sort()) === '["A","F"]', 'solo guarda alumnos del grupo y valores A/F/R/J');
  ok(JSON.stringify(U.fechas) === '["2026-11-04","2026-11-03","2026-11-02"]', 'fechas de la más reciente a la más antigua');
  ok(U.hAna.clases === 3 && U.hAna.A === 2 && U.hAna.R === 1 && U.hAna.porcentaje === 100, 'Ana: 3 clases, 2 A, 1 R, 100 %');
  ok(U.hLuis.F === 3 && U.hLuis.porcentaje === 0 && U.hLuis.faltasSeguidas === 3, 'Luis: 3 faltas seguidas, 0 %');
  ok(U.hEva.clases === 2 && U.hEva.J === 1 && U.hEva.A === 1 && U.hEva.porcentaje === 100 && U.hEva.registros[0].fecha === '2026-11-04', 'Eva: la justificada no baja el %, la corrección reemplaza, sin el valor "X"');
  ok(U.hNuevo.clases === 0 && U.hNuevo.porcentaje === null, 'alumno nuevo: sin clases anteriores (no cuentan como faltas)');
  ok(U.trasRecargar === 3, 'la asistencia se conserva al volver a leer');
  ok(U.sinLuis === false, 'dar de baja borra el historial del alumno');
  ok(U.borrar === true && U.borrarOtra === false, 'borrar la lista de un día');
  ok(JSON.stringify(U.fechasLimpias) === '["2026-11-04","2026-11-03"]', 'asistencias con datos raros se limpian al leer');
  ok(U.trasReemplazo === 0, 'reemplazar la lista empieza la asistencia de cero');
  ok(U.trasBorrarGrupo === false, 'borrar el grupo borra su asistencia');

  // ---------- 2. Pantallas ----------
  const hoy = await p.evaluate(() => Almacen.hoy());
  const ids = await p.evaluate(() => {
    localStorage.clear(); Almacen._reiniciarMemoria();
    const g = Almacen.crearGrupo({ nombre: '1° A', asignatura: 'Tecnología' }).grupo;
    Almacen.agregarAlumnos(g.id, ['Aguilar Nava Fernanda', 'Castro Ríos Emiliano', 'Domínguez Peña Valeria', 'Estrada Luna Josué', 'Figueroa Solís Itzel']);
    const al = Almacen.alumnosDe(g.id);
    // Josué trae 3 faltas seguidas de días anteriores
    ['2026-11-30', '2026-12-01', '2026-12-02'].forEach(f => {
      const m = {}; al.forEach(a => { m[a.id] = 'A'; }); m[al[3].id] = 'F';
      Almacen.guardarLista(g.id, f, m);
    });
    Almacen.ponerModo('real');
    return { g: g.id, al: al.map(a => a.id) };
  });
  await p.goto(B + 'mi-grupo/' + ids.g); await espera(p);
  ok(await p.locator('a[href="#/mi-lista/' + ids.g + '"]').count() === 1, 'el grupo tiene botón Pasar lista');
  ok(await p.locator('a[href="#/mi-historial/' + ids.g + '"]').count() === 1, 'y botón Asistencia');
  await p.locator('a[href="#/mi-lista/' + ids.g + '"]').tap(); await espera(p);
  ok(await titulo(p) === 'Lista 1° A' && (await p.textContent('.fecha-lista')).includes('Hoy,'), 'pase de lista de hoy');
  ok((await p.textContent('#estado-guardado')).includes('todavía no se guarda'), 'lista nueva: avisa que aún no se guarda');
  ok((await p.textContent('.fila-lista:nth-child(4)')).includes('Trae 3 faltas seguidas'), 'avisa que Josué trae 3 faltas seguidas');
  ok(await p.textContent('#cuenta-A') === '5', 'todos empiezan con A');
  await p.locator('.fila-lista').nth(1).locator('label.opcion-F').tap(); await espera(p);
  ok((await p.textContent('#estado-guardado')).includes('Guardado en este dispositivo'), 'un toque se guarda solo');
  ok(await p.evaluate(a => Object.values(Almacen.lista(a.g, Almacen.hoy())).join(''), ids) === 'AFAAA', 'lo guardado coincide (Emiliano con F)');
  await p.locator('.fila-lista').nth(3).locator('label.opcion-R').tap();
  await p.locator('.fila-lista').nth(4).locator('label.opcion-J').tap(); await espera(p);
  ok(await p.textContent('#cuenta-F') === '1' && await p.textContent('#cuenta-R') === '1' && await p.textContent('#cuenta-J') === '1', 'contadores 1 F, 1 R, 1 J');
  await p.screenshot({ path: D + '/mi-lista-1-pase.png', fullPage: true });
  // Recargar a media lista: no se pierde
  await p.reload(); await espera(p);
  ok(await p.textContent('#cuenta-F') === '1' && (await p.textContent('#estado-guardado')).includes('Lista guardada'), 'al recargar a media lista no se pierde nada');
  await p.locator('#guardar-lista').tap(); await espera(p);
  ok(await titulo(p) === 'Resumen 1° A' && (await p.textContent('.resumen-principal')).includes('3 de 5'), 'resumen: 3 de 5 vinieron (A + R)');
  ok((await p.textContent('#contenido')).includes('Castro Ríos Emiliano'), 'resumen lista a quien faltó');
  ok(await p.locator('.aviso-urgente').count() === 0, 'Josué llegó tarde hoy: ya no tiene 3 faltas seguidas');
  await p.screenshot({ path: D + '/mi-lista-2-resumen.png', fullPage: true });

  // Historial del grupo
  await p.locator('a[href="#/mi-historial/' + ids.g + '"]').first().tap(); await espera(p);
  ok(await titulo(p) === 'Asistencia 1° A', 'pantalla Asistencia del grupo');
  ok(/Listas\s*4/.test(await p.textContent('.grupo-cifras')), '4 listas guardadas');
  const porc = await p.locator('.porcentaje-asistencia').allTextContents();
  ok(porc.map(t => t.replace(/\s/g, '')).join(',') === '100%,75%,100%,25%,100%', 'porcentajes por alumno: ' + porc.join(', '));
  ok(await p.locator('.porcentaje-asistencia.asis-caja-bajo').count() === 2, 'menos de 80 % en rojo (2 alumnos)');
  ok((await p.textContent('.aviso-chico-ambar')).includes('2 alumnos tienen menos de 80'), 'aviso de alumnos con menos de 80 %');
  await p.locator('[data-orden="faltas"]').tap(); await espera(p);
  ok((await p.locator('#historial-alumnos .fila-alumno-texto strong').first().textContent()).includes('Estrada'), 'ordenar por menor asistencia: Josué primero');
  ok(await p.locator('.lista-dias li').count() === 4, '4 días en la lista por día');
  await p.screenshot({ path: D + '/mi-lista-3-historial.png', fullPage: true });

  // Historial del alumno
  await p.locator('#historial-alumnos a').first().tap(); await espera(p);
  ok(await titulo(p) === 'Asistencia' && (await p.textContent('.nombre-historial')).includes('Estrada Luna Josué'), 'historial de Josué');
  ok((await p.textContent('.porcentaje-grande')).replace(/\s/g, ' ').includes('25 % de asistencia en 4 clases'), '25 % en 4 clases');
  const marcas = await p.locator('.marca-asistencia').allTextContents();
  ok(marcas.join(',') === 'Retardo,Falta,Falta,Falta', 'día por día, del más reciente: ' + marcas.join(','));
  await p.screenshot({ path: D + '/mi-lista-4-alumno.png', fullPage: true });
  // Corregir un día pasado desde el historial del alumno
  await p.locator('.lista-dias a').nth(1).tap(); await espera(p);
  ok(p.url().endsWith('/2026-12-02') && (await p.textContent('.fecha-lista')).includes('Miércoles 2 de diciembre'), 'abre la lista del 2 de diciembre');
  await p.locator('.fila-lista').nth(3).locator('label.opcion-J').tap(); await espera(p);
  await p.goto(B + 'mi-historial-alumno/' + ids.g + '/' + ids.al[3]); await espera(p);
  ok((await p.textContent('.porcentaje-grande')).replace(/\s/g, ' ').includes('50 %'), 'tras justificar una falta: 50 %');

  // Fechas: futuro, inválida, otro día nuevo
  await p.goto(B + 'mi-lista/' + ids.g + '/2099-01-01'); await espera(p);
  ok((await p.textContent('.tarjeta-vacia h2')).includes('todavía no llega'), 'no deja pasar lista de un día futuro');
  await p.goto(B + 'mi-lista/' + ids.g + '/2026-02-30'); await espera(p);
  ok((await p.textContent('.tarjeta-vacia h2')).includes('no es válida'), 'fecha inválida: mensaje amable');
  await p.goto(B + 'mi-historial/' + ids.g); await espera(p);
  await p.fill('#otro-dia', '2026-11-27'); await espera(p);
  ok(p.url().endsWith('mi-lista/' + ids.g + '/2026-11-27') && (await p.textContent('#estado-guardado')).includes('todavía no se guarda'), 'pasar lista de otro día desde Asistencia');
  await p.locator('#todos-asistencia').tap(); await espera(p);
  ok(await p.evaluate(g => Almacen.fechasDeLista(g).length, ids.g) === 5, '"Todos con A" también guarda (5 listas)');

  // Borrar la lista de un día
  await p.goto(B + 'mi-lista-resumen/' + ids.g + '/2026-11-27'); await espera(p);
  await p.locator('#borrar-lista').tap(); await p.locator('.confirmar-linea [data-si]').tap(); await espera(p);
  ok(await titulo(p) === 'Asistencia 1° A' && await p.locator('.lista-dias li').count() === 4, 'borrar la lista de un día');

  // Alumno nuevo después de pasar lista
  await p.evaluate(g => Almacen.agregarAlumnos(g, ['Gómez Ruiz Saúl']), ids.g);
  await p.goto(B + 'mi-lista/' + ids.g); await espera(p);
  ok((await p.textContent('.fila-lista:last-child')).includes('No estaba en la lista guardada'), 'alumno agregado después: se marca en la lista ya guardada');
  await p.goto(B + 'mi-historial/' + ids.g); await espera(p);
  ok((await p.textContent('#historial-alumnos')).includes('Sin registros todavía'), 'en Asistencia aparece sin registros');

  // Mi día y Mis grupos en modo real
  await p.goto(B + 'hoy'); await espera(p);
  ok((await p.textContent('.lista-hoy-real')).includes('✓ Lista tomada'), 'Mi día (modo real): 1° A con lista tomada');
  await p.evaluate(() => { const g = Almacen.crearGrupo({ nombre: '3° C' }).grupo; Almacen.agregarAlumnos(g.id, ['Uno Dos']); });
  await p.reload(); await espera(p);
  ok(await p.locator('.lista-hoy-real a.boton:not(.boton-secundario)').count() === 1, 'Mi día: 3° C con botón Pasar lista');
  await p.screenshot({ path: D + '/mi-lista-5-mi-dia.png', fullPage: true });
  await p.goto(B + 'mis-grupos'); await espera(p);
  ok((await p.textContent('.lista-mis-grupos')).includes('✓ Lista de hoy'), 'Mis grupos marca la lista de hoy');
  await p.evaluate(() => Almacen.ponerModo('demo'));
  await p.goto(B + 'grupos'); await p.goto(B + 'hoy'); await espera(p);
  ok(await p.locator('.lista-hoy-real').count() === 0, 'en la demostración Mi día no muestra los grupos reales');
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'sin desbordamiento a 390 px');
  await c.close();

  // ---------- 3. Sin internet, con el service worker (como en el celular) ----------
  c = await b.newContext(Object.assign({}, opc, { serviceWorkers: 'allow' }));
  p = await c.newPage(); vigilar(p);
  await p.goto(B + 'hoy');
  await p.evaluate(() => navigator.serviceWorker.ready);
  await p.reload(); await p.waitForTimeout(800);
  const gid = await p.evaluate(() => {
    localStorage.clear(); Almacen._reiniciarMemoria();
    const g = Almacen.crearGrupo({ nombre: '2° A' }).grupo;
    Almacen.agregarAlumnos(g.id, ['Uno Ana', 'Dos Beto', 'Tres Ciro']);
    return g.id;
  });
  await c.setOffline(true);
  await p.goto(B + 'mi-lista/' + gid); await p.reload(); await espera(p);
  ok(await titulo(p) === 'Lista 2° A', 'sin internet: la app abre el pase de lista');
  await p.locator('.fila-lista').nth(2).locator('label.opcion-F').tap(); await espera(p);
  await p.locator('#guardar-lista').tap(); await espera(p);
  ok((await p.textContent('.resumen-principal')).includes('2 de 3'), 'sin internet: guarda y muestra el resumen');
  const p2 = await c.newPage(); vigilar(p2);
  await p.close();
  await p2.goto(B + 'mi-historial/' + gid); await espera(p2);
  ok((await p2.textContent('#historial-alumnos')).includes('1 falta'), 'sin internet: al cerrar y volver a abrir, la falta sigue ahí');
  await c.close();

  // ---------- 4. Escritorio ----------
  c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-MX', serviceWorkers: 'block' });
  p = await c.newPage(); vigilar(p);
  await p.goto(B + 'hoy'); await espera(p);
  const g2 = await p.evaluate(() => {
    const g = Almacen.crearGrupo({ nombre: '3° B', asignatura: 'Tecnología' }).grupo;
    Almacen.agregarAlumnos(g.id, ['Aguilar Nava Fernanda', 'Castro Ríos Emiliano', 'Domínguez Peña Valeria']);
    return g.id;
  });
  await p.goto(B + 'mi-lista/' + g2); await espera(p);
  await p.screenshot({ path: D + '/mi-lista-6-pc.png', fullPage: true });
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 1280, 'escritorio sin desbordamiento');
  await c.close();

  await b.close();
  if (errores.length) { console.log('\nERRORES:\n' + errores.join('\n')); process.exit(1); }
  console.log('\nTodo bien.');
})().catch(e => { console.error(e); process.exit(1); });
