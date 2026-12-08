/*
 * Proyecto Cuaderno — leer listas de alumnos escritas, pegadas o importadas.
 *
 * window.Listas:
 *   interpretarTexto(texto) → { alumnos:[{ nombre, numero|null }], ignorados:[{ renglon, texto, motivo }] }
 *     Un alumno por renglón. Acepta:
 *       "García López Ana Sofía"
 *       "1. García López Ana Sofía"   "1) …"   "1 - …"   (el número se usa como número de lista)
 *       Columnas copiadas de Excel (separadas por tabulador): "1	García	López	Ana Sofía"
 *     Se saltan renglones vacíos, encabezados ("Nombre", "Apellido paterno"…) y renglones sin letras.
 *     De las columnas copiadas solo se toman las que tienen letras y no tienen números
 *     (así no se guardan CURP, matrículas ni teléfonos por accidente).
 *   nombrePropio("GARCÍA DE LA CRUZ ANA") → "García de la Cruz Ana"
 *   casiTodoMayusculas(nombres) → true si la mayoría vienen en MAYÚSCULAS
 */
(function () {
  'use strict';

  var limpiar = function (t) {
    return String(t == null ? '' : t).replace(/[   ]/g, ' ').replace(/[ ]+/g, ' ').trim();
  };

  var PALABRAS_ENCABEZADO = /^(n[uú]m(ero)?\.?( de lista)?|no\.?|n\.?\s?[°º]|#|lista|nombres?( del alumno| completo| \(s\)|\(s\))?|alumnos?( \(a\))?|alumno\(a\)|apellidos?|apellido paterno|apellido materno|primer apellido|segundo apellido|paterno|materno|ap\.? ?pat(erno)?\.?|ap\.? ?mat(erno)?\.?|curp|grupo|grado|sexo|matr[ií]cula)$/i;

  function esEncabezado(celdas) {
    return celdas.length > 0 && celdas.every(function (c) { return PALABRAS_ENCABEZADO.test(c.toLowerCase()); });
  }

  var TIENE_LETRA = /\p{L}/u;
  var TIENE_DIGITO = /\d/;

  function interpretarRenglon(linea) {
    var numero = null;
    var celdas;
    if (linea.indexOf('\t') !== -1) {
      celdas = linea.split('\t').map(limpiar).filter(Boolean);
      if (!celdas.length) return null;
      if (esEncabezado(celdas)) return { motivo: 'encabezado' };
      var m = /^(\d{1,3})[.)]?$/.exec(celdas[0]);
      if (m) { numero = Number(m[1]); celdas = celdas.slice(1); }
      celdas = celdas.filter(function (c) { return TIENE_LETRA.test(c) && !TIENE_DIGITO.test(c) && c.indexOf('@') === -1; });
      var nombre = celdas.join(' ');
      if (!nombre) return { motivo: 'sin nombre' };
      return { nombre: nombre, numero: numero };
    }
    var texto = limpiar(linea);
    if (!texto) return null;
    if (esEncabezado([texto])) return { motivo: 'encabezado' };
    var n = /^(\d{1,3})\s*(?:[.)\-–—:]\s*|\s+)(?=\S)/.exec(texto);
    if (n) { numero = Number(n[1]); texto = texto.slice(n[0].length).trim(); }
    if (!TIENE_LETRA.test(texto)) return { motivo: 'sin letras' };
    return { nombre: texto, numero: numero };
  }

  function interpretarTexto(texto) {
    var alumnos = [];
    var ignorados = [];
    String(texto || '').split(/\r\n|\r|\n/).forEach(function (linea, i) {
      var r = interpretarRenglon(linea);
      if (!r) return;
      if (r.motivo) { ignorados.push({ renglon: i + 1, texto: limpiar(linea.replace(/\t/g, ' ')), motivo: r.motivo }); return; }
      if (r.nombre.length > 80) { ignorados.push({ renglon: i + 1, texto: r.nombre.slice(0, 40) + '…', motivo: 'muy largo' }); return; }
      alumnos.push(r);
    });
    return { alumnos: alumnos, ignorados: ignorados };
  }

  var PARTICULAS = { de: 1, del: 1, la: 1, las: 1, los: 1, y: 1, e: 1, van: 1, von: 1, da: 1, di: 1, mc: 0 };

  function nombrePropio(nombre) {
    return limpiar(nombre).toLocaleLowerCase('es-MX').split(' ').map(function (palabra, i) {
      if (i > 0 && PARTICULAS[palabra]) return palabra;
      // Mayúscula al inicio y después de guion o apóstrofo: "Pérez-Gómez", "O'Farrill".
      return palabra.replace(/(^|[-'’])(\p{L})/gu, function (_, antes, letra) { return antes + letra.toLocaleUpperCase('es-MX'); });
    }).join(' ');
  }

  function esMayusculas(t) {
    var letras = String(t).replace(/[^\p{L}]/gu, '');
    return letras.length > 1 && letras === letras.toLocaleUpperCase('es-MX') && letras !== letras.toLocaleLowerCase('es-MX');
  }

  function casiTodoMayusculas(nombres) {
    if (!nombres.length) return false;
    var cuantos = nombres.filter(esMayusculas).length;
    return cuantos / nombres.length >= 0.6;
  }

  window.Listas = {
    limpiar: limpiar,
    esEncabezado: esEncabezado,
    interpretarTexto: interpretarTexto,
    nombrePropio: nombrePropio,
    esMayusculas: esMayusculas,
    casiTodoMayusculas: casiTodoMayusculas
  };
})();
