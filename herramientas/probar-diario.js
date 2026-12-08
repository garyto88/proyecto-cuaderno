/*
 * Prueba del diario de clase (P21): guardar notas por grupo y día, pendientes, buscador sin acentos,
 * filtros, borrar, y que viaje en el respaldo.
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/probar-diario.js [carpeta-capturas]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html#/';

(async () => {
  const b = await chromium.launch();
  const errores = [];
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-MX', serviceWorkers: 'block' });
  const p = await c.newPage();
  p.on('pageerror', e => errores.push('JS: ' + e.message));
  p.on('console', m => { if (m.type() === 'error') errores.push('consola: ' + m.text()); });
  const espera = (ms) => p.waitForTimeout(ms || 250);
  const titulo = async () => (await p.textContent('#titulo-pantalla')).trim();

  // ---------- Almacen ----------
  await p.goto(B + 'hoy'); await espera();
  const U = await p.evaluate(() => {
    localStorage.clear(); Almacen._reiniciarMemoria();
    const r = {};
    const g = Almacen.crearGrupo({ nombre: '2° B' }).grupo;
    r.mala = Almacen.guardarNota(g.id, '2026-02-30', { tema: 'x' }).ok;
    r.larga = Almacen.guardarNota(g.id, '2026-12-01', { tema: 'x'.repeat(1001) }).ok;
    r.vacia = Almacen.guardarNota(g.id, '2026-12-01', { tema: '   ', incidencias: '' });
    r.hayVacia = !!Almacen.nota(g.id, '2026-12-01');
    Almacen.guardarNota(g.id, '2026-12-01', { tema: '  Ley de Ohm \r\n\r\n\r\n práctica 1 ', pendientes: '', hecho: true });
    r.n1 = Almacen.nota(g.id, '2026-12-01');
    Almacen.guardarNota(g.id, '2026-12-02', { tema: 'Resistencias', pendientes: 'Revisar reportes' });
    r.marcar = Almacen.marcarPendiente(g.id, '2026-12-02', true).ok && Almacen.nota(g.id, '2026-12-02').hecho;
    r.marcarSin = Almacen.marcarPendiente(g.id, '2026-12-01', true).ok;
    r.orden = Almacen.notas().map(n => n.fecha).join(',');
    r.cuenta = Almacen.cuenta().notas;
    r.respaldo = Object.keys(Almacen.respaldo().datos.diario[g.id]).length;
    Almacen.guardarNota(g.id, '2026-12-02', { tema: '', pendientes: '' });
    r.borradaAlVaciar = !Almacen.nota(g.id, '2026-12-02');
    Almacen.borrarGrupo(g.id);
    r.trasBorrarGrupo = Object.keys(JSON.parse(localStorage.getItem('cuaderno.mis-datos.v1')).diario).length;
    return r;
  });
  ok(U.mala === false && U.larga === false, 'rechaza fecha inválida y textos de más de 1000 letras');
  ok(U.vacia.ok && U.vacia.nota === null && !U.hayVacia, 'una nota vacía no se guarda');
  ok(U.n1.tema === 'Ley de Ohm \n\n práctica 1' && U.n1.hecho === false, 'limpia espacios y renglones de más; "hecho" solo si hay pendiente');
  ok(U.marcar === true && U.marcarSin === false, 'marcar pendiente como hecho (solo si hay pendiente)');
  ok(U.orden === '2026-12-02,2026-12-01', 'notas de la más reciente a la más antigua');
  ok(U.cuenta === 2 && U.respaldo === 2, 'el respaldo incluye las notas');
  ok(U.borradaAlVaciar === true, 'vaciar todos los campos borra la nota');
  ok(U.trasBorrarGrupo === 0, 'borrar el grupo borra su diario');

  // ---------- Pantallas ----------
  await p.evaluate(() => { localStorage.clear(); Almacen._reiniciarMemoria(); });
  await p.goto(B + 'planear'); await espera();
  ok(await p.locator('a.opcion-menu[href="#/mi-diario"] .insignia').count() === 0, 'Planear tiene "Diario de clase"');
  await p.locator('a.opcion-menu[href="#/mi-diario"]').tap(); await espera();
  ok((await p.textContent('.tarjeta-vacia h2')).includes('Primero crea tus grupos'), 'sin grupos: explica y lleva a Mis grupos');
  const ids = await p.evaluate(() => {
    const a = Almacen.crearGrupo({ nombre: '2° B' }).grupo;
    const b2 = Almacen.crearGrupo({ nombre: '3° A' }).grupo;
    Almacen.agregarAlumnos(a.id, ['Uno Ana']);
    Almacen.guardarNota(a.id, '2026-12-01', { tema: 'Código de colores de resistencias', incidencias: 'Faltó material', pendientes: 'Traer protoboard' });
    Almacen.guardarNota(b2.id, '2026-12-02', { tema: 'Electrónica básica: el LED', incidencias: 'Simulacro de sismo a las 10:00' });
    Almacen.ponerModo('real');
    return { a: a.id, b: b2.id };
  });
  await p.goto(B + 'mi-grupo/' + ids.a); await espera();
  await p.locator('a[href="#/mi-diario/' + ids.a + '"]').tap(); await espera();
  ok(await titulo() === 'Diario 2° B' && await p.locator('.nota-diario').count() === 1, 'diario del grupo 2° B (1 nota)');
  await p.locator('a.boton[href="#/mi-nota/' + ids.a + '"]').tap(); await espera();
  ok(await titulo() === 'Nota 2° B' && (await p.textContent('.fecha-lista')).includes('Hoy,'), 'nota de hoy');
  ok((await p.textContent('.pendiente-anterior')).includes('Traer protoboard'), 'muestra el pendiente de la clase anterior');
  await p.fill('#nota-tema', 'Ley de Ohm: práctica con multímetro'); await espera(700);
  ok((await p.textContent('#estado-nota')).includes('Guardada'), 'se guarda sola al escribir');
  await p.fill('#nota-pendientes', 'Calificar la práctica de Ohm');
  await p.locator('#pendiente-hecho').tap(); await espera();
  ok(await p.locator('.pendiente-anterior').count() === 0 && await p.evaluate(g => Almacen.nota(g, '2026-12-01').hecho, ids.a), '"Ya lo hice" marca el pendiente anterior');
  await p.screenshot({ path: D + '/diario-1-nota.png', fullPage: true });
  await p.locator('#form-nota button[type="submit"]').tap(); await espera();
  ok(await titulo() === 'Diario 2° B' && await p.locator('.nota-diario').count() === 2, 'Listo: vuelve al diario (2 notas)');
  ok((await p.locator('.nota-diario').first().textContent()).includes('Calificar la práctica de Ohm'), 'la nota de hoy queda primero, con su pendiente');
  // Recargar: se conserva
  await p.reload(); await espera();
  ok(await p.locator('.nota-diario').count() === 2, 'se conserva al recargar');

  // Diario general, filtros y buscador
  await p.goto(B + 'mi-diario'); await espera();
  ok(await p.locator('.nota-diario').count() === 3 && await p.locator('.filtro-grupos .chip').count() === 3, 'diario general: 3 notas y filtros Todos/2° B/3° A');
  await p.fill('#buscar-diario', 'electronica'); await espera();
  ok(await p.locator('.nota-diario').count() === 1 && (await p.innerHTML('.nota-diario')).includes('<mark>Electrónica</mark>'), 'buscar "electronica" (sin acento) encuentra y resalta "Electrónica"');
  await p.fill('#buscar-diario', 'SISMO'); await espera();
  ok(await p.locator('.nota-diario').count() === 1 && (await p.innerHTML('.nota-diario')).includes('<mark>sismo</mark>'), 'buscar en incidencias, sin importar mayúsculas');
  await p.fill('#buscar-diario', 'zzzz'); await espera();
  ok((await p.textContent('#lista-diario')).includes('No hay notas con esa búsqueda'), 'sin resultados: mensaje');
  await p.fill('#buscar-diario', ''); await p.check('#solo-pendientes'); await espera();
  ok(await p.locator('.nota-diario').count() === 1 && (await p.textContent('.nota-diario')).includes('Calificar'), 'solo pendientes sin hacer: 1');
  await p.locator('.nota-diario input[data-hecho]').click(); await espera();
  ok(await p.locator('.nota-diario').count() === 0, 'al marcarlo hecho desaparece del filtro');
  await p.uncheck('#solo-pendientes'); await espera();
  ok(await p.locator('.nota-pendiente.hecho').count() === 2, 'en la lista completa se ven tachados (2 hechos)');
  await p.screenshot({ path: D + '/diario-2-lista.png', fullPage: true });
  await p.locator('.filtro-grupos .chip', { hasText: '3° A' }).tap(); await espera();
  ok(await titulo() === 'Diario 3° A' && await p.locator('.nota-diario').count() === 1, 'filtro por grupo 3° A');

  // Editar otro día y borrar
  await p.locator('.nota-cabecera').first().tap(); await espera();
  ok(p.url().endsWith('/2026-12-02') && await p.inputValue('#nota-incidencias') === 'Simulacro de sismo a las 10:00', 'abre la nota del 2 de diciembre');
  await p.locator('#borrar-nota').tap(); await p.locator('.confirmar-linea [data-si]').tap(); await espera();
  ok(await titulo() === 'Diario 3° A' && (await p.textContent('#contenido')).includes('Todavía no hay notas'), 'borrar nota');
  // Fecha futura
  await p.goto(B + 'mi-nota/' + ids.a + '/2099-01-01'); await espera();
  ok((await p.textContent('.tarjeta-vacia h2')).includes('Elige hoy o un día anterior'), 'no deja notas de días futuros');
  // Desde el resumen de la lista
  const hoy = await p.evaluate(() => Almacen.hoy());
  await p.evaluate(g => { const al = Almacen.alumnosDe(g); Almacen.guardarLista(g, Almacen.hoy(), { [al[0].id]: 'A' }); }, ids.a);
  await p.goto(B + 'mi-lista-resumen/' + ids.a + '/' + hoy); await espera();
  ok((await p.textContent('.acciones-resumen')).includes('Ver nota de la clase'), 'el resumen de la lista enlaza a la nota del día');
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'sin desbordamiento a 390 px');

  await b.close();
  if (errores.length) { console.log('\nERRORES:\n' + errores.join('\n')); process.exit(1); }
  console.log('\nTodo bien.');
})().catch(e => { console.error(e); process.exit(1); });
