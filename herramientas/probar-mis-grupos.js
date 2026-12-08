/*
 * Prueba de "Mis grupos reales" (P17a): guardado en el dispositivo, lectura de listas pegadas,
 * crear/editar/borrar grupos y alumnos, cambio entre demostración y datos reales,
 * datos que se conservan al recargar y navegador que no deja guardar.
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/probar-mis-grupos.js [carpeta-capturas]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:8123/';
const B = BASE + 'index.html#/';

(async () => {
  const b = await chromium.launch();
  const opciones = { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-MX', serviceWorkers: 'block' };
  const errores = [];
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  const vigilar = p => { p.on('pageerror', e => errores.push('JS: ' + e.message)); p.on('console', m => { if (m.type() === 'error') errores.push('consola: ' + m.text()); }); };
  const espera = p => p.waitForTimeout(180);
  const titulo = async p => (await p.textContent('#titulo-pantalla')).trim();
  const ir = async (p, ruta) => { await p.goto(B + ruta); await espera(p); };

  // ---------- 1. Listas.interpretarTexto y nombrePropio ----------
  let c = await b.newContext(opciones); let p = await c.newPage(); vigilar(p);
  await ir(p, 'hoy');
  const L = await p.evaluate(() => {
    const t = Listas.interpretarTexto([
      'Nombre del alumno',
      '1. GARCÍA LÓPEZ ANA SOFÍA',
      '2) Hernández Ruiz Diego',
      '  3 - Pérez de la Cruz José  ',
      '',
      '4\tMARTÍNEZ\tSOLÍS\tITZEL\tMASI100215MMSRLTA5',
      'N.°\tApellido paterno\tApellido materno\tNombre(s)',
      '12345',
      'Juan Carlos Méndez',
      '7 Ramírez Ortega Luis'
    ].join('\r\n'));
    return {
      t,
      np1: Listas.nombrePropio('PÉREZ DE LA CRUZ JOSÉ'),
      np2: Listas.nombrePropio("O'FARRILL PÉREZ-GÓMEZ MA. DEL CARMEN"),
      may: Listas.casiTodoMayusculas(['GARCÍA ANA', 'LÓPEZ LUIS', 'Ruiz Eva']),
      noMay: Listas.casiTodoMayusculas(['García Ana', 'López Luis', 'RUIZ EVA'])
    };
  });
  const nombres = L.t.alumnos.map(a => (a.numero || '-') + ':' + a.nombre);
  ok(JSON.stringify(nombres) === JSON.stringify([
    '1:GARCÍA LÓPEZ ANA SOFÍA', '2:Hernández Ruiz Diego', '3:Pérez de la Cruz José',
    '4:MARTÍNEZ SOLÍS ITZEL', '-:Juan Carlos Méndez', '7:Ramírez Ortega Luis'
  ]), 'lee 6 alumnos con su número (texto, "1.", "2)", "3 -", columnas de Excel): ' + nombres.join(' | '));
  ok(!JSON.stringify(L.t).includes('MASI100215'), 'no toma la CURP de las columnas pegadas');
  ok(L.t.ignorados.length === 3 && L.t.ignorados.filter(x => x.motivo === 'encabezado').length === 2, 'salta 2 encabezados y 1 renglón sin letras');
  ok(L.np1 === 'Pérez de la Cruz José', 'nombre propio con "de la": ' + L.np1);
  ok(L.np2 === "O'Farrill Pérez-Gómez Ma. del Carmen", 'nombre propio con apóstrofo, guion y "del": ' + L.np2);
  ok(L.may === true && L.noMay === false, 'detecta listas en MAYÚSCULAS');

  // ---------- 2. Almacen (funciones) ----------
  const A = await p.evaluate(() => {
    localStorage.clear(); Almacen._reiniciarMemoria();
    const r = {};
    r.vacio = Almacen.crearGrupo({ nombre: '   ' });
    const g = Almacen.crearGrupo({ nombre: ' 2°  B ', asignatura: 'Tecnología' });
    r.g = g;
    r.repetido = Almacen.crearGrupo({ nombre: '2° b' });
    r.largo = Almacen.crearGrupo({ nombre: 'x'.repeat(31) });
    r.add = Almacen.agregarAlumnos(g.grupo.id, [{ nombre: 'Zúñiga Eva', numero: 3 }, { nombre: 'Ávila Ana', numero: 3 }, 'Beltrán Luis', '', '123']);
    r.lista1 = Almacen.alumnosDe(g.grupo.id).map(a => a.numero + ':' + a.nombre);
    const ana = Almacen.alumnosDe(g.grupo.id).find(a => a.nombre === 'Ávila Ana');
    r.numOcupado = Almacen.editarAlumno(ana.id, { numero: 3 });
    r.numMalo = Almacen.editarAlumno(ana.id, { numero: 2.5 });
    r.edit = Almacen.editarAlumno(ana.id, { nombre: '  Ávila   Ana María ', numero: 1 });
    Almacen.ordenarYRenumerar(g.grupo.id);
    r.ordenada = Almacen.alumnosDe(g.grupo.id).map(a => a.numero + ':' + a.nombre);
    const beltran = Almacen.alumnosDe(g.grupo.id).find(a => a.nombre === 'Beltrán Luis');
    Almacen.borrarAlumno(beltran.id);
    r.trasBaja = Almacen.alumnosDe(g.grupo.id).map(a => a.numero);
    Almacen.renumerar(g.grupo.id);
    r.renumerada = Almacen.alumnosDe(g.grupo.id).map(a => a.numero);
    r.limite = Almacen.agregarAlumnos(g.grupo.id, Array.from({ length: 79 }, (_, i) => 'Alumno ' + i));
    r.guardado = JSON.parse(localStorage.getItem('cuaderno.mis-datos.v1'));
    // Copia defensiva: cambiar lo devuelto no cambia lo guardado
    Almacen.grupos()[0].nombre = 'HACKEO';
    r.copia = Almacen.grupos()[0].nombre;
    const g2 = Almacen.crearGrupo({ nombre: '1° A' });
    Almacen.agregarAlumnos(g2.grupo.id, ['Uno', 'Dos']);
    r.orden = Almacen.grupos().map(x => x.nombre);
    r.reemplazo = Almacen.reemplazarAlumnos(g2.grupo.id, ['Tres']);
    r.trasReemplazo = Almacen.alumnosDe(g2.grupo.id).map(a => a.numero + ':' + a.nombre);
    Almacen.borrarGrupo(g2.grupo.id);
    r.alumnosHuérfanos = JSON.parse(localStorage.getItem('cuaderno.mis-datos.v1')).alumnos.filter(a => a.grupoId === g2.grupo.id).length;
    return r;
  });
  ok(!A.vacio.ok && /Escribe el nombre/.test(A.vacio.error), 'no deja crear grupo sin nombre');
  ok(A.g.ok && A.g.guardado && A.g.grupo.nombre === '2° B', 'crea grupo, limpia espacios y lo guarda');
  ok(!A.repetido.ok && /Ya tienes/.test(A.repetido.error), 'no deja nombres repetidos (sin importar mayúsculas)');
  ok(!A.largo.ok, 'no deja nombres de más de 30 letras');
  ok(A.add.ok && A.add.agregados === 3, 'agrega 3 alumnos y salta los vacíos o sin letras');
  ok(JSON.stringify(A.lista1) === JSON.stringify(['3:Zúñiga Eva', '4:Ávila Ana', '5:Beltrán Luis']), 'respeta número 3 y da el siguiente libre si se repite: ' + A.lista1.join(', '));
  ok(!A.numOcupado.ok && /ya lo tiene Zúñiga Eva/.test(A.numOcupado.error), 'no deja repetir número de lista');
  ok(!A.numMalo.ok, 'no acepta número con decimales');
  ok(A.edit.ok && A.edit.alumno.nombre === 'Ávila Ana María' && A.edit.alumno.numero === 1, 'edita nombre y número');
  ok(JSON.stringify(A.ordenada) === JSON.stringify(['1:Ávila Ana María', '2:Beltrán Luis', '3:Zúñiga Eva']), 'ordena por apellido (Á junto a A) y renumera');
  ok(JSON.stringify(A.trasBaja) === '[1,3]', 'al dar de baja los demás conservan su número');
  ok(JSON.stringify(A.renumerada) === '[1,2]', 'renumerar cierra huecos');
  ok(!A.limite.ok && /hasta 80/.test(A.limite.error), 'límite de 80 alumnos por grupo');
  ok(A.guardado.grupos.length === 1 && A.guardado.alumnos.length === 2 && A.guardado.version === 1, 'lo guardado en localStorage coincide');
  ok(A.copia === '2° B', 'lo que devuelve Almacen es una copia');
  ok(JSON.stringify(A.orden) === JSON.stringify(['1° A', '2° B']), 'grupos ordenados por nombre');
  ok(A.reemplazo.ok && JSON.stringify(A.trasReemplazo) === '["1:Tres"]', 'reemplazar lista');
  ok(A.alumnosHuérfanos === 0, 'borrar grupo borra sus alumnos');

  // Datos dañados: se apartan y la app no se rompe
  const danado = await p.evaluate(() => {
    localStorage.setItem('cuaderno.mis-datos.v1', '{esto no es json');
    Almacen._reiniciarMemoria();
    const n = Almacen.grupos().length;
    return { n, apartado: localStorage.getItem('cuaderno.mis-datos.v1.danado') };
  });
  ok(danado.n === 0 && danado.apartado === '{esto no es json', 'datos dañados: se apartan en ".danado" y se empieza de cero');
  // Datos con forma rara: se descartan las partes malas
  const raro = await p.evaluate(() => {
    localStorage.setItem('cuaderno.mis-datos.v1', JSON.stringify({ version: 1, grupos: [{ id: 'g-1', nombre: 'Bien', color: 'red' }, { nombre: 'sin id' }, null],
      alumnos: [{ id: 'a-1', grupoId: 'g-1', numero: '4', nombre: 'Ana' }, { id: 'a-2', grupoId: 'g-x', nombre: 'Huérfano' }, { id: 'a-3', grupoId: 'g-1', nombre: '' }], futuro: { x: 1 } }));
    Almacen._reiniciarMemoria();
    return { g: Almacen.grupos(), a: Almacen.alumnosDe('g-1') };
  });
  ok(raro.g.length === 1 && raro.g[0].color === '#1F4E79' && raro.a.length === 1 && raro.a[0].numero === 4, 'datos con forma incorrecta: se conserva solo lo válido');
  await p.evaluate(() => { localStorage.clear(); Almacen._reiniciarMemoria(); });

  // ---------- 3. Flujo en pantalla ----------
  await ir(p, 'grupos');
  ok(await p.locator('.tarjeta-mis-grupos').isVisible(), 'la demostración invita a usar grupos reales');
  ok((await p.textContent('#etiqueta-modo')).trim() === 'Demo', 'etiqueta "Demo" en la demostración');
  await p.locator('.tarjeta-mis-grupos a').tap(); await espera(p);
  ok(await titulo(p) === 'Mis grupos reales', 'entra a Mis grupos reales');
  ok((await p.textContent('#etiqueta-modo')).trim() === 'Mis datos', 'etiqueta cambia a "Mis datos"');
  ok((await p.textContent('.aviso-privado summary')).includes('Tus datos se guardan solo en este dispositivo'), 'aviso de privacidad visible');
  ok(await p.locator('.aviso-privado').evaluate(e => e.open), 'sin grupos, el aviso viene abierto');
  ok(await p.getAttribute('#navegacion a[data-seccion="grupos"]', 'href') === '#/mis-grupos', 'pestaña Grupos apunta a Mis grupos reales');
  await p.screenshot({ path: D + '/mis-grupos-1-vacio.png', fullPage: true });

  await p.locator('a[href="#/mi-grupo-nuevo"]').first().tap(); await espera(p);
  ok(await titulo(p) === 'Nuevo grupo', 'pantalla Nuevo grupo');
  await p.locator('form#form-grupo button[type="submit"]').tap(); await espera(p);
  ok((await p.textContent('#error-grupo')).includes('Escribe el nombre'), 'error si no hay nombre');
  await p.locator('.chip[data-letra="B"]').tap();
  await p.locator('.chip[data-grado="2°"]').tap();
  ok(await p.inputValue('#grupo-nombre') === '2° B', 'atajos 2° y B escriben "2° B" (en cualquier orden)');
  await p.locator('.chip[data-letra="C"]').tap();
  ok(await p.inputValue('#grupo-nombre') === '2° C', 'cambiar la letra con el atajo');
  await p.fill('#grupo-asignatura', 'Tecnología');
  await p.locator('.color-opcion').nth(1).tap();
  await p.screenshot({ path: D + '/mis-grupos-2-nuevo.png', fullPage: true });
  await p.locator('form#form-grupo button[type="submit"]').tap(); await espera(p);
  ok(/#\/mi-grupo\/g-/.test(p.url()) && await titulo(p) === '2° C', 'crea el grupo y abre su pantalla');
  const grupoUrl = p.url();
  const grupoId = grupoUrl.split('/').pop();
  ok(await p.locator('.grupo-insignia').evaluate(e => getComputedStyle(e).backgroundColor) === 'rgb(46, 125, 50)', 'guardó el color elegido');
  ok(await p.locator('.tarjeta-vacia h2').textContent() === 'Agrega a tus alumnos', 'grupo vacío invita a agregar alumnos');

  await p.locator('.tarjeta-vacia a[href^="#/mi-agregar/"]').tap(); await espera(p);
  ok(await titulo(p) === 'Agregar alumnos', 'pantalla Agregar alumnos');
  ok(await p.locator('#boton-agregar').isDisabled(), 'botón desactivado sin nombres');
  const pegado = ['N.°\tApellido paterno\tApellido materno\tNombre(s)', '1\tGARCÍA\tLÓPEZ\tANA SOFÍA', '2\tHERNÁNDEZ\tRUIZ\tDIEGO', '3\tPÉREZ\tDE LA CRUZ\tJOSÉ',
    '4\tMARTÍNEZ\tSOLÍS\tITZEL', '5\tRAMÍREZ\tORTEGA\tLUIS', '6\tSÁNCHEZ\tVEGA\tMARÍA JOSÉ', '7\tTORRES\tLUNA\tEMILIANO',
    '8\tVARGAS\tRÍOS\tCAMILA', '9\tZAVALA\tMORA\tSANTIAGO'].join('\n');
  await p.fill('#texto-alumnos', pegado); await espera(p);
  ok((await p.textContent('#boton-agregar')).trim() === 'Agregar 9 alumnos', 'cuenta 9 alumnos al pegar columnas de Excel');
  ok(await p.locator('#caja-mayusculas').isVisible(), 'ofrece cambiar MAYÚSCULAS');
  ok((await p.textContent('.previa-nombres')).includes('García López Ana Sofía'), 'vista previa con nombre propio');
  ok((await p.textContent('#vista-previa')).includes('encabezados'), 'avisa que salta el encabezado');
  ok((await p.textContent('#vista-previa')).includes('Se saltará 1 renglón'), 'singular correcto: "Se saltará 1 renglón"');
  await p.screenshot({ path: D + '/mis-grupos-3-pegar.png', fullPage: true });
  await p.locator('#boton-agregar').tap(); await espera(p);
  ok(p.url() === grupoUrl, 'regresa al grupo');
  ok(await p.locator('.fila-mi-alumno').count() === 9, '9 alumnos en la lista');
  ok((await p.locator('.fila-mi-alumno').nth(2).textContent()).replace(/\s+/g, ' ').trim() === '3 Pérez de la Cruz José', 'tercer alumno con su número y nombre propio');
  ok(await p.locator('#buscar-alumno').count() === 1, 'buscador con más de 8 alumnos');
  await p.fill('#buscar-alumno', 'jose'); await espera(p);
  ok(await p.locator('.fila-mi-alumno:not([hidden])').count() === 2, 'buscar "jose" sin acento encuentra 2 (José y María José)');
  await p.fill('#buscar-alumno', 'zzz'); await espera(p);
  ok(await p.locator('#sin-resultados').isVisible(), 'mensaje sin resultados');
  await p.fill('#buscar-alumno', '');
  await p.screenshot({ path: D + '/mis-grupos-4-grupo.png', fullPage: true });

  // Repetido al agregar
  await ir(p, 'mi-agregar/' + grupoId);
  await p.fill('#texto-alumnos', 'García López Ana Sofía\nNava Paz Rocío'); await espera(p);
  ok((await p.textContent('#vista-previa')).includes('ya está en la lista'), 'avisa si un nombre ya está en la lista');
  ok(!(await p.locator('#caja-mayusculas').isVisible()), 'no ofrece cambiar mayúsculas si no hacen falta');
  await p.locator('#boton-agregar').tap(); await espera(p);
  ok(await p.locator('.fila-mi-alumno').count() === 11, 'agrega al final (11 alumnos)');
  ok((await p.locator('.fila-mi-alumno').last().textContent()).includes('11'), 'el último recibe el número 11');

  // Editar alumno
  await p.locator('.fila-mi-alumno a').nth(1).tap(); await espera(p);
  ok(await titulo(p) === 'Alumno' && await p.inputValue('#alumno-nombre') === 'Hernández Ruiz Diego', 'abre la edición del alumno');
  await p.fill('#alumno-numero', '1');
  await p.locator('#form-alumno button[type="submit"]').tap(); await espera(p);
  ok((await p.textContent('#error-alumno')).includes('ya lo tiene García López Ana Sofía'), 'error de número repetido en pantalla');
  await p.fill('#alumno-numero', '2');
  await p.fill('#alumno-nombre', 'Hernández Ruiz Diego Armando');
  await p.screenshot({ path: D + '/mis-grupos-5-alumno.png', fullPage: true });
  await p.locator('#form-alumno button[type="submit"]').tap(); await espera(p);
  ok(p.url() === grupoUrl && (await p.textContent('#lista-alumnos')).includes('Diego Armando'), 'guarda la corrección del nombre');

  // Baja con confirmación (cancelar y luego sí)
  await p.locator('.fila-mi-alumno a').nth(3).tap(); await espera(p);
  await p.locator('#borrar-alumno').tap(); await espera(p);
  ok(await p.locator('.confirmar-linea').isVisible() && !(await p.locator('#borrar-alumno').isVisible()), 'pide confirmar antes de quitar');
  await p.screenshot({ path: D + '/mis-grupos-6-confirmar.png', fullPage: true });
  await p.locator('.confirmar-linea [data-no]').tap(); await espera(p);
  ok(await p.locator('#borrar-alumno').isVisible() && await p.locator('.confirmar-linea').count() === 0, 'Cancelar regresa el botón');
  await p.locator('#borrar-alumno').tap(); await p.locator('.confirmar-linea [data-si]').tap(); await espera(p);
  ok(p.url() === grupoUrl && await p.locator('.fila-mi-alumno').count() === 10, 'quita al alumno (quedan 10)');
  ok(!(await p.textContent('#lista-alumnos')).includes('Martínez Solís Itzel'), 'Itzel ya no está');

  // Renumerar
  await p.locator('.mas-opciones summary').tap();
  await p.locator('#renumerar').tap(); await p.locator('.confirmar-linea [data-si]').tap(); await espera(p);
  const numeros = await p.locator('.fila-mi-alumno .numero-lista').allTextContents();
  ok(numeros.join(',') === '1,2,3,4,5,6,7,8,9,10', 'renumerar desde la pantalla: ' + numeros.join(','));

  // Se conserva al recargar y al cerrar/abrir la página
  await p.reload(); await espera(p);
  ok(await p.locator('.fila-mi-alumno').count() === 10, 'al recargar se conservan los 10 alumnos');
  const p2 = await c.newPage(); vigilar(p2);
  await p.close();
  await p2.goto(BASE + 'index.html#/hoy'); await espera(p2);
  ok(await p2.getAttribute('#navegacion a[data-seccion="grupos"]', 'href') === '#/mis-grupos', 'al volver a abrir recuerda el modo real');
  await p2.locator('#navegacion a[data-seccion="grupos"]').tap(); await espera(p2);
  ok(await titulo(p2) === 'Mis grupos reales' && (await p2.textContent('.tarjeta-mi-grupo')).includes('10 alumnos'), 'Grupos abre mis grupos reales con 10 alumnos');
  ok(!(await p2.locator('.aviso-privado').evaluate(e => e.open)), 'con grupos, el aviso viene plegado');
  await p2.screenshot({ path: D + '/mis-grupos-7-lista.png', fullPage: true });

  // Editar grupo: nombre repetido, cambio y borrado
  await p2.evaluate(() => Almacen.crearGrupo({ nombre: '3° A' }));
  await p2.goto(B + 'mi-grupo-editar/' + grupoId); await espera(p2);
  ok(await p2.inputValue('#grupo-nombre') === '2° C' && await p2.inputValue('#grupo-asignatura') === 'Tecnología', 'edición trae los datos del grupo');
  await p2.fill('#grupo-nombre', '3° a'); await p2.locator('#form-grupo button[type="submit"]').tap(); await espera(p2);
  ok((await p2.textContent('#error-grupo')).includes('Ya tienes'), 'no deja renombrar a un nombre que ya existe');
  await p2.fill('#grupo-nombre', '2° B'); await p2.locator('#form-grupo button[type="submit"]').tap(); await espera(p2);
  ok(await titulo(p2) === '2° B', 'renombra el grupo');
  await p2.goto(B + 'mi-grupo-editar/' + grupoId); await espera(p2);
  await p2.locator('#borrar-grupo').tap();
  ok((await p2.textContent('.confirmar-linea')).includes('¿Borrar 2° B y sus 10 alumnos?'), 'confirmación dice cuántos alumnos se borran');
  await p2.screenshot({ path: D + '/mis-grupos-8-borrar-grupo.png', fullPage: true });
  await p2.locator('.confirmar-linea [data-si]').tap(); await espera(p2);
  ok(await titulo(p2) === 'Mis grupos reales' && await p2.locator('.tarjeta-mi-grupo').count() === 1, 'borra el grupo y regresa a la lista');

  // Enlaces a cosas que no existen
  await p2.goto(B + 'mi-grupo/g-no-existe'); await espera(p2);
  ok((await p2.textContent('.tarjeta-vacia h2')).includes('No encontramos ese grupo'), 'grupo inexistente: mensaje amable');
  await p2.goto(B + 'mi-alumno/' + grupoId + '/a-x'); await espera(p2);
  ok((await p2.textContent('.tarjeta-vacia h2')).includes('No encontramos a ese alumno'), 'alumno inexistente: mensaje amable');

  // Volver a la demostración
  await p2.goto(B + 'mis-grupos'); await espera(p2);
  await p2.locator('#volver-demo').tap(); await espera(p2);
  ok(await titulo(p2) === 'Mis grupos' && (await p2.textContent('#etiqueta-modo')).trim() === 'Demo', 'Volver a la demostración abre los grupos inventados');
  ok(await p2.getAttribute('#navegacion a[data-seccion="grupos"]', 'href') === '#/grupos', 'pestaña Grupos vuelve a la demostración');
  ok((await p2.textContent('.tarjeta-mis-grupos')).includes('1 grupo guardado'), 'la demostración recuerda que hay 1 grupo guardado');
  ok(await p2.locator('.tarjeta-grupo').count() === 3, 'la demostración sigue con sus 3 grupos');
  await c.close();

  // ---------- 4. Navegador que no deja guardar ----------
  c = await b.newContext(opciones);
  await c.addInitScript(() => {
    const falla = () => { throw new DOMException('bloqueado', 'SecurityError'); };
    Object.defineProperty(window, 'localStorage', { get: falla, configurable: true });
  });
  p = await c.newPage(); vigilar(p);
  await ir(p, 'mis-grupos');
  ok((await p.textContent('.aviso-privado summary')).includes('no deja guardar'), 'sin almacenamiento: avisa que no se guardará');
  await p.screenshot({ path: D + '/mis-grupos-9-sin-guardar.png', fullPage: true });
  await ir(p, 'mi-grupo-nuevo');
  await p.fill('#grupo-nombre', '1° A'); await p.locator('#form-grupo button[type="submit"]').tap(); await espera(p);
  ok(await titulo(p) === '1° A', 'sin almacenamiento: igual se puede trabajar en memoria');
  ok((await p.textContent('#aviso-flotante')).includes('NO se pudo guardar'), 'y avisa que no se guardó');
  await c.close();

  // ---------- 5. Escritorio ----------
  c = await b.newContext({ viewport: { width: 1280, height: 800 }, locale: 'es-MX', serviceWorkers: 'block' });
  p = await c.newPage(); vigilar(p);
  await ir(p, 'hoy');
  await p.evaluate(() => {
    const g = Almacen.crearGrupo({ nombre: '1° A', asignatura: 'Tecnología' });
    Almacen.agregarAlumnos(g.grupo.id, ['Aguilar Nava Fernanda', 'Castro Ríos Emiliano', 'Domínguez Peña Valeria']);
    Almacen.crearGrupo({ nombre: 'Club de robótica vespertino', asignatura: 'Taller extracurricular de electrónica' });
  });
  await ir(p, 'mis-grupos');
  await p.screenshot({ path: D + '/mis-grupos-10-pc.png', fullPage: true });
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 1280, 'escritorio sin desbordamiento');
  ok(JSON.stringify(await p.locator('.tarjeta-mi-grupo .grupo-insignia').allTextContents()) === '["1°A","CR"]', 'insignias: "1°A" y "CR" (Club de Robótica)');
  await c.close();

  await b.close();
  if (errores.length) { console.log('\nERRORES:\n' + errores.join('\n')); process.exit(1); }
  console.log('\nTodo bien.');
})();
