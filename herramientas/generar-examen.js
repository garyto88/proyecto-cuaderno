/*
 * Genera ejemplos/examen-ejemplo.pdf a partir de js/examen-ejemplo.js.
 *
 * Uso (desde la carpeta del proyecto; necesita Playwright con Chromium):
 *   NODE_PATH=$(npm root -g) node herramientas/generar-examen.js [--html salida.html]
 *
 * El PDF (tamaño carta) tiene tres partes, cada una empieza en hoja nueva:
 *   1. El examen (secciones I, II y III).
 *   2. La hoja de respuestas del alumno (círculos para la sección I y casillas para la II).
 *   3. La clave de respuestas para el docente (respuestas, explicación, rúbrica y temas por reactivo).
 * Letra: Calibri (o Carlito, su equivalente libre). Azul institucional #1F4E79.
 */
const fs = require('fs');
const path = require('path');
const { chromium } = require('playwright');
const E = require('../js/examen-ejemplo.js');

const RAIZ = path.join(__dirname, '..');
const SALIDA = path.join(RAIZ, E.archivo);

const esc = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const seccion = id => E.secciones.find(s => s.id === id);
const I = seccion('opcion'), II = seccion('relacion'), III = seccion('problemas');

const CSS = `
@page { size: Letter; margin: 15mm 17mm 17mm 17mm; }
* { box-sizing: border-box; }
body { font-family: Carlito, Calibri, Arial, sans-serif; font-size: 11.5pt; color: #1B2430; margin: 0; line-height: 1.3; }
h1, h2, h3, p { margin: 0; }
.parte { break-before: page; }
.parte:first-child { break-before: auto; }
.encabezado { display: flex; justify-content: space-between; align-items: flex-end; border-bottom: 2.5pt solid #1F4E79; padding-bottom: 5pt; margin-bottom: 8pt; }
.encabezado .escuela { font-size: 10pt; color: #556070; letter-spacing: .3pt; text-transform: uppercase; }
.encabezado h1 { font-size: 19pt; color: #1F4E79; line-height: 1.1; }
.encabezado .materia { font-size: 11pt; color: #1B2430; }
.encabezado .etiqueta { background: #1F4E79; color: #fff; font-weight: bold; font-size: 10pt; padding: 3pt 8pt; border-radius: 3pt; white-space: nowrap; }
.encabezado .etiqueta.docente { background: #A35F00; }
.datos { display: grid; grid-template-columns: 1fr 1.5fr 0.8fr; gap: 0; border: 0.75pt solid #C9D9EA; margin-bottom: 7pt; font-size: 10pt; }
.datos div { padding: 3pt 6pt; border-right: 0.75pt solid #C9D9EA; border-bottom: 0.75pt solid #C9D9EA; }
.datos div:nth-child(3n) { border-right: 0; }
.datos div:nth-last-child(-n+3) { border-bottom: 0; }
/* La clave cabe en una hoja */
.clave .titulo-seccion { margin-top: 6pt; font-size: 11.5pt; padding: 2pt 8pt; }
.clave table, .clave .solucion { font-size: 9.8pt; line-height: 1.22; }
.clave td, .clave th { padding: 1.6pt 5pt; }
.clave td.letra { font-size: 11pt; }
.clave .solucion { padding: 3pt 7pt; margin-bottom: 4pt; }
.clave .aviso-docente { font-size: 10pt; padding: 4pt 8pt; margin-bottom: 4pt; }
.datos b { color: #1F4E79; }
.alumno { display: grid; grid-template-columns: 1fr 64pt 64pt 120pt; gap: 8pt; align-items: end; margin-bottom: 8pt; }
.linea { border-bottom: 0.9pt solid #1B2430; height: 20pt; font-size: 9pt; color: #556070; padding-top: 0; }
.cajas-puntos { display: grid; grid-template-columns: repeat(5, 1fr); border: 1pt solid #1F4E79; margin-bottom: 8pt; text-align: center; font-size: 9.5pt; }
.cajas-puntos div { border-right: 1pt solid #1F4E79; padding: 2pt 4pt 15pt; }
.cajas-puntos div:last-child { border-right: 0; background: #E8EFF6; font-weight: bold; }
.instrucciones { background: #E8EFF6; border-left: 3pt solid #1F4E79; padding: 5pt 8pt; margin-bottom: 9pt; font-size: 10.5pt; }
.instrucciones ol { margin: 2pt 0 0 14pt; padding: 0; }
.titulo-seccion { display: flex; justify-content: space-between; align-items: baseline; background: #1F4E79; color: #fff; padding: 3pt 8pt; margin: 8pt 0 3pt; font-size: 12.5pt; font-weight: bold; break-after: avoid; }
.titulo-seccion span { font-size: 10pt; font-weight: normal; }
.indicacion { font-size: 10.5pt; color: #3A4554; margin-bottom: 5pt; font-style: italic; break-after: avoid; }
.pregunta { break-inside: avoid; margin-bottom: 6pt; }
.pregunta .texto { font-weight: bold; }
.pregunta .num { display: inline-block; min-width: 18pt; color: #1F4E79; }
.opciones { display: grid; grid-template-columns: 1fr 1fr; column-gap: 14pt; row-gap: 1pt; margin: 2pt 0 0 18pt; }
.opciones.una-col { grid-template-columns: 1fr; }
.figura { text-align: center; margin: 3pt 0; }
.relacion { display: grid; grid-template-columns: 34% 66%; border: 0.75pt solid #C9D9EA; break-inside: avoid; font-size: 11pt; }
.relacion > div { padding: 5pt 8pt; }
.relacion > div:first-child { border-right: 0.75pt solid #C9D9EA; background: #F6F9FC; }
.relacion p { margin-bottom: 4pt; }
.problema { break-inside: avoid; margin-bottom: 8pt; }
.problema ol { list-style: none; margin: 3pt 0 0 18pt; padding: 0; }
.problema li { margin-bottom: 2pt; }
.renglones { margin: 4pt 0 0 18pt; }
.renglones div { border-bottom: 0.6pt solid #AEB8C4; height: 19pt; }
.pts { color: #556070; font-weight: normal; font-size: 9.5pt; white-space: nowrap; }
.fila-problema { display: grid; grid-template-columns: 1fr 245pt; gap: 10pt; align-items: start; }
/* Hoja de respuestas */
.como { display: flex; gap: 16pt; align-items: center; font-size: 10.5pt; margin-bottom: 8pt; }
.como span { display: inline-flex; align-items: center; gap: 5pt; }
.burbuja { display: inline-flex; width: 17pt; height: 17pt; border: 1.1pt solid #1B2430; border-radius: 50%; align-items: center; justify-content: center; font-size: 9pt; color: #556070; }
.burbuja.llena { background: #1B2430; }
.burbuja.mal { position: relative; }
.burbujas { display: grid; grid-template-columns: 1fr 1fr; column-gap: 30pt; margin-bottom: 10pt; }
.fila-burbujas { display: flex; align-items: center; gap: 9pt; padding: 4pt 0; border-bottom: 0.6pt dotted #C9D9EA; }
.fila-burbujas b { width: 22pt; text-align: right; color: #1F4E79; font-size: 12pt; }
.casillas { display: grid; grid-template-columns: repeat(5, 1fr); gap: 8pt; margin: 4pt 0 12pt; }
.casilla { display: flex; flex-direction: column; align-items: center; gap: 4pt; text-align: center; }
.casilla b { color: #1F4E79; font-size: 12pt; }
.casilla i { display: block; width: 40pt; height: 32pt; border: 1.1pt solid #1B2430; border-radius: 3pt; }
.para-docente { border: 1pt dashed #556070; padding: 6pt 8pt; margin-top: 8pt; }
.para-docente h3 { font-size: 10.5pt; color: #556070; margin-bottom: 4pt; }
.para-docente .cajas-puntos { margin-bottom: 0; }
.recorte { margin-top: 10pt; font-size: 9.5pt; color: #556070; text-align: center; }
/* Clave */
.aviso-docente { border: 1.2pt solid #A35F00; background: #FFF6E5; padding: 5pt 8pt; margin-bottom: 8pt; font-size: 10.5pt; }
table { width: 100%; border-collapse: collapse; font-size: 10.5pt; margin-bottom: 6pt; }
th { background: #1F4E79; color: #fff; text-align: left; padding: 3pt 6pt; font-weight: bold; }
td { border-bottom: 0.6pt solid #C9D9EA; padding: 3pt 6pt; vertical-align: top; }
tr { break-inside: avoid; }
td.letra { font-weight: bold; color: #1F4E79; font-size: 12pt; text-align: center; width: 34pt; }
td.num { font-weight: bold; width: 26pt; }
.solucion { break-inside: avoid; border-left: 3pt solid #2E7D32; background: #EEF6EE; padding: 4pt 8pt; margin-bottom: 6pt; font-size: 10.5pt; }
.solucion p { margin-bottom: 2pt; }
.solucion .rubrica { color: #3A4554; font-style: italic; }
.dos-col { display: grid; grid-template-columns: 1fr 1fr; gap: 12pt; }
`;

