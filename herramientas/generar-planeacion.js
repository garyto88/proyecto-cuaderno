/*
 * Genera ejemplos/planeacion-tecnologia-2.docx a partir de js/planeacion-ejemplo.js.
 *
 * Uso (desde la carpeta del proyecto; necesita la librería "docx" de npm, versión 9):
 *   NODE_PATH=$(npm root -g) node herramientas/generar-planeacion.js
 *   (si no la tienes: npm install -g docx@9)
 *
 * Estilo institucional: azul #1F4E79, letra Calibri, tamaño carta, encabezado y pie de página,
 * y momentos Inicio (verde), Desarrollo (azul) y Cierre (ámbar) con colores.
 */
const fs = require('fs');
const path = require('path');
const {
  Document, Packer, Paragraph, TextRun, Table, TableRow, TableCell, Header, Footer,
  AlignmentType, BorderStyle, WidthType, ShadingType, LevelFormat, PageNumber, TabStopType,
  VerticalAlign, HeightRule, Tab
} = require('docx');
const P = require('../js/planeacion-ejemplo.js');

const AZUL = '1F4E79', AZUL_OSCURO = '163A5C', AZUL_CLARO = 'E8EFF6', TEXTO = '1B2430', SUAVE = '556070', BORDE = 'C9D9EA';
const MOMENTOS = {
  Inicio: { fuerte: '2E7D32', claro: 'EEF6EE' },
  Desarrollo: { fuerte: AZUL, claro: 'EEF3F9' },
  Cierre: { fuerte: 'A35F00', claro: 'FFF6E5' }
};
const ANCHO = 9972; // carta (12240) menos márgenes de 2 cm (1134 × 2)
const FUENTE = 'Calibri';

const bordeFino = { style: BorderStyle.SINGLE, size: 4, color: BORDE };
const bordes = { top: bordeFino, bottom: bordeFino, left: bordeFino, right: bordeFino };
const sinBorde = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' };
const sinBordes = { top: sinBorde, bottom: sinBorde, left: sinBorde, right: sinBorde };
const margenCelda = { top: 80, bottom: 80, left: 120, right: 120 };

function texto(t, op = {}) { return new TextRun({ text: t, font: FUENTE, ...op }); }

function parrafo(t, op = {}, run = {}) {
  return new Paragraph({ spacing: { after: 80 }, ...op, children: [texto(t, run)] });
}

function vineta(t, op = {}) {
  return new Paragraph({ numbering: { reference: 'vinetas', level: 0 }, spacing: { after: 60 }, children: [texto(t, op)] });
}

function titulo1(t) {
  return new Paragraph({
    heading: 'Heading1',
    keepNext: true,
    border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: AZUL, space: 2 } },
    children: [texto(t)]
  });
}

function celda(hijos, ancho, op = {}) {
  return new TableCell({
    width: { size: ancho, type: WidthType.DXA },
    borders: bordes,
    margins: margenCelda,
    verticalAlign: VerticalAlign.TOP,
    ...op,
    children: hijos
  });
}

function sombra(color) { return { fill: color, type: ShadingType.CLEAR, color: 'auto' }; }

function etiqueta(t) {
  return new Paragraph({ children: [texto(t, { bold: true, color: AZUL_OSCURO, size: 20 })] });
}

// ---------- Bloques ----------

function bloqueTitulo() {
  return new Table({
    width: { size: ANCHO, type: WidthType.DXA },
    columnWidths: [ANCHO],
    rows: [new TableRow({
      children: [new TableCell({
        width: { size: ANCHO, type: WidthType.DXA },
        borders: sinBordes,
        shading: sombra(AZUL),
        margins: { top: 220, bottom: 220, left: 280, right: 280 },
        children: [
          new Paragraph({ children: [texto(P.titulo.toUpperCase(), { bold: true, color: 'FFFFFF', size: 34, characterSpacing: 20 })] }),
          new Paragraph({ spacing: { before: 60 }, children: [texto('Proyecto: ' + P.proyecto, { color: 'FFFFFF', size: 26, bold: true })] }),
          new Paragraph({ spacing: { before: 40 }, children: [texto('Tecnología 2° · Electrónica · ' + P.escuela, { color: 'DCE6F0', size: 20 })] })
        ]
      })]
    })]
  });
}

