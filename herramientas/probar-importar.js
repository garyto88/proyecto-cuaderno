/*
 * Prueba de "Importar lista" (P17b) con archivos inventados de distintos formatos.
 * Antes: python3 herramientas/generar-listas-prueba.py
 * SheetJS se sirve desde una copia local (igual que en probar-trimestre.js):
 *   npm pack xlsx@0.18.5 && tar xzf xlsx-0.18.5.tgz
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) SHEETJS=ruta/xlsx.full.min.js node herramientas/probar-importar.js [carpeta-capturas]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const path = require('path');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
const L = f => path.join(__dirname, 'listas-prueba', f);
const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html#/';
if (!process.env.SHEETJS) { console.log('Falta SHEETJS=ruta/xlsx.full.min.js'); process.exit(2); }

(async () => {
  const b = await chromium.launch();
  const errores = [];
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  let cdn = true;
  const nuevo = async (opc) => {
    const c = await b.newContext(Object.assign({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, locale: 'es-MX', serviceWorkers: 'block', acceptDownloads: true }, opc || {}));
    const p = await c.newPage();
    p.on('pageerror', e => errores.push('JS: ' + e.message));
    p.on('console', m => { if (m.type() === 'error' && !/ERR_FAILED|net::/.test(m.text())) errores.push('consola: ' + m.text()); });
    await p.route('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/**', r => cdn ? r.fulfill({ path: process.env.SHEETJS, contentType: 'application/javascript' }) : r.abort());
    return { c, p };
  };
  const espera = p => p.waitForTimeout(250);
  const subir = async (p, archivo) => {
    await p.setInputFiles('#archivo-lista', L(archivo));
    await p.waitForFunction(() => document.querySelector('#imp-guardar') || (document.querySelector('#error-archivo') && document.querySelector('#error-archivo').textContent), null, { timeout: 15000 });
    await espera(p);
  };
  const previa = async p => (await p.locator('.tabla-previa tbody tr:not(.fila-mas)').allTextContents()).map(t => t.trim());

  let { c, p } = await nuevo();
  await p.goto(B + 'mis-grupos'); await espera(p);
  await p.evaluate(() => { localStorage.clear(); Almacen._reiniciarMemoria(); });
  await p.reload(); await espera(p);

  // Entrada a la importación desde la lista vacía
  await p.locator('.tarjeta-vacia a[href="#/mi-importar"]').tap(); await espera(p);
  ok((await p.textContent('#titulo-pantalla')).trim() === 'Importar lista', 'pantalla Importar lista');
  ok((await p.textContent('.nota-candado')).includes('No se sube a internet'), 'aviso: el archivo no se sube');
  // Plantilla
  const [desc] = await Promise.all([p.waitForEvent('download'), p.locator('a[href$="plantilla-lista-alumnos.xlsx"]').click()]);
  ok(desc.suggestedFilename() === 'plantilla-lista-alumnos.xlsx', 'descarga la plantilla de Excel');
  await p.screenshot({ path: D + '/importar-1-elegir.png', fullPage: true });

  // 1. Formato de control escolar (.xlsx con portada, títulos, CURP y pie)
  await subir(p, 'control-escolar-2B.xlsx');
  ok((await p.textContent('.resultado-ok')).includes('30 alumnos') && (await p.textContent('.resultado-ok')).includes('Lista 2B'), 'xlsx: 30 alumnos en la hoja «Lista 2B» (salta la portada)');
  const filas1 = await previa(p);
  ok(/^1\S/.test(filas1[0]) && !/[A-Z]{4}\d{6}/.test(filas1.join(' ')), 'xlsx: número 1 primero y sin CURP: ' + filas1[0]);
  ok(await p.isChecked('#imp-mayusculas') && /^1[A-ZÁÉÍÓÚÑ][a-záéíóúñ]/.test(filas1[0]), 'xlsx: MAYÚSCULAS → nombre propio');
  ok((await p.textContent('.ignorados summary')).includes('2 renglones'), 'xlsx: se saltan el total y la firma');
  ok(await p.inputValue('#imp-destino') === 'nuevo' && await p.inputValue('#imp-nombre-grupo') === '2° B', 'propone grupo nuevo "2° B" (lo leyó del archivo)');
  ok((await p.textContent('#imp-guardar')).trim() === 'Importar 30 alumnos', 'botón Importar 30 alumnos');
  await p.screenshot({ path: D + '/importar-2-revisar.png', fullPage: true });
  // Ajustar columnas: quitar el materno cambia los nombres
  await p.locator('.ajustar-columnas summary').tap();
  const antes = (await previa(p))[0];
  await p.selectOption('select[data-columna="materno"]', '-1'); await espera(p);
  const despues = (await previa(p))[0];
  ok(despues.split(' ').length === antes.split(' ').length - 1, 'ajustar columnas: sin materno el nombre tiene una palabra menos');
  ok(await p.locator('.ajustar-columnas').evaluate(e => e.open), 'el panel de columnas sigue abierto al redibujar');
  await p.selectOption('select[data-columna="materno"]', '3'); await espera(p);
  ok((await previa(p))[0] === antes, 'regresar la columna deja el nombre como estaba');
  await p.uncheck('#imp-mayusculas'); await espera(p);
  ok(/^1[A-ZÁÉÍÓÚÑ ]+$/.test((await previa(p))[0]), 'desmarcar MAYÚSCULAS deja el texto original');
  await p.check('#imp-mayusculas'); await espera(p);
  await p.locator('#imp-guardar').tap(); await espera(p);
  ok(/#\/mi-grupo\/g-/.test(p.url()) && (await p.textContent('#titulo-pantalla')).trim() === '2° B', 'crea 2° B y abre el grupo');
  ok(await p.locator('.fila-mi-alumno').count() === 30, '30 alumnos guardados');
  const grupo2B = p.url().split('/').pop();

  // 2. Mismo archivo otra vez: propone el grupo existente; reemplazar
  await p.goto(B + 'mi-importar'); await espera(p);
  await subir(p, 'control-escolar-2B.xls');
  ok((await p.textContent('.resultado-ok')).includes('30 alumnos'), 'xls (Excel 97-2003): 30 alumnos');
  ok(await p.inputValue('#imp-destino') === grupo2B, 'si el grupo ya existe, lo propone');
  ok(await p.isChecked('input[name="imp-modo"][value="agregar"]'), 'por defecto agrega al final');
  ok((await p.textContent('#imp-guardar')).trim() === 'Importar 30 alumnos', 'agregar 30 a 30 se permite (60 de 80)');
  await p.check('input[name="imp-modo"][value="reemplazar"]'); await espera(p);
  ok(await p.isChecked('input[name="imp-modo"][value="reemplazar"]') && (await p.textContent('.opciones-reemplazo')).includes('se quitan los 30 alumnos actuales'), 'opción reemplazar avisa cuántos se quitan');
  await p.locator('#imp-guardar').tap(); await espera(p);
  ok(p.url().endsWith(grupo2B) && await p.locator('.fila-mi-alumno').count() === 30, 'reemplazar: siguen 30 (no 60)');
  ok((await p.textContent('#aviso-flotante')).includes('Lista reemplazada'), 'aviso de lista reemplazada');

  // 3. ODS al mismo grupo desde la pantalla del grupo (ruta con grupo fijo), agregando → 60
  await p.goto(B + 'mi-importar/' + grupo2B); await espera(p);
  await subir(p, 'control-escolar-2B.ods');
  ok((await p.textContent('.resultado-ok')).includes('30 alumnos'), 'ods (LibreOffice): 30 alumnos');
  ok(await p.locator('#imp-destino').count() === 0 && (await p.textContent('#paso-importar')).includes('Se agregarán a 2° B'), 'con grupo fijo no pregunta destino');
  await p.locator('#imp-guardar').tap(); await espera(p);
  const nums = await p.locator('.fila-mi-alumno .numero-lista').allTextContents();
  ok(nums.length === 60 && nums[59] === '60', 'agregar al final: 60 alumnos, números 31-60 para los nuevos');

  // 4. Límite: 100 alumnos
  await p.goto(B + 'mi-importar'); await espera(p);
  await subir(p, 'demasiados.xlsx');
  ok((await p.textContent('.resultado-ok')).includes('100 alumnos') && await p.locator('#imp-guardar').isDisabled(), '100 alumnos: no deja importar');
  ok((await p.textContent('#paso-importar')).includes('hasta 80 alumnos'), 'explica el límite de 80');

  // 5. CSV de Windows (ANSI, punto y coma, nombre completo, teléfono)
  await p.locator('#imp-otro').tap(); await espera(p);
  await subir(p, 'lista-3a-windows.csv');
  const f5 = await previa(p);
  ok((await p.textContent('.resultado-ok')).includes('12 alumnos'), 'csv Windows-1252 con ";": 12 alumnos');
  ok(/[áéíóúñÁÉÍÓÚÑ]/.test(f5.join(' ')) && !/�|Ã/.test(f5.join(' ')) && !/777/.test(f5.join(' ')), 'acentos bien leídos y sin teléfonos');
  ok(await p.inputValue('#imp-nombre-grupo') === '3° A', 'nombre de grupo leído del nombre del archivo: 3° A');
  ok(await p.locator('#imp-mayusculas').count() === 0, 'sin MAYÚSCULAS no ofrece convertir');
  // Nombre de grupo repetido
  await p.fill('#imp-nombre-grupo', '2° b');
  await p.locator('#imp-guardar').tap(); await espera(p);
  ok((await p.textContent('#error-importar')).includes('Ya tienes'), 'grupo nuevo con nombre repetido: error');
  await p.fill('#imp-nombre-grupo', '3° A');
  await p.locator('#imp-guardar').tap(); await espera(p);
  ok((await p.textContent('#titulo-pantalla')).trim() === '3° A' && await p.locator('.fila-mi-alumno').count() === 12, 'crea 3° A con 12 alumnos');

  // 6. CSV UTF-8 con BOM, comillas y comas
  await p.goto(B + 'mi-importar'); await espera(p);
  await subir(p, 'lista-utf8.csv');
  const f6 = await previa(p);
  ok(f6.length === 3 && f6[0].includes('Peña, de la Rosa Ñeli') && f6[1].includes('Ruiz "Toño" Antonio') && f6[2].includes('Ávila Bravo Úrsula'), 'csv UTF-8: comillas, coma dentro de comillas y acentos: ' + f6.join(' | '));
  ok(f6[0].startsWith('—'), 'sin columna de número: N.° vacío en la vista previa');
  await p.selectOption('#imp-destino', 'nuevo');
  await p.fill('#imp-nombre-grupo', '1° C');
  await p.locator('#imp-guardar').tap(); await espera(p);
  ok((await p.locator('.fila-mi-alumno .numero-lista').allTextContents()).join(',') === '1,2,3', 'sin números en el archivo: se numeran 1, 2, 3');

  // 7. Sin encabezados (tres columnas)
  await p.goto(B + 'mi-importar'); await espera(p);
  await subir(p, 'sin-encabezados.xlsx');
  const f7 = await previa(p);
  ok((await p.textContent('.resultado-ok')).includes('8 alumnos') && f7.every(t => t.replace(/^—/, '').trim().split(' ').length >= 3), 'sin encabezados: junta las 3 columnas (8 alumnos)');
  ok(await p.inputValue('#imp-nombre-grupo') === '', 'sin pista del grupo: nombre vacío');
  await p.locator('#imp-guardar').tap(); await espera(p);
  ok((await p.textContent('#error-importar')).includes('Escribe el nombre'), 'pide el nombre del grupo nuevo');

  // 7b. ".xls" que es HTML y la plantilla llena
  await p.goto(B + 'hoy'); await p.goto(B + 'mi-importar'); await espera(p);
  await subir(p, 'exportado-sistema.xls');
  ok((await p.textContent('.resultado-ok')).includes('6 alumnos') && (await previa(p))[0].startsWith('1') && await p.inputValue('#imp-nombre-grupo') === '1° A', '.xls que es HTML: 6 alumnos, con número y grupo 1° A');
  await p.goto(B + 'hoy'); await p.goto(B + 'mi-importar'); await espera(p);
  await subir(p, 'plantilla-llena.xlsx');
  ok((await p.textContent('.resultado-ok')).includes('5 alumnos') && (await p.textContent('.resultado-ok')).includes('«Lista»') && (await previa(p))[4].startsWith('5'), 'plantilla llena: 5 alumnos de la hoja «Lista»');
  await p.goto(B + 'hoy'); await p.goto(B + 'mi-importar'); await espera(p);
  await p.setInputFiles('#archivo-lista', path.join(__dirname, '..', 'ejemplos', 'plantilla-lista-alumnos.xlsx'));
  await p.waitForSelector('#imp-guardar, #error-archivo:not(:empty)'); await espera(p);
  ok(await p.locator('#imp-guardar').isDisabled() && (await p.textContent('#paso-importar')).includes('No encontramos nombres'), 'plantilla vacía: no inventa alumnos');

  // 8. Archivos que no sirven
  for (const [archivo, texto] of [['documento.pdf', 'no se puede leer'], ['vacio.csv', 'está vacío'], ['danado.xlsx', 'No pudimos leer']]) {
    await p.goto(B + 'hoy'); await p.goto(B + 'mi-importar'); await espera(p);
    await subir(p, archivo);
    ok((await p.textContent('#error-archivo')).includes(texto), archivo + ': ' + (await p.textContent('#error-archivo')).slice(0, 60));
  }
  await p.screenshot({ path: D + '/importar-3-error.png', fullPage: true });

  // 9. Sin internet: Excel avisa; CSV funciona
  cdn = false;
  const otra = await nuevo();
  await otra.p.goto(B + 'mi-importar'); await espera(otra.p);
  await subir(otra.p, 'control-escolar-2B.xlsx');
  ok((await otra.p.textContent('#error-archivo')).includes('se necesita internet'), 'sin internet: Excel explica que necesita internet la primera vez');
  ok(await otra.p.locator('#archivo-lista').isVisible() || await otra.p.locator('.boton-archivo').isVisible(), 'se puede elegir otro archivo');
  await subir(otra.p, 'lista-3a-windows.csv');
  ok((await otra.p.textContent('.resultado-ok')).includes('12 alumnos'), 'sin internet: el CSV sí se lee');
  await otra.c.close();
  cdn = true;

  // 10. Datos guardados al recargar + demostración intacta
  await p.goto(B + 'mis-grupos'); await p.reload(); await espera(p);
  const tarjetas = (await p.locator('.tarjeta-mi-grupo').allTextContents()).map(t => t.replace(/\s+/g, ' ').trim());
  ok(tarjetas.length === 3 && tarjetas.some(t => t.includes('2° B') && t.includes('60 alumnos')) && tarjetas.some(t => t.includes('3° A') && t.includes('12 alumnos')), 'al recargar: 1° C, 2° B (60) y 3° A (12)');
  await p.screenshot({ path: D + '/importar-4-grupos.png', fullPage: true });
  await p.goto(B + 'importar'); await espera(p);
  ok(await p.locator('button[data-paso="2"]').count() === 1, 'la importación simulada de la demostración sigue igual');

  // 11. Escritorio
  const pc = await nuevo({ viewport: { width: 1280, height: 800 }, isMobile: false, hasTouch: false });
  await pc.p.goto(B + 'mi-importar'); await espera(pc.p);
  await subir(pc.p, 'control-escolar-2B.xlsx');
  await pc.p.locator('.ajustar-columnas summary').click();
  await pc.p.screenshot({ path: D + '/importar-5-pc.png', fullPage: true });
  ok(await pc.p.evaluate(() => document.documentElement.scrollWidth) <= 1280, 'escritorio sin desbordamiento');
  await pc.c.close();
  ok(await p.evaluate(() => document.documentElement.scrollWidth) <= 390, 'celular sin desbordamiento');

  await b.close();
  if (errores.length) { console.log('\nERRORES:\n' + errores.join('\n')); process.exit(1); }
  console.log('\nTodo bien.');
})().catch(e => { console.error(e); process.exit(1); });