function cabecera(titulo, etiqueta, claseEtiqueta) {
  return `<div class="encabezado"><div><p class="escuela">${esc(E.escuela)} · Datos ficticios</p><h1>${esc(titulo)}</h1>` +
    `<p class="materia">${esc(E.asignatura)} · 2° B</p></div><span class="etiqueta ${claseEtiqueta || ''}">${esc(etiqueta)}</span></div>`;
}

function datosAlumno() {
  return `<div class="alumno"><div class="linea">Nombre completo:</div><div class="linea">No. lista:</div><div class="linea">Grupo: 2° B</div><div class="linea">Fecha:</div></div>`;
}

function cajasPuntos() {
  return `<div class="cajas-puntos"><div>I. Opción múltiple<br>___ / ${I.puntos}</div><div>II. Relaciona<br>___ / ${II.puntos}</div>` +
    `<div>III. Resuelve<br>___ / ${III.puntos}</div><div>Total<br>___ / ${E.puntosTotales}</div><div>Calificación</div></div>`;
}

function tituloSeccion(s) {
  return `<div class="titulo-seccion">${esc(s.titulo)}<span>${s.puntos} puntos</span></div><p class="indicacion">${esc(s.instrucciones)}</p>`;
}

function htmlExamen() {
  const largas = p => p.opciones.some(o => o.length > 34);
  let h = `<section class="parte">` + cabecera(E.titulo, 'Examen') +
    `<div class="datos">${E.datos.map(d => `<div><b>${esc(d[0])}:</b> ${esc(d[1])}</div>`).join('')}</div>` +
    datosAlumno() + cajasPuntos() +
    `<div class="instrucciones"><b>Instrucciones</b><ol>${E.instrucciones.map(t => `<li>${esc(t)}</li>`).join('')}</ol></div>`;

  h += tituloSeccion(I);
  I.preguntas.forEach(p => {
    h += `<div class="pregunta"><p class="texto"><span class="num">${p.n}.</span>${esc(p.texto)}</p>` +
      (p.figura ? `<div class="figura">${E.figuras[p.figura]}</div>` : '') +
      `<div class="opciones${largas(p) ? ' una-col' : ''}">${p.opciones.map((o, i) => `<span>${E.letra(i)}) ${esc(o)}</span>`).join('')}</div></div>`;
  });

  h += tituloSeccion(II) +
    `<div class="relacion"><div>${II.conceptos.map(c => `<p><b class="num">${c.n}.</b> ${esc(c.texto)}</p>`).join('')}</div>` +
    `<div>${II.descripciones.map(d => `<p><b>${d.letra})</b> ${esc(d.texto)}</p>`).join('')}</div></div>`;

  h += tituloSeccion(III);
  III.problemas.forEach(p => {
    const incisos = `<ol>${p.incisos.map(x => `<li><b>${x.letra})</b> ${esc(x.texto)} <span class="pts">(${x.puntos} pt)</span></li>`).join('')}</ol>`;
    const renglones = `<div class="renglones">${'<div></div>'.repeat(p.renglones)}</div>`;
    const enunciado = `<p class="texto"><b class="num">${p.n}.</b> ${esc(p.texto)} <span class="pts">(${p.puntos} puntos)</span></p>`;
    if (p.figura) {
      h += `<div class="problema">${enunciado}<div class="fila-problema"><div>${incisos}${renglones}</div><div class="figura">${E.figuras[p.figura]}</div></div></div>`;
    } else {
      h += `<div class="problema">${enunciado}${incisos}${renglones}</div>`;
    }
  });
  return h + `</section>`;
}