function tablaDatos() {
  const anchos = [1650, 3336, 1650, 3336];
  const filas = [];
  for (let i = 0; i < P.datos.length; i += 2) {
    const par = [P.datos[i], P.datos[i + 1] || ['', '']];
    filas.push(new TableRow({
      cantSplit: true,
      children: par.flatMap(([et, val], j) => [
        celda([etiqueta(et)], anchos[j * 2], { shading: sombra(AZUL_CLARO) }),
        celda([new Paragraph({ children: [texto(val, { size: 20 })] })], anchos[j * 2 + 1])
      ])
    }));
  }
  return new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: anchos, rows: filas });
}

function tablaCurricular() {
  const anchos = [2100, ANCHO - 2100];
  const fila = (et, hijos) => new TableRow({
    cantSplit: true,
    children: [celda([etiqueta(et)], anchos[0], { shading: sombra(AZUL_CLARO) }), celda(hijos, anchos[1])]
  });
  return new Table({
    width: { size: ANCHO, type: WidthType.DXA },
    columnWidths: anchos,
    rows: [
      fila('Contenido', [parrafo(P.contenido, { spacing: { after: 0 } }, { bold: true })]),
      fila('PDA', [
        parrafo(P.pda, { spacing: { after: 40 } }),
        parrafo(P.notaPda, { spacing: { after: 0 } }, { italics: true, color: 'A35F00', size: 18 })
      ]),
      fila('Ejes articuladores', P.ejes.map(e => vineta(e))),
      fila('Propósito', [parrafo(P.proposito, { spacing: { after: 0 } })]),
      fila('Producto final', [parrafo(P.producto, { spacing: { after: 0 } })])
    ]
  });
}

function cajaSeguridad() {
  return new Table({
    width: { size: ANCHO, type: WidthType.DXA },
    columnWidths: [ANCHO],
    rows: [new TableRow({
      cantSplit: true,
      children: [new TableCell({
        width: { size: ANCHO, type: WidthType.DXA },
        shading: sombra('FFF6E5'),
        borders: { ...sinBordes, left: { style: BorderStyle.SINGLE, size: 24, color: 'C77800' } },
        margins: { top: 120, bottom: 120, left: 200, right: 200 },
        children: [
          new Paragraph({ spacing: { after: 60 }, children: [texto('Medidas de seguridad', { bold: true, color: '8A5300' })] }),
          ...P.seguridad.map(s => vineta(s, { size: 20 }))
        ]
      })]
    })]
  });
}

function tablaSesion(s) {
  const anchos = [1500, ANCHO - 1500];
  return new Table({
    width: { size: ANCHO, type: WidthType.DXA },
    columnWidths: anchos,
    rows: s.momentos.map(m => {
      const c = MOMENTOS[m.momento];
      return new TableRow({
        cantSplit: true,
        children: [
          celda([
            new Paragraph({ alignment: AlignmentType.CENTER, children: [texto(m.momento, { bold: true, color: 'FFFFFF', size: 22 })] }),
            new Paragraph({ alignment: AlignmentType.CENTER, children: [texto(m.minutos + ' min', { color: 'FFFFFF', size: 18 })] })
          ], anchos[0], { shading: sombra(c.fuerte), verticalAlign: VerticalAlign.CENTER }),
          celda(m.actividades.map(a => vineta(a, { size: 21 })), anchos[1], { shading: sombra(c.claro) })
        ]
      });
    })
  });
}

function bloqueSesiones() {
  const hijos = [];
  P.sesiones.forEach(s => {
    hijos.push(new Paragraph({
      heading: 'Heading2',
      keepNext: true,
      children: [texto('Sesión ' + s.numero + '. ' + s.titulo), texto('   ' + s.duracion, { color: SUAVE, bold: false, size: 20 })]
    }));
    hijos.push(tablaSesion(s));
    hijos.push(new Paragraph({
      spacing: { before: 80, after: 120 },
      children: [texto('Evidencia: ', { bold: true, color: AZUL_OSCURO, size: 20 }), texto(s.evidencia, { size: 20 })]
    }));
  });
  return hijos;
}

const COLORES_NIVEL = {
  apoyo: { fuerte: 'B3261E', claro: 'FDF1F0' },
  esperado: { fuerte: AZUL, claro: 'EEF3F9' },
  avanzado: { fuerte: '2E7D32', claro: 'EEF6EE' }
};

