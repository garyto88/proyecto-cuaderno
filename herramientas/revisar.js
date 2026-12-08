/*
 * Revisión automática de la maqueta (para las sesiones de trabajo).
 *
 * Uso (desde la carpeta del proyecto):
 *   python3 -m http.server 8123 &           # servidor local
 *   NODE_PATH=$(npm root -g) node herramientas/revisar.js [carpeta-capturas] [ruta1 ruta2 ...]
 *
 * Abre cada pantalla a 390 px (celular) y 1280 px (escritorio), junta errores de
 * consola y de red, revisa que no haya desbordamiento horizontal y guarda capturas.
 * Termina con código 1 si encontró problemas.
 */
const { chromium, devices } = require('playwright');
const fs = require('fs');
const path = require('path');

const BASE = process.env.BASE || 'http://localhost:8123/';
const salida = process.argv[2] || 'capturas';
let rutas = process.argv.slice(3);
if (!rutas.length) rutas = ['entrada', 'hoy', 'grupos', 'grupo/2B', 'importar', 'mis-grupos', 'mi-grupo-nuevo', 'mi-grupo/g-no-existe', 'mi-importar', 'mi-lista/g-x', 'mi-historial/g-x', 'mi-respaldo', 'mi-reportes/g-x', 'mi-diario', 'mi-nota/g-x', 'calendario', 'calendario-evento/nuevo', 'calendario-evento/ej-1', 'reportes', 'reportes/3A', 'reporte/2B/2B-01', 'lista/2B', 'lista/2B/resumen', 'evaluar', 'criterios', 'captura', 'captura/1A', 'captura/1A/nueva', 'captura/2B/2B-act8', 'captura/2B/2B-act4', 'captura/3A/3A-act1/resumen', 'trimestre', 'trimestre/2B', 'apoyo', 'apoyo/3A', 'planeacion', 'planeacion/vista', 'planeacion/vista/niveles/apoyo', 'examenes', 'examenes/vista', 'planear', 'mas', 'precios', 'instalar', 'acerca', 'no-existe'];

const tamanos = [
  { nombre: 'cel', ancho: 390, alto: 844, movil: true },
  { nombre: 'pc', ancho: 1280, alto: 800, movil: false }
];

(async () => {
  fs.mkdirSync(salida, { recursive: true });
  const navegador = await chromium.launch();
  const problemas = [];

  for (const t of tamanos) {
    const contexto = await navegador.newContext({
      viewport: { width: t.ancho, height: t.alto },
      isMobile: t.movil, hasTouch: t.movil, locale: 'es-MX'
    });
    const pagina = await contexto.newPage();
    pagina.on('console', m => { if (m.type() === 'error' || m.type() === 'warning') problemas.push(`[${t.nombre}] consola ${m.type()}: ${m.text()}`); });
    pagina.on('pageerror', e => problemas.push(`[${t.nombre}] error JS: ${e.message}`));
    pagina.on('response', r => { if (r.status() >= 400) problemas.push(`[${t.nombre}] HTTP ${r.status()}: ${r.url()}`); });

    for (const ruta of rutas) {
      await pagina.goto(BASE + 'index.html#/' + ruta, { waitUntil: 'networkidle' });
      await pagina.waitForTimeout(250);
      const ancho = await pagina.evaluate(() => document.documentElement.scrollWidth);
      if (ancho > t.ancho) problemas.push(`[${t.nombre}] ${ruta}: desborda a lo ancho (${ancho}px)`);
      const pequenos = await pagina.evaluate(() => Array.from(document.querySelectorAll('a.boton, button, .opcion-menu, .navegacion a'))
        .filter(e => e.offsetParent !== null)
        .filter(e => { const r = e.getBoundingClientRect(); return r.height < 44 || r.width < 44; })
        .map(e => (e.textContent || e.getAttribute('aria-label') || e.tagName).trim().slice(0, 30)));
      if (pequenos.length) problemas.push(`[${t.nombre}] ${ruta}: botones de menos de 44px: ${pequenos.join(' | ')}`);
      await pagina.screenshot({ path: path.join(salida, `${t.nombre}-${ruta.replace(/\//g, '_')}.png`), fullPage: true });
    }
    await contexto.close();
  }

  await navegador.close();
  if (problemas.length) {
    console.log('PROBLEMAS:\n' + problemas.join('\n'));
    process.exit(1);
  }
  console.log(`Sin problemas en ${rutas.length} pantallas × ${tamanos.length} tamaños. Capturas en ${salida}/`);
})();