function htmlHojaRespuestas() {
  const filas = I.preguntas.map(p =>
    `<div class="fila-burbujas"><b>${p.n}</b>${p.opciones.map((o, i) => `<span class="burbuja">${E.letra(i)}</span>`).join('')}</div>`);
  // Dos columnas: 1–5 y 6–10, en orden vertical.
  const mitad = Math.ceil(filas.length / 2);
  return `<section class="parte">` + cabecera('Hoja de respuestas', 'Alumno') + datosAlumno() +
    `<div class="como"><b>Así se marca:</b><span>Bien <span class="burbuja llena"></span></span>` +
    `<span>Mal <span class="burbuja">✓</span> <span class="burbuja">✗</span></span><span>Rellena todo el círculo con lápiz.</span></div>` +
    `<div class="titulo-seccion">${esc(I.titulo)}<span>Rellena un círculo por pregunta</span></div>` +
    `<div class="burbujas"><div>${filas.slice(0, mitad).join('')}</div><div>${filas.slice(mitad).join('')}</div></div>` +
    `<div class="titulo-seccion">${esc(II.titulo)}<span>Escribe una letra (A a F) en cada casilla</span></div>` +
    `<div class="casillas">${II.conceptos.map(c => `<div class="casilla"><span><b>${c.n}.</b> ${esc(c.texto)}</span><i></i></div>`).join('')}</div>` +
    `<div class="para-docente"><h3>Para uso del docente</h3>${cajasPuntos()}</div>` +
    `<p class="recorte">La sección III se califica en el examen. Entrega esta hoja junto con tu examen.</p></section>`;
}

