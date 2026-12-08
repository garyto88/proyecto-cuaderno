/*
 * Prueba del calendario escolar (P22) con el reloj fijo en varias fechas:
 * periodo en curso, cuenta de días de clase (sin fines de semana, vacaciones, CTE ni suspensiones),
 * aviso en Mi día, editar/agregar/quitar fechas, restablecer el ejemplo y que se conserve al recargar.
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) node herramientas/probar-calendario.js [carpeta-capturas]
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
  const abrir = async (fechaHora) => {
    const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-MX', serviceWorkers: 'block' });
    await c.clock.setFixedTime(new Date(fechaHora));
    const p = await c.newPage();
    p.on('pageerror', e => errores.push('JS: ' + e.message));
    p.on('console', m => { if (m.type() === 'error') errores.push('consola: ' + m.text()); });
    return { c, p };
  };
  const espera = p => p.waitForTimeout(250);

  // ---------- Cálculos con fechas fijas ----------
  let { c, p } = await abrir('2026-12-08T10:00:00');
  await p.goto(B + 'hoy'); await espera(p);
  const K = await p.evaluate(() => {
    const ev = Cuaderno.calendario.eventos();
    const C = Cuaderno.calendario;
    return {
      sab: C.hayClases('2026-12-12', ev), cte: C.hayClases('2026-11-27', ev), vac: C.hayClases('2027-01-04', ev), normal: C.hayClases('2026-12-09', ev),
      // 9 dic → 12 mar: dic 9-18 (8), ene 7-29 (16, menos CTE 29 = 15… se cuenta abajo), …
      hasta18: C.diasDeClaseHasta('2026-12-08', '2026-12-18', ev),
      aviso: C.avisoHoy()
    };
  });
  ok(K.sab === false && K.cte === false && K.vac === false && K.normal === true, 'hay clases: no en sábado, CTE ni vacaciones; sí un miércoles normal');
  ok(K.hasta18 === 8, 'del 9 al 18 de diciembre hay 8 días de clase: ' + K.hasta18);
  // Conteo independiente hasta el 12 de marzo
  const esperado = (() => {
    const sin = new Set(['2027-01-29', '2027-02-01', '2027-02-26']);
    let n = 1; // hoy (martes 8) también es día de clase
    for (let d = new Date(2026, 11, 9); d <= new Date(2027, 2, 12); d.setDate(d.getDate() + 1)) {
      const iso = d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0');
      const dia = d.getDay();
      if (dia === 0 || dia === 6 || sin.has(iso) || (iso >= '2026-12-21' && iso <= '2027-01-06')) continue;
      n++;
    }
    return n;
  })();
  ok(K.aviso.titulo === 'Faltan ' + esperado + ' días de clase para cerrar el segundo trimestre', 'aviso: ' + K.aviso.titulo + ' (esperado ' + esperado + ')');
  ok(K.aviso.detalle === 'Cierra el viernes 12 de marzo (en 94 días).' && K.aviso.urgente === false, 'detalle: ' + K.aviso.detalle);
  ok(await p.locator('.aviso-calendario').count() === 1 && (await p.textContent('.aviso-calendario')).includes('segundo trimestre'), 'Mi día muestra la cuenta regresiva');
  await p.locator('.aviso-calendario').tap(); await espera(p);
  ok((await p.textContent('#titulo-pantalla')).trim() === 'Calendario escolar' && (await p.textContent('#etiqueta-modo')).trim() === 'Demo', 'abre el calendario (de ejemplo: etiqueta Demo)');
  ok((await p.textContent('.cuenta-regresiva strong')).trim() === String(esperado), 'cuenta regresiva grande: ' + esperado);
  ok((await p.textContent('.aviso-demo')).includes('Calendario de ejemplo'), 'avisa que es un calendario de ejemplo');
  ok((await p.locator('.lista-eventos').first().locator('.evento').first().textContent()).includes('Vacaciones de invierno'), 'próxima fecha: vacaciones de invierno');
  ok(await p.locator('.mes-calendario[open] summary').textContent().then(t => t.startsWith('Diciembre 2026')), 'el mes actual viene abierto');
  await p.screenshot({ path: D + '/calendario-1.png', fullPage: true });
  await c.close();

  // Cerca del cierre: aviso urgente; víspera de CTE
  ({ c, p } = await abrir('2027-02-25T09:00:00'));
  await p.goto(B + 'hoy'); await espera(p);
  const A = await p.evaluate(() => Cuaderno.calendario.avisoHoy());
  ok(A.urgente === true && /Faltan 1\d días de clase|Faltan [1-9] días de clase/.test(A.titulo), 'febrero 25: ' + A.titulo + ' (urgente)');
  ok(A.extra === 'Mañana no hay clases: Consejo Técnico Escolar.', 'avisa que mañana es Consejo Técnico');
  ok(await p.locator('.aviso-calendario-urgente').count() === 1, 'Mi día lo muestra en color de alerta');
  await p.screenshot({ path: D + '/calendario-2-mi-dia.png' });
  await c.close();
  // En vacaciones (no hay periodo nuevo, sigue el segundo) y fuera de ciclo
  ({ c, p } = await abrir('2027-08-10T09:00:00'));
  await p.goto(B + 'calendario'); await espera(p);
  ok((await p.textContent('.tarjeta-periodo h2')).includes('No hay un periodo de evaluación en curso'), 'fuera del ciclo: no hay periodo en curso');
  ok(await p.evaluate(() => Cuaderno.calendario.avisoHoy()) === null, 'fuera del ciclo: Mi día sin aviso de calendario');
  await c.close();

  // ---------- Editar ----------
  ({ c, p } = await abrir('2026-12-08T10:00:00'));
  await p.goto(B + 'hoy'); await p.evaluate(() => localStorage.clear()); await p.goto(B + 'mas'); await p.reload(); await espera(p);
  ok(await p.locator('a.opcion-menu[href="#/calendario"]').count() === 1, 'Más tiene "Calendario escolar"');
  await p.goto(B + 'calendario'); await espera(p);
  // Cambiar el cierre del segundo trimestre
  await p.locator('.mes-calendario').filter({ hasText: 'Noviembre 2026' }).locator('summary').tap();
  await p.locator('.evento', { hasText: 'Segundo trimestre' }).first().tap(); await espera(p);
  ok((await p.textContent('#titulo-pantalla')).trim() === 'Cambiar fecha' && await p.inputValue('#ev-fin') === '2027-03-12', 'edición trae las fechas');
  await p.fill('#ev-fin', '2026-11-01');
  await p.locator('#form-evento button[type="submit"]').tap(); await espera(p);
  ok((await p.textContent('#error-evento')).includes('no puede ser antes'), 'no deja fin antes del inicio');
  await p.fill('#ev-fin', '2026-12-18');
  await p.locator('#form-evento button[type="submit"]').tap(); await espera(p);
  ok((await p.textContent('.cuenta-regresiva strong')).trim() === '9' && (await p.textContent('#etiqueta-modo')).trim() === 'Mis datos', 'nuevo cierre 18 dic: 9 días de clase; ahora es "tu calendario"');
  // Agregar un día sin clases
  await p.locator('a[href="#/calendario-evento/nuevo"]').tap(); await espera(p);
  await p.selectOption('#ev-tipo', 'suspension');
  ok(await p.inputValue('#ev-nombre') === 'Suspensión de clases', 'al cambiar el tipo cambia el nombre sugerido');
  await p.fill('#ev-nombre', 'Festival navideño');
  await p.fill('#ev-inicio', '2026-12-17'); await p.dispatchEvent('#ev-inicio', 'change');
  ok(await p.inputValue('#ev-fin') === '2026-12-17', 'el fin se ajusta al inicio');
  await p.locator('#form-evento button[type="submit"]').tap(); await espera(p);
  ok((await p.textContent('.cuenta-regresiva strong')).trim() === '8', 'con el festival (sin clases) quedan 8 días');
  ok((await p.textContent('.lista-eventos')).includes('Festival navideño'), 'aparece en próximas fechas');
  await p.reload(); await espera(p);
  ok((await p.textContent('.cuenta-regresiva strong')).trim() === '8', 'se conserva al recargar');
  // Quitar
  await p.locator('.evento', { hasText: 'Festival navideño' }).first().tap(); await espera(p);
  await p.locator('#borrar-evento').tap(); await p.locator('.confirmar-linea [data-si]').tap(); await espera(p);
  ok((await p.textContent('.cuenta-regresiva strong')).trim() === '9', 'quitar la fecha: vuelven a ser 9');
  // Restablecer
  await p.locator('#restablecer').tap(); await p.locator('.confirmar-linea [data-si]').tap(); await espera(p);
  ok((await p.textContent('.cuenta-regresiva strong')).trim() === String(esperado) && (await p.textContent('#etiqueta-modo')).trim() === 'Demo', 'restablecer vuelve al ejemplo');
  // Viaja en el respaldo
  const enRespaldo = await p.evaluate(() => { Almacen.guardarCalendario(Cuaderno.calendario.eventos().slice(0, 3)); return Almacen.respaldo().datos.calendario.length; });
  ok(enRespaldo === 3, 'el calendario propio viaja en el respaldo');
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'sin desbordamiento a 390 px');
  await c.close();

  await b.close();
  if (errores.length) { console.log('\nERRORES:\n' + errores.join('\n')); process.exit(1); }
  console.log('\nTodo bien.');
})().catch(e => { console.error(e); process.exit(1); });
