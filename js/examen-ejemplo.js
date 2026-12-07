/*
 * Examen de EJEMPLO (contenido fijo) para la demostración del "Generador de exámenes".
 *
 * Lo usan dos partes:
 *   - La pantalla #/examenes (vista previa en el navegador): window.ExamenEjemplo
 *   - El generador del PDF (herramientas/generar-examen.js, en Node): module.exports
 *
 * Escuela, docente y grupo son ficticios. Las preguntas son reales y se pueden usar en clase:
 * Tecnología 2° (énfasis Electrónica), segundo trimestre. Los temas coinciden con las prácticas
 * de 2° B en js/datos.js (código de colores, ley de Ohm, divisor de voltaje y transistor).
 *
 * Puntos: I (10) + II (5) + III (5) = 20. Calificación del examen = puntos ÷ 2.
 * Las respuestas de opción múltiple están repartidas entre a, b, c y d a propósito.
 */
(function (raiz) {
  'use strict';

  var TINTA = '#1B2430';

  /* Resistencia con bandas café, negro, rojo y dorado (1 kΩ ±5 %). Los nombres de los colores van
     escritos abajo para que se entienda aunque se imprima en blanco y negro. */
  var figuraResistencia =
    '<svg viewBox="0 0 320 112" width="320" height="112" role="img" aria-label="Resistencia con bandas café, negro, rojo y dorado" xmlns="http://www.w3.org/2000/svg">' +
    '<path d="M8 40H70M250 40H312" stroke="#8A8F98" stroke-width="5" stroke-linecap="round"/>' +
    '<rect x="70" y="18" width="180" height="44" rx="20" fill="#E9D2A6" stroke="' + TINTA + '" stroke-width="2"/>' +
    '<rect x="96" y="18" width="16" height="44" fill="#7A4A1E"/>' +
    '<rect x="128" y="18" width="16" height="44" fill="#111111"/>' +
    '<rect x="160" y="18" width="16" height="44" fill="#D32F2F"/>' +
    '<rect x="214" y="18" width="16" height="44" fill="#C9A227"/>' +
    '<rect x="70" y="18" width="180" height="44" rx="20" fill="none" stroke="' + TINTA + '" stroke-width="2"/>' +
    '<g font-family="Carlito, Calibri, Arial, sans-serif" font-size="13" fill="' + TINTA + '" text-anchor="middle">' +
    '<text x="104" y="84">café</text><text x="136" y="100">negro</text><text x="168" y="84">rojo</text><text x="222" y="100">dorado</text>' +
    '</g>' +
    '<path d="M104 64v8M136 64v24M168 64v8M222 64v24" stroke="' + TINTA + '" stroke-width="1"/>' +
    '</svg>';

  /* Divisor de voltaje: batería de 9 V, R1 = 10 kΩ arriba y R2 = 20 kΩ abajo; la salida se mide en R2. */
  function zigzag(x, y1, y2) {
    var paso = (y2 - y1) / 6, d = 'M' + x + ' ' + y1;
    for (var i = 0; i < 6; i++) d += ' L' + (x + (i % 2 ? -9 : 9)) + ' ' + (y1 + paso * (i + 0.5));
    return d + ' L' + x + ' ' + y2;
  }
  var figuraDivisor =
    '<svg viewBox="0 0 345 210" width="345" height="210" role="img" aria-label="Divisor de voltaje: batería de 9 volts con R1 de 10 kilohms arriba y R2 de 20 kilohms abajo; la salida se mide entre el punto medio y el negativo" xmlns="http://www.w3.org/2000/svg">' +
    '<g fill="none" stroke="' + TINTA + '" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round">' +
    // Cables
    '<path d="M50 96V25H170V45M170 85V125M170 165V185H50V114"/>' +
    '<path d="M170 105H262M170 185H262"/>' +
    // Batería: placa larga (+) y corta (−)
    '<path d="M30 96H70" stroke-width="3"/><path d="M40 114H60" stroke-width="5"/>' +
    // Resistencias
    '<path d="' + zigzag(170, 45, 85) + '"/>' +
    '<path d="' + zigzag(170, 125, 165) + '"/>' +
    '</g>' +
    '<circle cx="170" cy="105" r="4" fill="' + TINTA + '"/><circle cx="170" cy="185" r="4" fill="' + TINTA + '"/>' +
    '<circle cx="266" cy="105" r="5" fill="#fff" stroke="' + TINTA + '" stroke-width="2"/>' +
    '<circle cx="266" cy="185" r="5" fill="#fff" stroke="' + TINTA + '" stroke-width="2"/>' +
    '<g font-family="Carlito, Calibri, Arial, sans-serif" font-size="15" fill="' + TINTA + '">' +
    '<text x="22" y="92" font-size="17">+</text><text x="24" y="128" font-size="17">−</text>' +
    '<text x="76" y="110" font-weight="bold">9 V</text>' +
    '<text x="186" y="70">R1 = 10 kΩ</text>' +
    '<text x="186" y="150">R2 = 20 kΩ</text>' +
    '<text x="276" y="110" font-weight="bold">+</text><text x="276" y="190" font-weight="bold">−</text>' +
    '<text x="278" y="150" font-weight="bold">V salida</text>' +
    '</g>' +
    '<path d="M266 116V174" stroke="' + TINTA + '" stroke-width="1.4" stroke-dasharray="4 3"/>' +
    '</svg>';

  var examen = {
    titulo: 'Examen del segundo trimestre',
    asignatura: 'Tecnología · énfasis Electrónica',
    escuela: 'Secundaria Técnica Ejemplo',
    archivo: 'ejemplos/examen-ejemplo.pdf',

    datos: [
      ['Docente', 'Docente de ejemplo'],
      ['Periodo', 'Segundo trimestre · ciclo 2026-2027'],
      ['Tiempo', '50 minutos']
    ],

    /* Temas que el docente "escribió" (el formulario de la pantalla viene lleno con ellos). */
    temas: [
      'Uso del multímetro y seguridad en el taller',
      'Código de colores de resistencias',
      'Ley de Ohm',
      'Divisor de voltaje',
      'El transistor como interruptor y la fotorresistencia'
    ],

    instrucciones: [
      'Escribe tu nombre completo, tu número de lista y tu grupo en el examen y en la hoja de respuestas.',
      'Las secciones I y II se contestan en la hoja de respuestas (última hoja para el alumno). La sección III se resuelve en este examen, con tus operaciones.',
      'Puedes usar calculadora. No se permite usar el celular.',
      'Lee con calma cada pregunta. Si te equivocas en la hoja de respuestas, borra bien o avisa a tu maestro.'
    ],

    puntosTotales: 20,
    reglaCalificacion: 'Calificación del examen = puntos obtenidos ÷ 2 (por ejemplo, 15 puntos → 7.5).',

    secciones: [
      {
        id: 'opcion',
        titulo: 'I. Opción múltiple',
        puntos: 10,
        instrucciones: 'Elige la respuesta correcta y rellena su círculo en la hoja de respuestas. Cada pregunta vale 1 punto.',
        preguntas: [
          {
            n: 1, tema: 0,
            texto: '¿Qué instrumento sirve para medir voltaje, corriente y resistencia?',
            opciones: ['Cautín', 'Multímetro', 'Protoboard', 'Fuente de poder'],
            correcta: 1,
            explicacion: 'El multímetro mide las tres magnitudes; solo se cambia la posición del selector.'
          },
          {
            n: 2, tema: 0,
            texto: '¿Cómo se conectan las puntas del multímetro para medir el voltaje de una pila?',
            opciones: ['Las dos puntas en el mismo polo', 'Con el selector en ohms (Ω)', 'Solo la punta negra en el polo negativo',
              'En paralelo: la punta roja en el polo positivo y la negra en el negativo'],
            correcta: 3,
            explicacion: 'El voltaje se mide en paralelo, tocando los dos puntos entre los que se quiere conocer la diferencia.'
          },
          {
            n: 3, tema: 1,
            texto: 'Observa la resistencia. Sus bandas son café, negro, rojo y dorado. ¿Cuál es su valor?',
            figura: 'resistencia',
            opciones: ['10 Ω', '100 Ω', '1 000 Ω (1 kΩ)', '10 000 Ω (10 kΩ)'],
            correcta: 2,
            explicacion: 'Café = 1, negro = 0 y rojo = multiplicar por 100: 10 × 100 = 1 000 Ω.'
          },
          {
            n: 4, tema: 1,
            texto: 'En esa misma resistencia, ¿qué indica la cuarta banda (dorada)?',
            opciones: ['Una tolerancia de ±5 %', 'Que soporta hasta 5 V', 'Que es de 5 W', 'Que es de carbón'],
            correcta: 0,
            explicacion: 'La banda dorada es la tolerancia: el valor real puede variar 5 % hacia arriba o hacia abajo.'
          },
          {
            n: 5, tema: 2,
            texto: '¿Cuál de estas fórmulas es la ley de Ohm?',
            opciones: ['V = I + R', 'R = V × I', 'V = I × R', 'I = R ÷ V'],
            correcta: 2,
            explicacion: 'El voltaje es igual a la corriente por la resistencia (V = I × R).'
          },
          {
            n: 6, tema: 2,
            texto: 'Una resistencia de 100 Ω tiene 5 V entre sus terminales. ¿Cuánta corriente pasa por ella?',
            opciones: ['500 mA', '50 mA', '5 mA', '0.5 mA'],
            correcta: 1,
            explicacion: 'I = V ÷ R = 5 ÷ 100 = 0.05 A = 50 mA.'
          },
          {
            n: 7, tema: 3,
            texto: 'Dos resistencias iguales de 10 kΩ están conectadas en serie a una batería de 9 V. ¿Cuánto voltaje hay en cada una?',
            opciones: ['9 V', '18 V', '0 V', '4.5 V'],
            correcta: 3,
            explicacion: 'Como son iguales, el voltaje se reparte a la mitad: 9 ÷ 2 = 4.5 V en cada una.'
          },
          {
            n: 8, tema: 4,
            texto: '¿Cómo se llaman las tres terminales de un transistor NPN como el BC547?',
            opciones: ['Emisor, base y colector', 'Ánodo, cátodo y base', 'Positivo, negativo y tierra', 'Fase, neutro y tierra'],
            correcta: 0,
            explicacion: 'Emisor (E), base (B) y colector (C). El orden físico cambia según el modelo: se revisa en la hoja de datos.'
          },
          {
            n: 9, tema: 4,
            texto: 'Cuando una fotorresistencia (LDR) recibe más luz, su resistencia…',
            opciones: ['aumenta', 'disminuye', 'no cambia', 'se vuelve infinita'],
            correcta: 1,
            explicacion: 'Con más luz la LDR deja pasar más corriente: su resistencia baja. En la oscuridad sube mucho.'
          },
          {
            n: 10, tema: 0,
            texto: '¿Cuál de estas acciones es segura en el taller?',
            opciones: ['Probar el circuito en un contacto de 127 V', 'Cambiar un componente con la batería conectada',
              'Desconectar la batería antes de cambiar un componente', 'Unir los dos polos de la batería para ver si tiene carga'],
            correcta: 2,
            explicacion: 'Siempre se desconecta la alimentación antes de mover componentes. Nunca se usa la corriente de la casa (127 V).'
          }
        ]
      },
      {
        id: 'relacion',
        titulo: 'II. Relaciona las columnas',
        puntos: 5,
        instrucciones: 'Escribe en la hoja de respuestas la letra de la descripción que corresponde a cada concepto. Sobra una descripción. Cada acierto vale 1 punto.',
        conceptos: [
          { n: 11, tema: 2, texto: 'Voltaje', correcta: 'C' },
          { n: 12, tema: 2, texto: 'Corriente', correcta: 'E' },
          { n: 13, tema: 2, texto: 'Resistencia', correcta: 'A' },
          { n: 14, tema: 0, texto: 'Protoboard', correcta: 'F' },
          { n: 15, tema: 4, texto: 'Transistor', correcta: 'B' }
        ],
        descripciones: [
          { letra: 'A', texto: 'Oposición al paso de la corriente; se mide en ohms (Ω).' },
          { letra: 'B', texto: 'Componente que, con una corriente pequeña en su base, controla una corriente mayor; puede funcionar como interruptor.' },
          { letra: 'C', texto: '“Empuje” que hace que la corriente circule; se mide en volts (V).' },
          { letra: 'D', texto: 'Componente que guarda carga eléctrica por un momento y la suelta después.' },
          { letra: 'E', texto: 'Cantidad de carga que pasa por un punto cada segundo; se mide en amperes (A).' },
          { letra: 'F', texto: 'Tablero con orificios conectados por dentro para armar circuitos sin soldar.' }
        ],
        sobra: 'D (describe al capacitor, que no está en la lista).'
      },
      {
        id: 'problemas',
        titulo: 'III. Resuelve',
        puntos: 5,
        instrucciones: 'Resuelve en este examen. Escribe la fórmula, las operaciones y el resultado con su unidad.',
        problemas: [
          {
            n: 16, tema: 2, puntos: 2,
            texto: 'Un LED rojo funciona con unos 2 V y 20 mA (0.02 A). Lo vas a conectar a una batería de 9 V con una resistencia en serie.',
            incisos: [
              { letra: 'a', puntos: 1, texto: '¿Cuántos volts le tocan a la resistencia?',
                respuesta: '9 V − 2 V = 7 V.' },
              { letra: 'b', puntos: 1, texto: 'Calcula la resistencia con la ley de Ohm y elige el valor comercial adecuado: 330 Ω, 390 Ω o 470 Ω.',
                respuesta: 'R = V ÷ I = 7 ÷ 0.02 = 350 Ω. Se elige 390 Ω, el valor siguiente hacia arriba: así pasan unos 18 mA y el LED queda protegido. (También se acepta 470 Ω con buena justificación; 330 Ω deja pasar más de 20 mA).' }
            ],
            renglones: 8,
            rubrica: 'a) 1 punto con el resultado y la unidad. b) 0.5 por el cálculo de 350 Ω y 0.5 por elegir 390 Ω (o 470 Ω justificado).'
          },
          {
            n: 17, tema: 3, puntos: 3,
            texto: 'Observa el divisor de voltaje.',
            figura: 'divisor',
            incisos: [
              { letra: 'a', puntos: 1, texto: '¿Cuánta corriente pasa por el circuito? (Las resistencias en serie se suman).',
                respuesta: 'R total = 10 kΩ + 20 kΩ = 30 kΩ. I = 9 V ÷ 30 000 Ω = 0.0003 A = 0.3 mA.' },
              { letra: 'b', puntos: 1, texto: '¿Cuánto vale el voltaje de salida (en R2)?',
                respuesta: 'V salida = I × R2 = 0.0003 × 20 000 = 6 V. (También: 9 × 20 ÷ 30 = 6 V).' },
              { letra: 'c', puntos: 1, texto: 'Si cambias R2 por una fotorresistencia y la tapas para que quede a oscuras, ¿el voltaje de salida sube o baja? Explica por qué.',
                respuesta: 'Sube. A oscuras la resistencia de la LDR aumenta mucho y, en un divisor, a la resistencia más grande le toca la mayor parte del voltaje. Así funciona la lámpara automática: en la oscuridad sube el voltaje en la base y el transistor enciende el LED.' }
            ],
            renglones: 11,
            rubrica: 'a) y b): 0.5 por el procedimiento y 0.5 por el resultado con unidad. c) 0.5 por decir que sube y 0.5 por una explicación correcta.'
          }
        ]
      }
    ],

    figuras: { resistencia: figuraResistencia, divisor: figuraDivisor },

    pie: 'Ejemplo generado con Proyecto Cuaderno (demostración). Escuela, docente y grupo son ficticios.'
  };

  /** Letra de una opción (0 → "a"). */
  examen.letra = function (i) { return 'abcd'.charAt(i); };

  /** Reactivos de cada tema (para la clave: qué tema repasar si muchos fallan). */
  examen.reactivosPorTema = function () {
    var r = examen.temas.map(function () { return []; });
    examen.secciones.forEach(function (s) {
      (s.preguntas || s.conceptos || s.problemas).forEach(function (p) { r[p.tema].push(p.n); });
    });
    return r;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = examen;
  else raiz.ExamenEjemplo = examen;
})(typeof window !== 'undefined' ? window : this);