function htmlClave() {
  const porTema = E.reactivosPorTema();
  let h = `<section class="parte clave">` + cabecera('Clave de respuestas', 'Solo para el docente', 'docente') +
    `<div class="aviso-docente"><b>No se entrega a los alumnos.</b> ${esc(E.reglaCalificacion)} ` +
    `Total: ${E.puntosTotales} puntos (I = ${I.puntos}, II = ${II.puntos}, III = ${III.puntos}).</div>`;

  h += `<div class="titulo-seccion">${esc(I.titulo)}<span>1 punto cada una</span></div>` +
    `<table><tr><th>No.</th><th>Resp.</th><th>Por qué</th></tr>` +
    I.preguntas.map(p => `<tr><td class="num">${p.n}</td><td class="letra">${E.letra(p.correcta)}</td><td>${esc(p.explicacion)}</td></tr>`).join('') +
    `</table>`;

  h += `<div class="dos-col"><div><div class="titulo-seccion">${esc(II.titulo)}<span>1 punto c/u</span></div>` +
    `<table><tr><th>No.</th><th>Concepto</th><th>Resp.</th></tr>` +
    II.conceptos.map(c => `<tr><td class="num">${c.n}</td><td>${esc(c.texto)}</td><td class="letra">${c.correcta}</td></tr>`).join('') +
    `</table><p style="font-size:9.8pt">Sobra la descripción ${esc(II.sobra)}</p></div>` +
    `<div><div class="titulo-seccion">Temas evaluados<span>Qué repasar</span></div>` +
    `<table><tr><th>Tema</th><th>Reactivos</th></tr>` +
    E.temas.map((t, i) => `<tr><td>${esc(t)}</td><td>${porTema[i].join(', ')}</td></tr>`).join('') +
    `</table><p style="font-size:9.8pt">Si muchos fallan los reactivos de un tema, conviene repasarlo.</p></div></div>`;

  h += `<div class="titulo-seccion">${esc(III.titulo)}<span>Respuestas y rúbrica</span></div>`;
  III.problemas.forEach(p => {
    h += `<div class="solucion"><p><b>${p.n}.</b> (${p.puntos} puntos)</p>` +
      p.incisos.map(x => `<p><b>${x.letra})</b> ${esc(x.respuesta)}</p>`).join('') +
      `<p class="rubrica">Rúbrica: ${esc(p.rubrica)}</p></div>`;
  });

  return h + `</section>`;
}

function html() {
  return `<!doctype html><html lang="es-MX"><head><meta charset="utf-8"><title>${esc(E.titulo)} — ejemplo</title>` +
    `<style>${CSS}</style></head><body>${htmlExamen()}${htmlHojaRespuestas()}${htmlClave()}</body></html>`;
}

const pie = `<div style="width:100%;font-family:Carlito,Calibri,Arial,sans-serif;font-size:8pt;color:#556070;padding:0 17mm;display:flex;justify-content:space-between">` +
  `<span>${esc(E.pie)}</span><span>Página <span class="pageNumber"></span> de <span class="totalPages"></span></span></div>`;

(async () => {
  const contenido = html();
  const i = process.argv.indexOf('--html');
  if (i > 0 && process.argv[i + 1]) fs.writeFileSync(process.argv[i + 1], contenido);

  const navegador = await chromium.launch();
  const pagina = await navegador.newPage();
  await pagina.setContent(contenido, { waitUntil: 'load' });
  await pagina.pdf({
    path: SALIDA, format: 'Letter', printBackground: true, preferCSSPageSize: true,
    displayHeaderFooter: true, headerTemplate: '<span></span>', footerTemplate: pie,
    tagged: true, outline: false
  });
  await navegador.close();
  console.log('Listo:', path.relative(RAIZ, SALIDA), Math.round(fs.statSync(SALIDA).size / 1024) + ' KB');
})();
