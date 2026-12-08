/*
 * Proyecto Cuaderno — reporte para la familia (P20): texto para WhatsApp y PDF.
 *
 * Trabaja con una "ficha" que arma cada pantalla (demostración o grupos reales):
 *   {
 *     escuela, docente, asignatura, grupo, periodo,      // textos ('' si no hay)
 *     alumno: 'García López Ana Sofía',                  // nombre completo (para el PDF)
 *     llamado: 'Ana Sofía' o el nombre completo,          // cómo se le nombra en el mensaje
 *     fecha: 'AAAA-MM-DD',
 *     asistencia: { clases, F, R, J, porcentaje } | null,
 *     calificacion: { promedio, boleta } | null,          // null = no se muestra
 *     sinEntregar: ['Práctica 3', …] | null,             // null = no se muestra
 *     observacion: '',
 *     demostracion: true|false                           // marca "datos inventados" en el PDF
 *   }
 *
 * Lenguaje: de usted, respetuoso, sin etiquetas como "reprobado"; primero lo que va bien.
 * El PDF usa jsPDF 2.5.1 desde cdn.jsdelivr.net (se carga al tocar el botón; después queda guardado
 * por el service worker). Letra Helvetica estándar: acepta acentos, ñ, ¿ y ¡.
 */
(function () {
  'use strict';

  var URL_JSPDF = 'https://cdn.jsdelivr.net/npm/jspdf@2.5.1/dist/jspdf.umd.min.js';
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
  function fechaLarga(iso) {
    var p = String(iso).split('-').map(Number);
    return p[2] + ' de ' + MESES[p[1] - 1] + ' de ' + p[0];
  }
  function enLista(arr) {
    if (arr.length <= 1) return arr.join('');
    return arr.slice(0, -1).join(', ') + ' y ' + arr[arr.length - 1];
  }

  function textoAsistencia(a) {
    if (!a || !a.clases) return 'todavía no hay registros';
    var partes = [plural(a.F, 'falta', 'faltas'), plural(a.R, 'retardo', 'retardos')];
    if (a.J) partes.push(plural(a.J, 'falta justificada', 'faltas justificadas'));
    return a.porcentaje + ' % (' + enLista(partes) + ' en ' + plural(a.clases, 'clase', 'clases') + ')';
  }

  function textoCalificacion(c) {
    if (!c || c.promedio === null || c.promedio === undefined) return '';
    return String(c.promedio.toFixed(1));
  }

  /** Mensaje para WhatsApp (usa *negritas* de WhatsApp). */
  function texto(f) {
    var saludo = 'Buen día. ' + (f.docente
      ? 'Le saluda ' + f.docente + ', docente de ' + f.asignatura
      : 'Le escribo como docente de ' + f.asignatura) +
      ' de ' + f.llamado + ' (grupo ' + f.grupo + (f.escuela ? ', ' + f.escuela : '') + ').';
    var lineas = [saludo, '', 'Le comparto un resumen de su avance al ' + fechaLarga(f.fecha) + (f.periodo ? ' (' + f.periodo + ')' : '') + ':', ''];
    if (f.asistencia) lineas.push('• *Asistencia:* ' + textoAsistencia(f.asistencia) + '.');
    if (f.sinEntregar) {
      lineas.push('• *Trabajos sin entregar:* ' + (f.sinEntregar.length
        ? f.sinEntregar.length + ' (' + enLista(f.sinEntregar) + ').'
        : 'ninguno. ¡Muy bien!'));
    }
    var cal = textoCalificacion(f.calificacion);
    if (cal) lineas.push('• *Calificación parcial:* ' + cal + '.');
    if (f.observacion) { lineas.push(''); lineas.push('*Observación:* ' + f.observacion); }
    lineas.push('');
    var apoyo = (f.asistencia && f.asistencia.clases && f.asistencia.porcentaje < 80) || (f.sinEntregar && f.sinEntregar.length >= 2);
    lineas.push(apoyo
      ? 'Con su apoyo en casa puede mejorar. Si lo desea, podemos platicar en la escuela.'
      : 'Si tiene alguna duda, con gusto le atiendo.');
    lineas.push('Muchas gracias por su atención.');
    return lineas.join('\n');
  }

  // ---------- PDF ----------

  var cargaJsPDF = null;
  function cargarJsPDF() {
    if (window.jspdf && window.jspdf.jsPDF) return Promise.resolve(window.jspdf.jsPDF);
    if (cargaJsPDF) return cargaJsPDF;
    cargaJsPDF = new Promise(function (resolver, rechazar) {
      var s = document.createElement('script');
      var tiempo = setTimeout(function () { rechazar(new Error('Tiempo agotado')); }, 20000);
      s.src = URL_JSPDF;
      s.async = true;
      s.onload = function () { clearTimeout(tiempo); window.jspdf && window.jspdf.jsPDF ? resolver(window.jspdf.jsPDF) : rechazar(new Error('jsPDF no cargó')); };
      s.onerror = function () { clearTimeout(tiempo); rechazar(new Error('No se pudo descargar jsPDF')); };
      document.head.appendChild(s);
    }).catch(function (e) { cargaJsPDF = null; throw e; });
    return cargaJsPDF;
  }

  var AZUL = [31, 78, 121], GRIS = [85, 96, 112], TEXTO = [27, 36, 48], CLARO = [232, 239, 246];
  var VERDE = [46, 125, 50], ROJO = [179, 38, 30], AMBAR = [138, 83, 0];

  /** Dibuja una ficha en la página actual (tamaño carta, milímetros). */
  function pagina(doc, f) {
    var M = 18, ANCHO = 215.9 - 2 * M;
    var y = 0;
    doc.setFillColor.apply(doc, AZUL);
    doc.rect(0, 0, 215.9, 30, 'F');
    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold'); doc.setFontSize(18);
    doc.text('Reporte para la familia', M, 14);
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
    doc.text((f.escuela ? f.escuela + ' · ' : '') + f.asignatura + (f.periodo ? ' · ' + f.periodo : ''), M, 22);
    y = 42;

    if (f.demostracion) {
      doc.setTextColor.apply(doc, AMBAR); doc.setFontSize(9);
      doc.text('DEMOSTRACIÓN: el alumno y sus datos son inventados.', M, 36);
    }

    // Datos del alumno
    doc.setTextColor.apply(doc, GRIS); doc.setFontSize(10);
    doc.text('Alumno(a)', M, y);
    doc.setTextColor.apply(doc, TEXTO); doc.setFont('helvetica', 'bold'); doc.setFontSize(15);
    var nombre = doc.splitTextToSize(f.alumno, ANCHO);
    doc.text(nombre, M, y + 7);
    y += 7 + 6.5 * nombre.length;
    doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5); doc.setTextColor.apply(doc, GRIS);
    doc.text('Grupo ' + f.grupo + '   ·   Fecha: ' + fechaLarga(f.fecha), M, y);
    y += 10;

    function caja(titulo, alto, dibujar) {
      doc.setDrawColor(216, 222, 230); doc.setFillColor(255, 255, 255);
      doc.roundedRect(M, y, ANCHO, alto, 3, 3, 'FD');
      doc.setTextColor.apply(doc, AZUL); doc.setFont('helvetica', 'bold'); doc.setFontSize(11.5);
      doc.text(titulo, M + 6, y + 8);
      doc.setFont('helvetica', 'normal'); doc.setTextColor.apply(doc, TEXTO);
      dibujar(y + 8);
      y += alto + 6;
    }

    // Asistencia
    if (f.asistencia) {
      var a = f.asistencia;
      caja('Asistencia', 30, function (y0) {
        if (!a.clases) { doc.setFontSize(11); doc.text('Todavía no hay registros de asistencia.', M + 6, y0 + 9); return; }
        var color = a.porcentaje >= 90 ? VERDE : (a.porcentaje >= 80 ? AMBAR : ROJO);
        doc.setTextColor.apply(doc, color); doc.setFont('helvetica', 'bold'); doc.setFontSize(24);
        doc.text(a.porcentaje + ' %', M + 6, y0 + 14);
        doc.setTextColor.apply(doc, TEXTO); doc.setFont('helvetica', 'normal'); doc.setFontSize(10.5);
        var cols = [['Clases', a.clases], ['Faltas', a.F], ['Retardos', a.R], ['Justificadas', a.J]];
        cols.forEach(function (c, i) {
          var x = M + 52 + i * 31;
          doc.setTextColor.apply(doc, GRIS); doc.setFontSize(9); doc.text(c[0], x, y0 + 5);
          doc.setTextColor.apply(doc, TEXTO); doc.setFont('helvetica', 'bold'); doc.setFontSize(14); doc.text(String(c[1]), x, y0 + 13);
          doc.setFont('helvetica', 'normal');
        });
        doc.setFontSize(8.5); doc.setTextColor.apply(doc, GRIS);
        doc.text('Las faltas justificadas no bajan el porcentaje.', M + 6, y0 + 19.5);
      });
    }

    // Calificación parcial
    var cal = textoCalificacion(f.calificacion);
    if (cal) {
      caja('Calificación parcial', 22, function (y0) {
        doc.setFont('helvetica', 'bold'); doc.setFontSize(20); doc.setTextColor.apply(doc, TEXTO);
        doc.text(cal, M + 6, y0 + 10);
        doc.setFont('helvetica', 'normal'); doc.setFontSize(9.5); doc.setTextColor.apply(doc, GRIS);
        doc.text('Promedio hasta hoy (escala de 5 a 10). Puede cambiar antes del cierre del periodo.', M + 26, y0 + 9);
      });
    }

    // Trabajos sin entregar
    if (f.sinEntregar) {
      var lineas = f.sinEntregar.length
        ? doc.splitTextToSize(f.sinEntregar.map(function (t) { return '•  ' + t; }).join('\n'), ANCHO - 12)
        : ['Ninguno. ¡Muy bien!'];
      doc.setFontSize(10.5);
      caja('Trabajos sin entregar' + (f.sinEntregar.length ? ' (' + f.sinEntregar.length + ')' : ''), 13 + lineas.length * 5.2, function (y0) {
        doc.setFontSize(10.5); doc.setTextColor.apply(doc, TEXTO);
        doc.text(lineas, M + 6, y0 + 7);
      });
    }

    // Observación
    doc.setFontSize(10.5);
    var obs = f.observacion ? doc.splitTextToSize(f.observacion, ANCHO - 12) : [];
    caja('Observación del docente', Math.max(32, 15 + obs.length * 5.2), function (y0) {
      doc.setFontSize(10.5); doc.setTextColor.apply(doc, TEXTO);
      if (obs.length) doc.text(obs, M + 6, y0 + 7);
      else {
        doc.setDrawColor(201, 217, 234);
        for (var i = 0; i < 3; i++) doc.line(M + 6, y0 + 8 + i * 6, M + ANCHO - 6, y0 + 8 + i * 6);
      }
    });

    // Firmas
    var yf = Math.max(y + 18, 236);
    doc.setDrawColor(150, 160, 170);
    doc.line(M + 4, yf, M + 78, yf);
    doc.line(M + ANCHO - 78, yf, M + ANCHO - 4, yf);
    doc.setFontSize(9.5); doc.setTextColor.apply(doc, GRIS);
    doc.text(f.docente ? f.docente : 'Docente', M + 41, yf + 5, { align: 'center' });
    doc.text('Madre, padre o tutor', M + ANCHO - 41, yf + 5, { align: 'center' });

    // Pie
    doc.setFillColor.apply(doc, CLARO);
    doc.rect(0, 266, 215.9, 13.4, 'F');
    doc.setFontSize(8.5); doc.setTextColor.apply(doc, GRIS);
    doc.text('Documento informativo para la familia. Generado con Proyecto Cuaderno (prototipo).', M, 273.5);
  }

  /** Crea el PDF con una página por ficha. Devuelve el documento de jsPDF. */
  function pdf(JsPDF, fichas) {
    var doc = new JsPDF({ unit: 'mm', format: 'letter', orientation: 'portrait' });
    fichas.forEach(function (f, i) {
      if (i) doc.addPage();
      pagina(doc, f);
    });
    doc.setProperties({ title: fichas.length === 1 ? 'Reporte de ' + fichas[0].alumno : 'Reportes del grupo ' + (fichas[0] ? fichas[0].grupo : ''), creator: 'Proyecto Cuaderno' });
    return doc;
  }

  /** Nombre de archivo seguro: "reporte-2B-garcia-lopez-ana.pdf". */
  function nombreArchivo(partes) {
    return partes.map(function (p) {
      return String(p).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
    }).filter(Boolean).join('-') + '.pdf';
  }

  /** Copia texto al portapapeles (con plan B para navegadores viejos). */
  function copiar(texto, campo) {
    function conSeleccion() {
      try { campo.focus(); campo.select(); return document.execCommand('copy'); } catch (e) { return false; }
    }
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texto).then(function () { return true; }, function () { return conSeleccion(); });
    }
    return Promise.resolve(conSeleccion());
  }

  window.Reporte = {
    texto: texto,
    pdf: pdf,
    cargarJsPDF: cargarJsPDF,
    nombreArchivo: nombreArchivo,
    copiar: copiar,
    textoAsistencia: textoAsistencia,
    fechaLarga: fechaLarga
  };
})();