function bloqueNiveles() {
  const N = P.niveles;
  const hijos = [
    new Paragraph({ keepNext: true, spacing: { after: 60 }, children: [texto(N.actividad, { bold: true })] }),
    parrafo(N.meta, { keepNext: true, spacing: { after: 120 } }, { size: 20, color: SUAVE })
  ];
  N.versiones.forEach(v => {
    const c = COLORES_NIVEL[v.id];
    hijos.push(new Table({
      width: { size: ANCHO, type: WidthType.DXA },
      columnWidths: [ANCHO],
      rows: [new TableRow({
        cantSplit: true,
        children: [new TableCell({
          width: { size: ANCHO, type: WidthType.DXA },
          shading: sombra(c.claro),
          borders: { ...sinBordes, left: { style: BorderStyle.SINGLE, size: 24, color: c.fuerte } },
          margins: { top: 100, bottom: 100, left: 200, right: 200 },
          children: [
            new Paragraph({ spacing: { after: 40 }, children: [
              texto(v.titulo, { bold: true, color: c.fuerte, size: 22 }),
              texto('  ·  ' + v.para, { color: SUAVE, size: 19 })
            ] }),
            ...v.pasos.map((t, i) => new Paragraph({
              spacing: { after: 40 }, indent: { left: 300, hanging: 300 },
              children: [texto((i + 1) + '.', { bold: true, color: c.fuerte, size: 20 }), new TextRun({ children: [new Tab()], font: FUENTE }), texto(t, { size: 20 })],
              tabStops: [{ type: TabStopType.LEFT, position: 300 }]
            })),
            new Paragraph({ spacing: { before: 60 }, children: [texto('Producto: ', { bold: true, size: 20 }), texto(v.producto, { size: 20 })] })
          ]
        })]
      })]
    }));
    hijos.push(new Paragraph({ spacing: { after: 100 }, children: [] }));
  });
  return hijos;
}

function listaCotejo() {
  const anchos = [ANCHO - 3 * 1290, 1290, 1290, 1290];
  const cab = ['Indicador', 'Logrado', 'En proceso', 'Requiere apoyo'];
  const filaCab = new TableRow({
    tableHeader: true,
    children: cab.map((t, i) => celda([new Paragraph({
      alignment: i ? AlignmentType.CENTER : AlignmentType.LEFT,
      children: [texto(t, { bold: true, color: 'FFFFFF', size: 19 })]
    })], anchos[i], { shading: sombra(AZUL), verticalAlign: VerticalAlign.CENTER }))
  });
  const filas = P.evaluacion.indicadores.map((ind, n) => new TableRow({
    cantSplit: true,
    height: { value: 420, rule: HeightRule.ATLEAST },
    children: [celda([parrafo((n + 1) + '. ' + ind, { spacing: { after: 0 } }, { size: 20 })], anchos[0])]
      .concat([1, 2, 3].map(i => celda([new Paragraph({ alignment: AlignmentType.CENTER, children: [texto('☐', { size: 24, color: SUAVE })] })], anchos[i], { verticalAlign: VerticalAlign.CENTER })))
  }));
  return new Table({ width: { size: ANCHO, type: WidthType.DXA }, columnWidths: anchos, rows: [filaCab, ...filas] });
}

function firmas() {
  const ancho = Math.floor(ANCHO / 3);
  const anchos = [ancho, ancho, ANCHO - 2 * ancho];
  return new Table({
    width: { size: ANCHO, type: WidthType.DXA },
    columnWidths: anchos,
    rows: [new TableRow({
      cantSplit: true,
      children: P.firmas.map((f, i) => new TableCell({
        width: { size: anchos[i], type: WidthType.DXA },
        borders: sinBordes,
        margins: { top: 0, bottom: 0, left: 200, right: 200 },
        children: [
          new Paragraph({ spacing: { before: 900 }, border: { top: { style: BorderStyle.SINGLE, size: 6, color: TEXTO, space: 4 } }, alignment: AlignmentType.CENTER, children: [texto(f, { size: 19 })] })
        ]
      }))
    })]
  });
}

// ---------- Documento ----------

