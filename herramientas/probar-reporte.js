/*
 * Prueba del reporte para papás (P20): grupos reales (asistencia + observación guardada + firma)
 * y demostración (además calificación parcial y trabajos sin entregar). Texto para WhatsApp y PDF.
 * jsPDF se sirve desde una copia local:  npm pack jspdf@2.5.1 && tar xzf jspdf-2.5.1.tgz
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) JSPDF=ruta/jspdf.umd.min.js node herramientas/probar-reporte.js [carpeta-salida]
 * Revisa el texto de los PDF con pdftotext (poppler-utils) si está instalado.
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html#/';
if (!process.env.JSPDF) { console.log('Falta JSPDF=ruta/jspdf.umd.min.js'); process.exit(2); }

const textoPDF = archivo => { try { return execFileSync('pdftotext', ['-layout', archivo, '-'], { encoding: 'utf8' }); } catch (e) { return null; } };
const paginasPDF = archivo => { try { return Number(/Pages:\s+(\d+)/.exec(execFileSync('pdfinfo', [archivo], { encoding: 'utf8' }))[1]); } catch (e) { return null; } };

(async () => {
  const b = await chromium.launch();
  const errores = [];
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  let cdn = true;
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-MX', serviceWorkers: 'block', acceptDownloads: true, permissions: ['clipboard-read', 'clipboard-write'] });
  const p = await c.newPage();
  p.on('pageerror', e => errores.push('JS: ' + e.message));
  p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errores.push('consola: ' + m.text()); });
  await p.route('https://cdn.jsdelivr.net/npm/jspdf@2.5.1/**', r => cdn ? r.fulfill({ path: process.env.JSPDF, contentType: 'application/javascript' }) : r.abort());
  await p.route('https://wa.me/**', r => r.fulfill({ body: 'whatsapp', contentType: 'text/plain' }));
  const espera = () => p.waitForTimeout(250);
  const titulo = async () => (await p.textContent('#titulo-pantalla')).trim();

  // ---------- Grupos reales ----------
  await p.goto(B + 'hoy'); await espera();
  const ids = await p.evaluate(() => {
    localStorage.clear(); Almacen._reiniciarMemoria();
    const g = Almacen.crearGrupo({ nombre: '2° B', asignatura: 'Tecnología' }).grupo;
    Almacen.agregarAlumnos(g.id, ['Ávila Peña Ana Sofía', 'Beltrán Ruiz Luis', 'Castro Díaz Eva']);
    const [a, l, e] = Almacen.alumnosDe(g.id);
    Almacen.guardarLista(g.id, '2026-12-01', { [a.id]: 'A', [l.id]: 'F', [e.id]: 'R' });
    Almacen.guardarLista(g.id, '2026-12-02', { [a.id]: 'J', [l.id]: 'F', [e.id]: 'A' });
    Almacen.guardarLista(g.id, '2026-12-03', { [a.id]: 'A', [l.id]: 'A', [e.id]: 'A' });
    Almacen.ponerModo('real');
    return { g: g.id, a: a.id, l: l.id, e: e.id };
  });
  await p.goto(B + 'mi-grupo/' + ids.g); await espera();
  await p.locator('a[href="#/mi-reportes/' + ids.g + '"]').tap(); await espera();
  ok(await titulo() === 'Reportes 2° B', 'Reportes del grupo real');
  ok(await p.locator('.fila-mi-alumno').count() === 3 && (await p.textContent('.lista-alumnos')).includes('Asistencia 33'), 'lista con asistencia (Luis 33 %)');
  ok(await p.locator('details.mas-opciones').evaluate(e => e.open), 'sin firma: el panel de firma viene abierto');
  await p.fill('#aj-docente', 'Profr. Juan Ejemplo'); await p.dispatchEvent('#aj-docente', 'change');
  await p.fill('#aj-escuela', 'Secundaria Técnica Ejemplo'); await p.dispatchEvent('#aj-escuela', 'change'); await espera();
  ok((await p.textContent('#estado-ajustes')).includes('Guardado') && (await p.evaluate(() => Almacen.ajustes().docente)) === 'Profr. Juan Ejemplo', 'firma guardada');
  await p.screenshot({ path: D + '/reporte-1-grupo.png', fullPage: true });

  await p.locator('.fila-mi-alumno a').nth(1).tap(); await espera();
  ok(await titulo() === 'Reporte para la familia' && (await p.textContent('.nombre-historial')).includes('Beltrán Ruiz Luis'), 'reporte de Luis');
  ok((await p.textContent('.navegar-posicion')).trim() === '2 de 3', 'navegación 2 de 3');
  let msg = await p.inputValue('#mensaje');
  ok(msg.startsWith('Buen día. Le saluda Profr. Juan Ejemplo, docente de Tecnología de Beltrán Ruiz Luis (grupo 2° B, Secundaria Técnica Ejemplo).'), 'saludo con firma y escuela');
  ok(msg.includes('*Asistencia:* 33 % (2 faltas y 0 retardos en 3 clases).'), 'asistencia en el mensaje');
  ok(!/Calificación|Trabajos/.test(msg), 'grupos reales: sin calificación ni trabajos (no existen todavía)');
  ok(msg.includes('Con su apoyo en casa puede mejorar'), 'asistencia baja: invita a platicar, con respeto');
  ok(!/reprob|mal alumno|flojo/i.test(msg), 'sin palabras ofensivas');
  // Observación con frase y texto propio
  await p.locator('[data-frase="4"]').tap(); await espera();
  await p.locator('#observacion').fill('Le recomiendo repasar en casa lo visto en clase. Gracias por su apoyo.'); await p.waitForTimeout(600);
  ok((await p.textContent('#estado-observacion')).includes('Guardada'), 'observación guardada sola');
  msg = await p.inputValue('#mensaje');
  ok(msg.includes('*Observación:* Le recomiendo repasar en casa lo visto en clase. Gracias por su apoyo.'), 'observación en el mensaje');
  ok(decodeURIComponent((await p.getAttribute('#abrir-whatsapp', 'href')).split('text=')[1]) === msg, 'enlace de WhatsApp con el mismo mensaje');
  await p.locator('#copiar-mensaje').tap(); await espera();
  ok((await p.evaluate(() => navigator.clipboard.readText())) === msg, 'Copiar mensaje copia el texto exacto');
  await p.screenshot({ path: D + '/reporte-2-alumno.png', fullPage: true });
  // PDF de un alumno
  const [d1] = await Promise.all([p.waitForEvent('download'), p.locator('#pdf-alumno').tap()]);
  ok(d1.suggestedFilename() === 'reporte-2-b-beltran-ruiz-luis.pdf', 'PDF: ' + d1.suggestedFilename());
  const pdf1 = path.join(D, 'reporte-luis.pdf'); await d1.saveAs(pdf1);
  const t1 = textoPDF(pdf1);
  if (t1 !== null) {
    ok(t1.includes('Reporte para la familia') && t1.includes('Beltrán Ruiz Luis') && t1.includes('33 %') && t1.includes('Le recomiendo repasar'), 'PDF con nombre (con acento), 33 % y observación');
    ok(t1.includes('Profr. Juan Ejemplo') && t1.includes('Madre, padre o tutor') && !t1.includes('DEMOSTRACIÓN'), 'PDF con firmas y sin marca de demostración');
    ok(paginasPDF(pdf1) === 1, 'PDF de un alumno: 1 hoja');
  }
  // La observación se conserva al recargar y aparece en la lista
  await p.reload(); await espera();
  ok((await p.inputValue('#observacion')).startsWith('Le recomiendo'), 'observación se conserva al recargar');
  await p.locator('a[aria-label="Alumno siguiente"]').tap(); await espera();
  ok((await p.textContent('.nombre-historial')).includes('Castro Díaz Eva') && (await p.inputValue('#observacion')) === '', 'Siguiente: Eva sin observación');
  ok((await p.inputValue('#mensaje')).includes('Si tiene alguna duda, con gusto le atiendo.'), 'asistencia buena: cierre normal');
  await p.goto(B + 'mi-reportes/' + ids.g); await espera();
  ok(await p.locator('.marca-verde').count() === 1, 'la lista marca "Con observación"');
  // PDF del grupo
  const [d2] = await Promise.all([p.waitForEvent('download'), p.locator('#pdf-grupo').tap()]);
  const pdf2 = path.join(D, 'reportes-grupo.pdf'); await d2.saveAs(pdf2);
  ok(/^reportes-2-b-\d{4}-\d{2}-\d{2}\.pdf$/.test(d2.suggestedFilename()), 'PDF del grupo: ' + d2.suggestedFilename());
  if (textoPDF(pdf2) !== null) ok(paginasPDF(pdf2) === 3, 'PDF del grupo: 3 hojas (una por alumno)');
  // Sin internet (jsPDF no disponible)
  cdn = false;
  await p.evaluate(() => { delete window.jspdf; });
  await p.goto(B + 'hoy'); await p.reload(); await p.goto(B + 'mi-reporte/' + ids.g + '/' + ids.a); await espera();
  await p.locator('#pdf-alumno').tap(); await p.waitForTimeout(800);
  ok((await p.textContent('#aviso-flotante')).includes('se necesita internet') && !(await p.locator('#pdf-alumno').isDisabled()), 'PDF sin internet: aviso amable y botón activo');
  ok((await p.inputValue('#mensaje')).includes('*Asistencia:* 100 % (0 faltas y 0 retardos y 1 falta justificada en 3 clases).') === false, 'texto de asistencia bien redactado');
  ok((await p.inputValue('#mensaje')).includes('*Asistencia:* 100 % (0 faltas, 0 retardos y 1 falta justificada en 3 clases).'), 'Ana: 100 % con la justificada');
  cdn = true;
  // Dar de baja borra la observación
  await p.evaluate(id => Almacen.borrarAlumno(id), ids.l);
  ok(!(await p.evaluate(() => JSON.stringify(JSON.parse(localStorage.getItem('cuaderno.mis-datos.v1')).observaciones))).includes('repasar'), 'dar de baja borra su observación');
  // Accesos
  await p.goto(B + 'mi-historial-alumno/' + ids.g + '/' + ids.a); await espera();
  ok(await p.locator('a[href="#/mi-reporte/' + ids.g + '/' + ids.a + '"]').count() === 1, 'el historial del alumno enlaza a su reporte');

  // ---------- Demostración ----------
  await p.goto(B + 'evaluar'); await espera();
  ok(await p.locator('a.opcion-menu[href="#/reportes"]').count() === 1 && await p.locator('a.opcion-menu[href="#/reportes"] .insignia').count() === 0, 'Evaluar tiene "Reportes para papás"');
  await p.locator('a.opcion-menu[href="#/reportes"]').tap(); await espera();
  ok(await titulo() === 'Reportes para papás' && (await p.textContent('#etiqueta-modo')).trim() === 'Demo', 'reportes de la demostración (etiqueta Demo)');
  ok(await p.locator('.selector-grupo').count() === 3 && await p.locator('.fila-mi-alumno').count() === 28, 'selector de 3 grupos y 28 alumnos de 1° A');
  await p.locator('.selector-grupo', { hasText: '2° B' }).tap(); await espera();
  ok(await titulo() === 'Reportes 2° B', 'cambia a 2° B');
  // Un alumno que debe trabajos
  const conDeuda = await p.evaluate(() => {
    const g = '2B';
    const al = Datos.alumnosDe(g).map(a => ({ a, f: CuadernoReporte.fichaDemo(Datos.grupo(g), { id: a.id, numero: a.numero, nombre: Datos.nombreLista(a) }) }));
    const x = al.find(y => y.f.sinEntregar.length >= 2 && y.f.calificacion);
    const r = Calculos.alumno(x.a.id);
    return { id: x.a.id, nombres: x.a.nombres, n: x.f.sinEntregar.length, prom: r.promedio, ne: r.noEntregadas };
  });
  ok(conDeuda.n === conDeuda.ne, 'trabajos sin entregar coinciden con el cálculo del trimestre (' + conDeuda.n + ')');
  await p.goto(B + 'reporte/2B/' + conDeuda.id); await espera();
  msg = await p.inputValue('#mensaje');
  ok(msg.includes('docente de Tecnología de ' + conDeuda.nombres + ' (grupo 2° B, Secundaria Técnica Ejemplo)'), 'demostración: usa el nombre de pila');
  ok(msg.includes('*Calificación parcial:* ' + conDeuda.prom.toFixed(1) + '.'), 'calificación parcial ' + conDeuda.prom.toFixed(1) + ' (igual que el trimestre)');
  ok(new RegExp('\\*Trabajos sin entregar:\\* ' + conDeuda.n + ' \\(').test(msg), 'trabajos sin entregar en el mensaje');
  ok(msg.includes('(Segundo trimestre)') || msg.includes('trimestre'), 'menciona el periodo');
  ok((await p.textContent('.aviso-demo')).includes('Demostración'), 'aviso de demostración');
  await p.screenshot({ path: D + '/reporte-3-demo.png', fullPage: true });
  const [d3] = await Promise.all([p.waitForEvent('download'), p.locator('#pdf-alumno').tap()]);
  const pdf3 = path.join(D, 'reporte-demo.pdf'); await d3.saveAs(pdf3);
  const t3 = textoPDF(pdf3);
  if (t3 !== null) ok(t3.includes('DEMOSTRACIÓN') && t3.includes('Calificación parcial') && t3.includes('Trabajos sin entregar (' + conDeuda.n + ')'), 'PDF de demostración con marca, calificación y trabajos');
  // Demo grupo → botón
  await p.goto(B + 'grupo/3A'); await espera();
  ok(await p.locator('a[href="#/reportes/3A"]').count() === 1, 'detalle del grupo de demostración enlaza a sus reportes');
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'sin desbordamiento a 390 px');

  await b.close();
  if (errores.length) { console.log('\nERRORES:\n' + errores.join('\n')); process.exit(1); }
  console.log('\nTodo bien.');
})().catch(e => { console.error(e); process.exit(1); });
