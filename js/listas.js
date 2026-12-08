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

  // ---------- Archivos: CSV y hojas de cálculo ----------

  /** Bytes → texto. Primero UTF-8; si no es válido, Windows-1252 (el CSV "normal" de Excel en México). */
  function decodificar(bytes) {
    var datos = bytes instanceof Uint8Array ? bytes : new Uint8Array(bytes);
    var texto;
    try {
      texto = new TextDecoder('utf-8', { fatal: true }).decode(datos);
    } catch (e) {
      texto = new TextDecoder('windows-1252').decode(datos);
    }
    return texto.replace(/^﻿/, '');
  }

  /** Separador más probable entre coma, punto y coma y tabulador (contando fuera de comillas). */
  function adivinarSeparador(texto) {
    var muestra = texto.split(/\r\n|\n|\r/).filter(function (l) { return l.trim(); }).slice(0, 20);
    var mejor = ',', mejorPuntos = -1;
    [',', ';', '\t'].forEach(function (sep) {
      var cuentas = muestra.map(function (l) {
        var n = 0, dentro = false;
        for (var i = 0; i < l.length; i++) {
          if (l[i] === '"') dentro = !dentro;
          else if (!dentro && l[i] === sep) n++;
        }
        return n;
      });
      var conSep = cuentas.filter(function (n) { return n > 0; }).length;
      var puntos = conSep * 100 + cuentas.reduce(function (a, b) { return a + b; }, 0);
      if (conSep && puntos > mejorPuntos) { mejor = sep; mejorPuntos = puntos; }
    });
    return mejor;
  }

  /** CSV → matriz de textos. Respeta comillas ("Pérez, Ana"), comillas dobles y saltos dentro de comillas. */
  function leerCSV(texto) {
    texto = String(texto || '').replace(/^﻿/, '');
    var sep = /^sep=(.)\r?\n/i.exec(texto);
    if (sep) { texto = texto.slice(sep[0].length); sep = sep[1]; } else { sep = adivinarSeparador(texto); }
    var filas = [], fila = [], celda = '', dentro = false;
    for (var i = 0; i < texto.length; i++) {
      var c = texto[i];
      if (dentro) {
        if (c === '"') {
          if (texto[i + 1] === '"') { celda += '"'; i++; } else { dentro = false; }
        } else { celda += c; }
      } else if (c === '"' && celda === '') {
        dentro = true;
      } else if (c === sep) {
        fila.push(celda); celda = '';
      } else if (c === '\n' || c === '\r') {
        if (c === '\r' && texto[i + 1] === '\n') i++;
        fila.push(celda); filas.push(fila); fila = []; celda = '';
      } else {
        celda += c;
      }
    }
    if (celda !== '' || fila.length) { fila.push(celda); filas.push(fila); }
    return filas.map(function (f) { return f.map(limpiar); });
  }

  // ---------- Detectar columnas ----------

  var TIPOS = {
    numero: /^(n[uú]m(ero)?\.?( de lista)?|no\.?( de lista| lista)?|n\.?\s?[°º]|#|lista|n[uú]m\.? de lista|consecutivo)$/i,
    paterno: /(apellido paterno|primer apellido|^paterno$|^ap\.? ?pat(erno)?\.?$|^a\.? ?paterno$)/i,
    materno: /(apellido materno|segundo apellido|^materno$|^ap\.? ?mat(erno)?\.?$|^a\.? ?materno$)/i,
    apellidos: /^apellidos?$/i,
    nombres: /^(nombres?|nombre ?\(s\)|nombres? de pila)$/i,
    completo: /(nombre (completo|del alumno|del estudiante|del \(?la\)? alumn)|^alumnos?$|^alumno ?\(a\)$|^estudiantes?$|nombre y apellidos|apellidos y nombres?|^nombre del alumno ?\(a\)$)/i
  };

  function tipoEncabezado(celda) {
    var t = limpiar(celda).toLowerCase().replace(/[:.]+$/, '');
    if (!t) return null;
    for (var k in TIPOS) if (TIPOS[k].test(t)) return k;
    return null;
  }

  function esNumeroLista(v) { return /^\d{1,3}(\.0+)?$/.test(limpiar(v)); }
  function pareceNombre(v) {
    var t = limpiar(v);
    return t.length >= 2 && TIENE_LETRA.test(t) && !TIENE_DIGITO.test(t) && t.indexOf('@') === -1 && t.indexOf(':') === -1;
  }

  /**
   * Adivina dónde están los datos.
   * Devuelve { filaInicio, numero, paterno, materno, nombres, completo, encontroEncabezado }
   * (índices de columna, o -1 si no hay). Si hay "completo", se usa ese; si no, se juntan
   * paterno + materno + nombres (los que existan).
   */
  function detectarColumnas(matriz) {
    var mapa = { filaInicio: 0, numero: -1, paterno: -1, materno: -1, nombres: -1, completo: -1, encontroEncabezado: false };
    var mejor = null;
    for (var f = 0; f < Math.min(matriz.length, 25); f++) {
      var tipos = {};
      var nombresTipo = 0;
      (matriz[f] || []).forEach(function (celda, c) {
        var t = tipoEncabezado(celda);
        if (t && !(t in tipos)) { tipos[t] = c; if (t !== 'numero') nombresTipo++; }
      });
      if (nombresTipo && (!mejor || nombresTipo > mejor.cuantos)) mejor = { fila: f, tipos: tipos, cuantos: nombresTipo };
    }
    if (mejor) {
      var t = mejor.tipos;
      mapa.encontroEncabezado = true;
      mapa.filaInicio = mejor.fila + 1;
      mapa.numero = 'numero' in t ? t.numero : -1;
      if ('paterno' in t || 'materno' in t || 'apellidos' in t) {
        mapa.paterno = 'paterno' in t ? t.paterno : ('apellidos' in t ? t.apellidos : -1);
        mapa.materno = 'materno' in t ? t.materno : -1;
        mapa.nombres = 'nombres' in t ? t.nombres : ('completo' in t ? t.completo : -1);
      } else if ('completo' in t) {
        mapa.completo = t.completo;
      } else if ('nombres' in t) {
        // Solo dice "Nombre": casi siempre es el nombre completo.
        mapa.completo = t.nombres;
      }
      // Sin encabezado de número: si la columna de la izquierda trae 1, 2, 3…, es el número.
      if (mapa.numero === -1) mapa.numero = columnaNumeros(matriz, mapa.filaInicio);
      return mapa;
    }
    // Sin encabezados: buscar columnas con letras.
    var anchos = 0;
    matriz.forEach(function (fila) { if (fila.length > anchos) anchos = fila.length; });
    var puntos = [];
    for (var c = 0; c < anchos; c++) {
      var conNombre = 0, palabras = 0;
      matriz.forEach(function (fila) {
        if (pareceNombre(fila[c])) { conNombre++; palabras += limpiar(fila[c]).split(' ').length; }
      });
      puntos.push({ c: c, n: conNombre, promedio: conNombre ? palabras / conNombre : 0 });
    }
    var utiles = puntos.filter(function (p) { return p.n >= Math.max(1, matriz.length * 0.5); });
    if (!utiles.length) utiles = puntos.filter(function (p) { return p.n > 0; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 1);
    if (!utiles.length) return mapa;
    // Tres columnas seguidas de una o dos palabras: paterno, materno y nombre(s).
    var seguidas = utiles.length >= 3 && utiles[1].c === utiles[0].c + 1 && utiles[2].c === utiles[0].c + 2 &&
      utiles[0].promedio < 2 && utiles[1].promedio < 2;
    if (seguidas) {
      mapa.paterno = utiles[0].c; mapa.materno = utiles[1].c; mapa.nombres = utiles[2].c;
    } else {
      mapa.completo = utiles.slice().sort(function (a, b) { return b.n * b.promedio - a.n * a.promedio; })[0].c;
    }
    var primera = 0;
    while (primera < matriz.length && !pareceNombre(matriz[primera][mapa.completo !== -1 ? mapa.completo : mapa.paterno])) primera++;
    mapa.filaInicio = primera;
    mapa.numero = columnaNumeros(matriz, primera);
    return mapa;
  }

  /** Columna (de las primeras 3) donde la mayoría de los renglones con datos traen 1, 2, 3… */
  function columnaNumeros(matriz, desde) {
    var filas = matriz.slice(desde).filter(function (f) { return f.some(pareceNombre); });
    if (!filas.length) return -1;
    for (var c = 0; c < 3; c++) {
      var n = filas.filter(function (f) { return esNumeroLista(f[c]); }).length;
      if (n >= filas.length * 0.8) return c;
    }
    return -1;
  }

  /**
   * Saca los alumnos con el mapa de columnas.
   * Devuelve { alumnos:[{ nombre, numero }], ignorados:[{ renglon, texto, motivo }] }.
   */
  function extraerAlumnos(matriz, mapa) {
    var alumnos = [], ignorados = [];
    var partes = mapa.completo !== -1 ? [mapa.completo] : [mapa.paterno, mapa.materno, mapa.nombres].filter(function (c) { return c !== -1; });
    if (!partes.length) return { alumnos: alumnos, ignorados: ignorados };
    for (var f = mapa.filaInicio; f < matriz.length; f++) {
      var fila = matriz[f] || [];
      var trozos = partes.map(function (c) { return limpiar(fila[c]); }).filter(Boolean);
      var texto = trozos.join(' ');
      var todo = fila.map(limpiar).filter(Boolean);
      if (!todo.length) continue;
      if (!texto) { ignorados.push({ renglon: f + 1, texto: todo.join(' '), motivo: 'sin nombre' }); continue; }
      if (esEncabezado(trozos)) { ignorados.push({ renglon: f + 1, texto: texto, motivo: 'encabezado' }); continue; }
      if (!TIENE_LETRA.test(texto) || TIENE_DIGITO.test(texto) || texto.indexOf(':') !== -1) {
        ignorados.push({ renglon: f + 1, texto: texto, motivo: 'no parece nombre' }); continue;
      }
      if (texto.length > 80) { ignorados.push({ renglon: f + 1, texto: texto.slice(0, 40) + '…', motivo: 'muy largo' }); continue; }
      var numero = mapa.numero !== -1 && esNumeroLista(fila[mapa.numero]) ? Math.round(Number(limpiar(fila[mapa.numero]))) : null;
      alumnos.push({ nombre: texto, numero: numero || null });
    }
    return { alumnos: alumnos, ignorados: ignorados };
  }

  /** "A", "B", … "AA" para nombrar columnas. */
  function letraColumna(i) {
    var s = '';
    i++;
    while (i > 0) { var r = (i - 1) % 26; s = String.fromCharCode(65 + r) + s; i = Math.floor((i - 1) / 26); }
    return s;
  }

  window.Listas = {
    decodificar: decodificar,
    leerCSV: leerCSV,
    detectarColumnas: detectarColumnas,
    extraerAlumnos: extraerAlumnos,
    letraColumna: letraColumna,
    tipoEncabezado: tipoEncabezado,
    limpiar: limpiar,
    esEncabezado: esEncabezado,
    interpretarTexto: interpretarTexto,
    nombrePropio: nombrePropio,
    esMayusculas: esMayusculas,
    casiTodoMayusculas: casiTodoMayusculas
  };
})();