const encabezado = new Header({
  children: [new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: ANCHO }],
    border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: AZUL, space: 4 } },
    children: [
      texto(P.escuela, { bold: true, color: AZUL, size: 18 }),
      new TextRun({ children: [new Tab(), 'Planeación didáctica · Tecnología 2° B · Segundo trimestre'], font: FUENTE, color: SUAVE, size: 18 })
    ]
  })]
});

const pie = new Footer({
  children: [new Paragraph({
    tabStops: [{ type: TabStopType.RIGHT, position: ANCHO }],
    border: { top: { style: BorderStyle.SINGLE, size: 4, color: BORDE, space: 4 } },
    children: [
      texto(P.pie, { color: SUAVE, size: 16 }),
      new TextRun({ children: [new Tab(), 'Página '], font: FUENTE, color: SUAVE, size: 16 }),
      new TextRun({ children: [PageNumber.CURRENT], font: FUENTE, color: SUAVE, size: 16 }),
      texto(' de ', { color: SUAVE, size: 16 }),
      new TextRun({ children: [PageNumber.TOTAL_PAGES], font: FUENTE, color: SUAVE, size: 16 })
    ]
  })]
});

const espacio = () => new Paragraph({ spacing: { after: 120 }, children: [] });

const documento = new Document({
  creator: 'Proyecto Cuaderno (demostración)',
  title: 'Planeación didáctica de ejemplo · Tecnología 2°',
  description: 'Planeación de ejemplo con datos ficticios',
  styles: {
    default: { document: { run: { font: FUENTE, size: 22, color: TEXTO }, paragraph: { spacing: { line: 276 } } } },
    paragraphStyles: [
      { id: 'Heading1', name: 'Heading 1', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FUENTE, size: 28, bold: true, color: AZUL },
        paragraph: { spacing: { before: 320, after: 140 }, keepNext: true, outlineLevel: 0 } },
      { id: 'Heading2', name: 'Heading 2', basedOn: 'Normal', next: 'Normal', quickFormat: true,
        run: { font: FUENTE, size: 24, bold: true, color: AZUL_OSCURO },
        paragraph: { spacing: { before: 240, after: 100 }, keepNext: true, outlineLevel: 1 } }
    ]
  },
  numbering: {
    config: [{
      reference: 'vinetas',
      levels: [{ level: 0, format: LevelFormat.BULLET, text: '•', alignment: AlignmentType.LEFT,
        style: { paragraph: { indent: { left: 300, hanging: 220 } }, run: { color: AZUL } } }]
    }]
  },
  sections: [{
    properties: {
      page: { size: { width: 12240, height: 15840 }, margin: { top: 1134, bottom: 1134, left: 1134, right: 1134, header: 567, footer: 567 } }
    },
    headers: { default: encabezado },
    footers: { default: pie },
    children: [
      bloqueTitulo(),
      espacio(),
      titulo1('Datos generales'),
      tablaDatos(),
      titulo1('Elementos curriculares'),
      tablaCurricular(),
      titulo1('Materiales'),
      ...P.materiales.map(m => vineta(m)),
      espacio(),
      cajaSeguridad(),
      titulo1('Secuencia didáctica'),
      ...bloqueSesiones(),
      titulo1('Actividades por niveles'),
      ...bloqueNiveles(),
      titulo1('Evaluación'),
      parrafo(P.evaluacion.descripcion),
      new Paragraph({ keepNext: true, spacing: { before: 120, after: 80 }, children: [texto('Lista de cotejo de la práctica', { bold: true, color: AZUL_OSCURO })] }),
      listaCotejo(),
      new Paragraph({ keepNext: true, spacing: { before: 200, after: 80 }, children: [texto('Instrumentos y criterios', { bold: true, color: AZUL_OSCURO })] }),
      ...P.evaluacion.instrumentos.map(i => vineta(i)),
      titulo1('Ajustes razonables'),
      ...P.ajustes.map(a => vineta(a)),
      firmas()
    ]
  }]
});

const salida = path.join(__dirname, '..', 'ejemplos', 'planeacion-tecnologia-2.docx');
fs.mkdirSync(path.dirname(salida), { recursive: true });
Packer.toBuffer(documento).then(buf => {
  fs.writeFileSync(salida, buf);
  console.log('Listo: ' + path.relative(process.cwd(), salida) + ' (' + Math.round(buf.length / 1024) + ' KB)');
});
