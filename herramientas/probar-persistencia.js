/*
 * Prueba de persistencia (P25): los datos del maestro se conservan al CERRAR el navegador
 * y volver a abrirlo, con y sin internet.
 *
 * A diferencia de las demás pruebas (que solo recargan la página), aquí se usa un perfil de
 * navegador guardado en disco (launchPersistentContext), con el service worker activo, como
 * un celular o una computadora de verdad:
 *   1. Primera vez: se llena todo DESDE LA PANTALLA (recorrido de bienvenida, grupo, alumnos,
 *      pase de lista, nota del diario, firma y observación del reporte, fecha del calendario).
 *   2. Se cierra el navegador por completo y se vuelve a abrir con internet: todo sigue igual.
 *   3. Se cierra y se abre SIN internet: la app abre desde la copia guardada, los datos están
 *      y se puede pasar lista sin conexión.
 *   4. Se cierra y se abre otra vez con internet: el cambio hecho sin conexión se conservó.
 * Se repite a 390 px (celular, táctil) y a 1280 px (escritorio).
 *
 * Uso:
 *   python3 -m http.server 8123 &      (o BASE=https://garyto88.github.io/proyecto-cuaderno/)
 *   NODE_PATH=$(npm root -g) node herramientas/probar-persistencia.js [carpeta-capturas]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const os = require('os');
const path = require('path');

const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
const BASE = process.env.BASE || 'http://localhost:8123/';
const B = BASE + 'index.html';
const CLAVE = 'cuaderno.mis-datos.v1';

const tamanos = [
  { nombre: 'cel', viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true },
  { nombre: 'pc', viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false }
];

const errores = [];
const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };

const ALUMNOS = ['Ávila Núñez Sofía', 'Beltrán Ruiz Luis Ángel', 'Castro Peña Ximena', 'Díaz Ortega Iñaki'];
const TEMA = 'Circuito en serie con LED y resistencia de 220 Ω';
const INCIDENCIAS = 'Faltó un multímetro; se trabajó en equipos de tres.';
const PENDIENTES = 'Revisar los reportes de práctica el jueves.';
const OBSERVACION = 'Participa con entusiasmo en las prácticas. Gracias por su apoyo en casa.';
const DOCENTE = 'Profr. Juan Ejemplo';
const ESCUELA = 'Secundaria Técnica Ejemplo';
const EVENTO = 'Festival de fin de año (prueba)';

(async () => {
  for (const t of tamanos) {
    const perfil = fs.mkdtempSync(path.join(os.tmpdir(), 'cuaderno-perfil-'));
    const pre = '[' + t.nombre + '] ';
    let ctx, p;
    const ruidoRed = [];

    const abrir = async (offline) => {
      ctx = await chromium.launchPersistentContext(perfil, {
        viewport: t.viewport, isMobile: t.isMobile, hasTouch: t.hasTouch, locale: 'es-MX', offline: !!offline
      });
      p = ctx.pages()[0] || await ctx.newPage();
      p.on('pageerror', e => errores.push(pre + 'JS: ' + e.message));
      p.on('console', m => {
        if (m.type() !== 'error') return;
        // Sin internet, el navegador registra las peticiones que no salen; eso es esperado.
        if (offline && /ERR_INTERNET_DISCONNECTED|Failed to fetch|net::/.test(m.text())) { ruidoRed.push(m.text()); return; }
        errores.push(pre + 'consola: ' + m.text());
      });
    };
    const cerrar = async () => { await ctx.close(); };
    const toca = loc => t.hasTouch ? loc.tap() : loc.click();
    const espera = ms => p.waitForTimeout(ms || 300);
    const ir = async ruta => { await p.goto(B + '#/' + ruta); await espera(); };
    const titulo = async () => (await p.textContent('#titulo-pantalla')).trim();
    const texto = async sel => {
      const l = p.locator(sel).first();
      if (!(await l.count())) return '';
      return ((await l.textContent()) || '').replace(/\s+/g, ' ').trim();
    };
    const guardado = () => p.evaluate(k => {
      const o = {}; for (let i = 0; i < localStorage.length; i++) { const c = localStorage.key(i); if (c.startsWith('cuaderno.')) o[c] = localStorage.getItem(c); }
      o[k] = o[k] || null; return o;
    }, CLAVE);
    const sinDesborde = async (nombre) => {
      const ancho = await p.evaluate(() => document.documentElement.scrollWidth);
      ok(ancho <= t.viewport.width, pre + nombre + ': sin desbordamiento a lo ancho (' + ancho + ' px)');
    };

    // ================= 1. Primera vez: llenar todo desde la pantalla =================
    await abrir(false);
    await p.goto(B); await espera(500);
    ok(await p.locator('#probar-demo').isVisible(), pre + 'abre en la página de presentación');
    await toca(p.locator('#probar-demo')); await espera(500);
    ok(await p.evaluate(() => !!document.querySelector('.dialogo-bienvenida[open]')), pre + 'la primera vez sale el recorrido de bienvenida');
    await toca(p.locator('.bienvenida-saltar')); await espera(400);
    ok(!(await p.evaluate(() => !!document.querySelector('.dialogo-bienvenida[open]'))), pre + '"Saltar" cierra el recorrido');

    // Mis grupos reales
    await ir('grupos');
    await toca(p.locator('.tarjeta-mis-grupos a')); await espera();
    ok(await titulo() === 'Mis grupos reales' && (await texto('#etiqueta-modo')) === 'Mis datos', pre + 'entra a Mis grupos reales');
    await toca(p.locator('a[href="#/mi-grupo-nuevo"]').first()); await espera();
    await p.fill('#grupo-nombre', '1° A');
    await p.fill('#grupo-asignatura', 'Tecnología');
    await toca(p.locator('.color-opcion').nth(3));
    await toca(p.locator('form#form-grupo button[type="submit"]')); await espera();
    ok(/#\/mi-grupo\/g-/.test(p.url()) && await titulo() === '1° A', pre + 'crea el grupo 1° A');
    const gid = p.url().split('/').pop();
    const colorGrupo = await p.locator('.grupo-insignia').evaluate(e => getComputedStyle(e).backgroundColor);

    await toca(p.locator('.tarjeta-vacia a[href^="#/mi-agregar/"]')); await espera();
    await p.fill('#texto-alumnos', ALUMNOS.join('\n')); await espera();
    await toca(p.locator('#boton-agregar')); await espera();
    ok(await p.locator('.fila-mi-alumno').count() === 4, pre + 'agrega 4 alumnos pegando la lista');

    // Pase de lista de hoy: Luis falta, Ximena llega tarde
    await toca(p.locator('a[href="#/mi-lista/' + gid + '"]')); await espera();
    await toca(p.locator('.fila-lista').nth(1).locator('label.opcion-F'));
    await toca(p.locator('.fila-lista').nth(2).locator('label.opcion-R')); await espera();
    ok((await texto('#estado-guardado')).includes('Guardado en este dispositivo'), pre + 'el pase de lista se guarda solo');
    await toca(p.locator('#guardar-lista')); await espera();
    ok((await texto('.resumen-principal')).includes('3 de 4'), pre + 'resumen: 3 de 4 vinieron');

    // Diario de clase
    await ir('mi-nota/' + gid);
    await p.fill('#nota-tema', TEMA);
    await p.fill('#nota-incidencias', INCIDENCIAS);
    await p.fill('#nota-pendientes', PENDIENTES); await espera(800);
    ok((await texto('#estado-nota')).includes('Guardada'), pre + 'la nota del diario se guarda sola');
    await toca(p.locator('#form-nota button[type="submit"]')); await espera();

    // Firma y observación del reporte para papás
    await ir('mi-reportes/' + gid);
    await p.fill('#aj-docente', DOCENTE); await p.dispatchEvent('#aj-docente', 'change');
    await p.fill('#aj-escuela', ESCUELA); await p.dispatchEvent('#aj-escuela', 'change'); await espera();
    ok((await texto('#estado-ajustes')).includes('Guardado'), pre + 'firma del reporte guardada');
    await toca(p.locator('.fila-mi-alumno a').nth(1)); await espera();
    await p.locator('#observacion').fill(OBSERVACION); await espera(800);
    ok((await texto('#estado-observacion')).includes('Guardada'), pre + 'observación para la familia guardada');

    // Calendario: una fecha propia
    await ir('calendario-evento/nuevo');
    await p.selectOption('#ev-tipo', 'suspension');
    await p.fill('#ev-nombre', EVENTO);
    await p.fill('#ev-inicio', '2026-12-18'); await p.dispatchEvent('#ev-inicio', 'change');
    await toca(p.locator('#form-evento button[type="submit"]')); await espera();
    ok((await texto('#contenido')).includes(EVENTO), pre + 'fecha propia agregada al calendario');

    // Esperar a que el service worker tenga la copia para usarse sin internet
    const swListo = await p.evaluate(async () => {
      if (!('serviceWorker' in navigator)) return false;
      const r = await navigator.serviceWorker.ready;
      return !!(r && r.active);
    });
    ok(swListo, pre + 'el service worker queda activo (copia para usar sin internet)');
    await ir('hoy'); await espera(1500); // da tiempo a terminar de guardar la copia
    const antes = await guardado();
    const datos1 = JSON.parse(antes[CLAVE] || '{}');
    ok(datos1.grupos && datos1.grupos.length === 1 && datos1.alumnos.length === 4, pre + 'lo capturado está en el almacenamiento del navegador');
    await cerrar();

    // ================= 2. Cerrar y volver a abrir CON internet =================
    await abrir(false);
    await p.goto(B); await espera(500);
    const despues = await guardado();
    ok(JSON.stringify(despues) === JSON.stringify(antes), pre + 'al volver a abrir, lo guardado es idéntico (grupo, alumnos, lista, diario, firma, observación, calendario, modo y recorrido)');
    await toca(p.locator('#probar-demo')); await espera(500);
    ok(!(await p.evaluate(() => !!document.querySelector('.dialogo-bienvenida[open]'))), pre + 'el recorrido de bienvenida ya no vuelve a salir');
    // Mi día es de la demostración (etiqueta "Demo"), pero en modo real agrega arriba tus grupos.
    const filaHoy = await texto('.fila-hoy-real');
    ok(filaHoy.includes('1° A') && filaHoy.includes('Lista tomada'), pre + 'Mi día sigue en modo real: muestra 1° A con "✓ Lista tomada"');
    ok(await p.getAttribute('#navegacion a[data-seccion="grupos"]', 'href') === '#/mis-grupos', pre + 'la pestaña Grupos sigue apuntando a Mis grupos reales');

    await toca(p.locator('#navegacion a[data-seccion="grupos"]')); await espera();
    ok(await titulo() === 'Mis grupos reales' && (await texto('#contenido')).includes('1° A'), pre + 'Mis grupos reales muestra el grupo 1° A');
    await ir('mi-grupo/' + gid);
    const filas = await p.locator('.fila-mi-alumno').allTextContents();
    ok(filas.length === 4 && ALUMNOS.every((n, i) => filas[i].replace(/\s+/g, ' ').includes((i + 1) + ' ' + n)), pre + 'los 4 alumnos siguen con su número y acentos: ' + filas.map(f => f.replace(/\s+/g, ' ').trim()).join(' | '));
    ok(await p.locator('.grupo-insignia').evaluate(e => getComputedStyle(e).backgroundColor) === colorGrupo, pre + 'el grupo conserva su color');
    await p.screenshot({ path: D + '/persistencia-' + t.nombre + '-1-grupo.png', fullPage: true });

    await ir('mi-lista/' + gid);
    ok(await p.textContent('#cuenta-F') === '1' && await p.textContent('#cuenta-R') === '1' && await p.textContent('#cuenta-A') === '2', pre + 'el pase de lista de hoy sigue: 2 A, 1 F, 1 R');
    await ir('mi-historial/' + gid);
    ok((await texto('#contenido')).includes('Beltrán Ruiz Luis Ángel'), pre + 'el historial de asistencia muestra a los alumnos');
    await ir('mi-diario/' + gid);
    const nota = await texto('.nota-diario');
    ok(nota.includes(TEMA) && nota.includes(INCIDENCIAS) && nota.includes(PENDIENTES), pre + 'la nota del diario sigue completa');
    await p.fill('#buscar-diario', 'resistencia'); await espera();
    ok(await p.locator('.nota-diario').count() === 1, pre + 'el buscador del diario la encuentra');
    await ir('mi-reportes/' + gid);
    ok(await p.inputValue('#aj-docente') === DOCENTE && await p.inputValue('#aj-escuela') === ESCUELA, pre + 'la firma del reporte sigue');
    await toca(p.locator('.fila-mi-alumno a').nth(1)); await espera();
    ok(await p.inputValue('#observacion') === OBSERVACION, pre + 'la observación para la familia sigue');
    ok((await p.inputValue('#mensaje')).includes('*Observación:* ' + OBSERVACION) && (await p.inputValue('#mensaje')).includes(DOCENTE), pre + 'el mensaje para WhatsApp la incluye con la firma');
    await ir('calendario');
    ok((await texto('#contenido')).includes(EVENTO) && (await texto('#etiqueta-modo')) === 'Mis datos', pre + 'el calendario conserva la fecha propia');
    await sinDesborde('calendario');
    await p.screenshot({ path: D + '/persistencia-' + t.nombre + '-2-calendario.png', fullPage: true });
    await ir('hoy');
    await p.screenshot({ path: D + '/persistencia-' + t.nombre + '-3-hoy.png', fullPage: true });
    await cerrar();

    // ================= 3. Cerrar y abrir SIN internet =================
    await abrir(true);
    let cargo = true;
    try { await p.goto(B, { timeout: 15000 }); } catch (e) { cargo = false; ok(false, pre + 'sin internet la app no abrió: ' + e.message); }
    if (cargo) {
      await espera(600);
      ok(await p.locator('#probar-demo').isVisible(), pre + 'sin internet abre desde la copia guardada');
      ok(await p.evaluate(() => !navigator.onLine), pre + '(el navegador está de verdad sin conexión)');
      await ir('mi-grupo/' + gid);
      ok(await p.locator('.fila-mi-alumno').count() === 4, pre + 'sin internet: los 4 alumnos están');
      await ir('mi-lista/' + gid);
      ok(await p.textContent('#cuenta-F') === '1', pre + 'sin internet: la lista de hoy está');
      // Cambio sin conexión: Díaz Ortega Iñaki también falta
      await toca(p.locator('.fila-lista').nth(3).locator('label.opcion-F')); await espera();
      ok((await texto('#estado-guardado')).includes('Guardado en este dispositivo') && await p.textContent('#cuenta-F') === '2', pre + 'sin internet se puede cambiar la lista y se guarda');
      await ir('mi-diario/' + gid);
      ok((await texto('.nota-diario')).includes(TEMA), pre + 'sin internet: el diario está');
      await ir('calendario');
      ok((await texto('#contenido')).includes(EVENTO), pre + 'sin internet: el calendario está');
      await sinDesborde('calendario sin internet');
      await p.screenshot({ path: D + '/persistencia-' + t.nombre + '-4-sin-internet.png', fullPage: true });
    }
    await cerrar();

    // ================= 4. Volver a abrir con internet: el cambio sin conexión se conservó =================
    await abrir(false);
    await p.goto(B + '#/mi-lista/' + gid); await espera(500);
    ok(await p.textContent('#cuenta-F') === '2' && await p.textContent('#cuenta-A') === '1', pre + 'el cambio hecho sin internet se conservó al volver a abrir');
    const fin = JSON.parse((await guardado())[CLAVE] || '{}');
    const lista = Object.values(fin.asistencias[gid] || {})[0] || {};
    ok(Object.values(lista).sort().join('') === 'AFFR', pre + 'lo guardado: 1 A, 2 F, 1 R');
    await cerrar();

    if (ruidoRed.length) console.log(pre + '(sin internet, el navegador anotó ' + ruidoRed.length + ' peticiones que no salieron; es lo esperado)');
    fs.rmSync(perfil, { recursive: true, force: true });
  }

  console.log(errores.length ? '\n' + errores.length + ' FALLAS:\n' + errores.join('\n') : '\nTodo bien.');
  process.exit(errores.length ? 1 : 0);
})().catch(e => { console.error(e); process.exit(1); });
