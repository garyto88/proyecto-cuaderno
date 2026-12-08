/*
 * Prueba de "Calificación del trimestre" (P8): cálculo, orden, avisos y descarga del Excel.
 * Para que la prueba no dependa de internet, SheetJS se sirve desde una copia local
 * (el service worker se bloquea en la prueba para que no pase por encima de esa copia):
 *   npm pack xlsx@0.18.5 && tar xzf xlsx-0.18.5.tgz   (queda en package/dist/xlsx.full.min.js)
 * Uso: python3 -m http.server 8123 &  y luego
 *   NODE_PATH=$(npm root -g) SHEETJS=ruta/xlsx.full.min.js node herramientas/probar-trimestre.js [carpeta-salida]
 */
const { chromium } = require('playwright');
const fs = require('fs');
const D = process.argv[2] || 'capturas';
fs.mkdirSync(D, { recursive: true });
(async () => {
  const b = await chromium.launch();
  const c = await b.newContext({ viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, acceptDownloads: true, serviceWorkers: 'block' });
  const p = await c.newPage();
  const errores = [];
  p.on('pageerror', e => errores.push(e.message));
  p.on('console', m => { if (m.type() === 'error') errores.push(m.text()); });
  const ok = (cond, msg) => { console.log((cond ? 'OK   ' : 'FALLA') + ' ' + msg); if (!cond) errores.push(msg); };
  let cdnDisponible = true;
  await p.route('https://cdn.jsdelivr.net/npm/xlsx@0.18.5/**', ruta => cdnDisponible
    ? ruta.fulfill({ path: process.env.SHEETJS, contentType: 'application/javascript' })
    : ruta.abort());
  const B = (process.env.BASE || 'http://localhost:8123/') + 'index.html#/';

  await p.goto(B + 'trimestre'); await p.waitForTimeout(200);
  ok((await p.textContent('#titulo-pantalla')) === 'Trimestre 1° A', 'sin grupo abre 1° A');

  // Cálculo independiente de un alumno (sin usar Calculos) para comparar.
  const comp = await p.evaluate(() => {
    const malos = [];
    Datos.alumnos.forEach(a => {
      let suma = 0, pesos = 0;
      Datos.criterios.forEach(cr => {
        const acts = Datos.actividades.filter(x => x.grupoId === a.grupoId && x.criterioId === cr.id && x.calificada);
        const vals = acts.map(x => { const v = Datos.calificaciones[x.id][a.id]; return v === null ? 5 : Datos.valorNumerico(x, v); });
        if (vals.length) { suma += cr.porcentaje * vals.reduce((s, v) => s + v, 0) / vals.length; pesos += cr.porcentaje; }
      });
      const esperado = Math.round(10 * suma / pesos) / 10;
      const r = Calculos.alumno(a.id);
      const bol = esperado < 6 ? 5 : Math.round(esperado);
      if (Math.abs(r.promedio - esperado) > 1e-9 || r.boleta !== bol || r.boleta < 5 || r.boleta > 10) malos.push(a.id);
    });
    return malos;
  });
  ok(comp.length === 0, 'cálculo coincide con el cálculo independiente en los 81 alumnos ' + comp.join(','));

  // Orden de menor a mayor.
  await p.locator('[data-orden="menor"]').tap(); await p.waitForTimeout(200);
  const finales = await p.$$eval('.solo-celular .trimestre-final small', xs => xs.map(x => parseFloat(x.textContent)));
  ok(finales.every((v, i) => i === 0 || finales[i - 1] <= v), 'orden de menor a mayor');
  await p.locator('[data-orden="lista"]').tap(); await p.waitForTimeout(200);
  // Desglose
  await p.locator('.lista-trimestre summary').first().tap(); await p.waitForTimeout(150);
  ok(await p.locator('.lista-trimestre details[open] .desglose li').count() === 4, 'desglose con 4 criterios');
  await p.screenshot({ path: D + '/t1-desglose.png' });

  // Sin internet (la librería todavía no se ha cargado): aviso amable y el botón se puede volver a usar.
  cdnDisponible = false;
  await p.locator('#descargar-excel').tap(); await p.waitForTimeout(800);
  ok((await p.textContent('#aviso-flotante')).includes('No se pudo preparar el Excel'), 'aviso sin internet');
  ok(!(await p.locator('#descargar-excel').isDisabled()), 'botón activo tras el error');
  errores.splice(0, errores.length, ...errores.filter(e => !/ERR_FAILED|net::/.test(e)));
  cdnDisponible = true;

  // Excel
  const [descarga] = await Promise.all([p.waitForEvent('download'), p.locator('#descargar-excel').tap()]);
  ok(descarga.suggestedFilename() === 'calificaciones-trimestre-2-ejemplo.xlsx', 'nombre del archivo: ' + descarga.suggestedFilename());
  await descarga.saveAs(D + '/trimestre.xlsx');
  await p.waitForTimeout(300);
  ok(!(await p.locator('#descargar-excel').isDisabled()), 'botón vuelve a quedar activo');
  const promedios = await p.evaluate(() => Datos.grupos.map(g => [g.nombre, Calculos.grupo(g.id).alumnos.map(r => [r.alumno.numero, r.promedio, r.boleta])]));
  fs.writeFileSync(D + '/esperado.json', JSON.stringify(promedios));


  // Criterios: quitar Cuaderno y agregar Examen sin actividades.
  await p.evaluate(() => { Datos.criterios = [
    { id: 'practicas', nombre: 'Prácticas', porcentaje: 40 }, { id: 'proyecto', nombre: 'Proyecto', porcentaje: 30 },
    { id: 'participacion', nombre: 'Participación', porcentaje: 15 }, { id: 'examen', nombre: 'Examen', porcentaje: 15 }]; });
  await p.goto(B + 'trimestre/3A'); await p.waitForTimeout(200);
  const t = await p.textContent('.notas-trimestre');
  ok(t.includes('Examen (15 %) todavía no tiene') && t.includes('criterio que quitaste'), 'avisos de criterio sin actividades y quitado');
  const sinBajar = await p.evaluate(() => { const r = Calculos.alumno('3A-02'); return r.promedio >= 5 && r.promedio <= 10; });
  ok(sinBajar, 'promedio sigue en 5 a 10 con un criterio vacío');
  await p.screenshot({ path: D + '/t2-avisos.png' });
  console.log(errores.length ? 'ERRORES: ' + errores.join(' | ') : 'SIN ERRORES');
  await b.close();
})();
