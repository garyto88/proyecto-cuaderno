/*
 * Respaldo y exportación de los datos reales (fase 2, P19).   Ruta: #/mi-respaldo
 *
 * - Descargar respaldo: un archivo .json con TODO (grupos, alumnos y asistencia).
 *   Sirve para pasar los datos a otro teléfono o para no perderlos si se borra el navegador.
 * - Restaurar: elegir un respaldo .json, ver qué trae y reemplazar lo de este dispositivo
 *   (lo anterior se aparta en localStorage por si hubiera que rescatarlo).
 * - Exportar asistencia a Excel: una hoja por grupo (alumno × día) con totales y porcentaje.
 *   Usa SheetJS (mismo cargador que el trimestre): la primera vez necesita internet.
 *   Las calificaciones de los grupos reales todavía no existen (por ahora solo hay calificaciones
 *   en la demostración, que ya se exportan en "Calificación del trimestre").
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
  function dos(n) { return (n < 10 ? '0' : '') + n; }

  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function fechaHora(iso) {
    var f = new Date(iso);
    if (isNaN(f.getTime())) return 'fecha desconocida';
    return f.getDate() + ' de ' + MESES[f.getMonth()] + ' de ' + f.getFullYear() + ', ' + dos(f.getHours()) + ':' + dos(f.getMinutes());
  }
  function diasDesde(iso) {
    var f = new Date(iso);
    if (isNaN(f.getTime())) return null;
    return Math.floor((Date.now() - f.getTime()) / 86400000);
  }

  /** Descarga un Blob con nombre (funciona en Android, iPhone y computadora). */
  function descargar(blob, nombre) {
    var url = URL.createObjectURL(blob);
    var a = document.createElement('a');
    a.href = url;
    a.download = nombre;
    a.rel = 'noopener';
    document.body.appendChild(a);
    a.click();
    setTimeout(function () { URL.revokeObjectURL(url); a.remove(); }, 4000);
  }

  function nombreRespaldo() { return 'respaldo-cuaderno-' + Almacen.hoy() + '.json'; }

  // ---------- Excel de asistencia ----------

  function nombreHoja(nombre, usados) {
    var base = String(nombre).replace(/[\[\]:*?\/\\]/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 28) || 'Grupo';
    var n = base, i = 2;
    while (usados[n.toLowerCase()]) { n = base.slice(0, 26) + ' ' + i; i++; }
    usados[n.toLowerCase()] = true;
    return n;
  }

  function fechaCorta(iso) {
    var p = iso.split('-');
    return p[2] + '/' + p[1] + '/' + p[0];
  }

  /** Libro de Excel con la asistencia de todos los grupos reales. */
  function libroAsistencia(XLSX) {
    var libro = XLSX.utils.book_new();
    var usados = { 'cómo leerlo': true };
    Almacen.grupos().forEach(function (g) {
      var alumnos = Almacen.alumnosDe(g.id);
      var fechas = Almacen.fechasDeLista(g.id).slice().reverse(); // de la más antigua a la más reciente
      var listas = {};
      fechas.forEach(function (f) { listas[f] = Almacen.lista(g.id, f); });
      var filas = [
        [g.nombre + (g.asignatura ? ' · ' + g.asignatura : '') + ' · Asistencia'],
        ['Exportado el ' + fechaCorta(Almacen.hoy()) + ' desde Proyecto Cuaderno. A = asistencia, F = falta, R = retardo, J = justificada.'],
        [],
        ['N.°', 'Alumno'].concat(fechas.map(fechaCorta)).concat(['Asistencias', 'Faltas', 'Retardos', 'Justificadas', '% asistencia'])
      ];
      alumnos.forEach(function (a) {
        var h = Almacen.historialAlumno(a.id);
        filas.push([a.numero, a.nombre]
          .concat(fechas.map(function (f) { return listas[f][a.id] || ''; }))
          .concat([h.A, h.F, h.R, h.J, h.porcentaje === null ? '' : h.porcentaje / 100]));
      });
      if (!fechas.length) filas.push([], ['Todavía no hay listas de este grupo.']);
      var hoja = XLSX.utils.aoa_to_sheet(filas);
      var colPorc = 2 + fechas.length + 4;
      for (var r = 4; r < 4 + alumnos.length; r++) {
        var celda = hoja[XLSX.utils.encode_cell({ r: r, c: colPorc })];
        if (celda && celda.t === 'n') celda.z = '0%';
      }
      hoja['!cols'] = [{ wch: 5 }, { wch: 34 }].concat(fechas.map(function () { return { wch: 10 }; }))
        .concat([{ wch: 11 }, { wch: 8 }, { wch: 9 }, { wch: 12 }, { wch: 12 }]);
      if (alumnos.length) hoja['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 3, c: 0 }, e: { r: 3 + alumnos.length, c: colPorc } }) };
      hoja['!merges'] = [{ s: { r: 0, c: 0 }, e: { r: 0, c: Math.max(4, colPorc) } }];
      XLSX.utils.book_append_sheet(libro, hoja, nombreHoja(g.nombre, usados));
    });
    var ayuda = XLSX.utils.aoa_to_sheet([
      ['Cómo leer este archivo'],
      ['Cada hoja es un grupo. Cada columna con fecha es una lista.'],
      ['A = asistencia · F = falta · R = retardo · J = falta justificada · vacío = el alumno todavía no estaba en la lista.'],
      ['% asistencia = (asistencias + retardos + justificadas) ÷ clases en que estaba el alumno. La falta justificada no lo baja.'],
      ['Contiene nombres de tus alumnos: guárdalo en un lugar seguro y no lo compartas en grupos.']
    ]);
    ayuda['!cols'] = [{ wch: 110 }];
    XLSX.utils.book_append_sheet(libro, ayuda, 'Cómo leerlo');
    return libro;
  }

  function cargarSheetJS() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    return window.CuadernoTrimestre.cargarSheetJS();
  }

  // ---------- Pantalla ----------

  function vista() {
    var c = Almacen.cuenta();
    var ultimo = Almacen.ultimoRespaldo();
    var dias = ultimo ? diasDesde(ultimo) : null;
    var puedeCompartir = false;
    try {
      puedeCompartir = !!(navigator.canShare && window.File &&
        navigator.canShare({ files: [new File(['{}'], 'r.json', { type: 'application/json' })] }));
    } catch (e) { puedeCompartir = false; }

    var estadoRespaldo = !c.grupos
      ? '<p class="nota">Todavía no tienes datos que respaldar.</p>'
      : ultimo
        ? '<p class="nota' + (dias >= 7 ? ' aviso-chico aviso-chico-ambar' : '') + '">Último respaldo descargado: ' + esc(fechaHora(ultimo)) +
          (dias >= 7 ? '. Ya pasó más de una semana: conviene hacer otro.' : '.') + '</p>'
        : '<p class="aviso-chico aviso-chico-ambar">Todavía no has descargado ningún respaldo.</p>';

    return '' +
      '<p class="intro">Tus datos viven solo en este dispositivo. Un respaldo te permite pasarlos a otro teléfono o recuperarlos si se borran.</p>' +
      '<section class="tarjeta">' +
      '  <h2>Descargar respaldo</h2>' +
      '  <p>Un archivo con tus <strong>' + plural(c.grupos, 'grupo', 'grupos') + '</strong>, ' + plural(c.alumnos, 'alumno', 'alumnos') + ', ' + plural(c.listas, 'lista', 'listas') + ' de asistencia' + (c.notas ? ' y ' + plural(c.notas, 'nota', 'notas') + ' del diario' : '') + '.</p>' +
      estadoRespaldo +
      '  <div class="dialogo-acciones">' +
      '    <button type="button" class="boton" id="descargar-respaldo"' + (c.grupos ? '' : ' disabled') + '>' + I.descarga + 'Descargar respaldo</button>' +
      (puedeCompartir ? '    <button type="button" class="boton boton-secundario" id="compartir-respaldo"' + (c.grupos ? '' : ' disabled') + '>Enviar respaldo (correo, Drive…)</button>' : '') +
      '  </div>' +
      '  <p class="nota nota-candado">El archivo tiene los nombres de tus alumnos: guárdalo en tu correo o tu nube personal. No lo compartas en grupos.</p>' +
      '</section>' +
      '<section class="tarjeta">' +
      '  <h2>Restaurar un respaldo</h2>' +
      '  <p>Elige un archivo <em>respaldo-cuaderno-….json</em>. Antes de cambiar nada te mostramos qué trae.</p>' +
      '  <label class="boton boton-secundario boton-bloque boton-archivo">' + I.subir + '<span>Elegir respaldo</span>' +
      '    <input type="file" id="archivo-respaldo" accept=".json,application/json"></label>' +
      '  <p class="error-campo" id="error-respaldo" role="alert"></p>' +
      '  <div id="previa-respaldo"></div>' +
      '</section>' +
      '<section class="tarjeta">' +
      '  <h2>Exportar a Excel</h2>' +
      '  <p>La asistencia de tus grupos en un archivo de Excel: una hoja por grupo, con cada día, los totales y el porcentaje.</p>' +
      '  <button type="button" class="boton boton-bloque boton-excel" id="exportar-asistencia"' + (c.listas ? '' : ' disabled') + '>' + I.tabla + 'Descargar asistencia en Excel</button>' +
      (c.listas ? '' : '  <p class="nota">Aparecerá cuando pases lista con tus grupos.</p>') +
      '  <p class="nota">Las calificaciones de tus grupos reales todavía no se capturan en la app. Las de la demostración se descargan en <a href="#/trimestre">Calificación del trimestre</a>.</p>' +
      '</section>';
  }

  Cuaderno.registrar('mi-respaldo', {
    titulo: 'Respaldo y Excel',
    seccion: 'grupos',
    regresar: 'atras',
    datosReales: true,
    render: vista,
    alMostrar: function (contenedor) {
      var btnDescargar = contenedor.querySelector('#descargar-respaldo');
      btnDescargar.addEventListener('click', function () {
        var texto = JSON.stringify(Almacen.respaldo(), null, 1);
        descargar(new Blob([texto], { type: 'application/json' }), nombreRespaldo());
        Almacen.marcarRespaldo();
        Cuaderno.aviso('Listo: se descargó ' + nombreRespaldo() + '.', 4500);
        setTimeout(function () { if (location.hash === '#/mi-respaldo') Cuaderno.ir('mi-respaldo'); }, 300);
      });

      var btnCompartir = contenedor.querySelector('#compartir-respaldo');
      if (btnCompartir) {
        btnCompartir.addEventListener('click', function () {
          var archivo = new File([JSON.stringify(Almacen.respaldo(), null, 1)], nombreRespaldo(), { type: 'application/json' });
          navigator.share({ files: [archivo], title: 'Respaldo de Proyecto Cuaderno' }).then(function () {
            Almacen.marcarRespaldo();
            Cuaderno.ir('mi-respaldo');
          }).catch(function () { /* el maestro canceló */ });
        });
      }

      // Restaurar
      var input = contenedor.querySelector('#archivo-respaldo');
      var error = contenedor.querySelector('#error-respaldo');
      var previa = contenedor.querySelector('#previa-respaldo');
      var revisado = null;
      input.addEventListener('change', function () {
        var archivo = input.files && input.files[0];
        error.textContent = '';
        previa.innerHTML = '';
        revisado = null;
        if (!archivo) return;
        if (archivo.size > 10 * 1024 * 1024) { error.textContent = 'El archivo es demasiado grande para ser un respaldo.'; input.value = ''; return; }
        archivo.text().then(function (texto) {
          var r = Almacen.revisarRespaldo(texto);
          input.value = '';
          if (!r.ok) { error.textContent = r.error; return; }
          revisado = texto;
          var actual = Almacen.cuenta();
          previa.innerHTML = '' +
            '<div class="previa-respaldo">' +
            '  <p class="resultado-ok">' + I.lista + '<span>Respaldo del <strong>' + esc(fechaHora(r.creado)) + '</strong>: ' +
            plural(r.cuenta.grupos, 'grupo', 'grupos') + ', ' + plural(r.cuenta.alumnos, 'alumno', 'alumnos') + ' y ' + plural(r.cuenta.listas, 'lista', 'listas') + '.</span></p>' +
            '  <ul class="lista-simple">' + r.datos.grupos.map(function (g) {
              return '<li>' + esc(g.nombre) + ' (' + plural(r.datos.alumnos.filter(function (a) { return a.grupoId === g.id; }).length, 'alumno', 'alumnos') + ')</li>';
            }).join('') + '</ul>' +
            (actual.grupos
              ? '  <p class="aviso-chico aviso-chico-rojo">Se <strong>reemplaza todo</strong> lo que hay en este dispositivo (' +
                plural(actual.grupos, 'grupo', 'grupos') + ', ' + plural(actual.alumnos, 'alumno', 'alumnos') + ' y ' + plural(actual.listas, 'lista', 'listas') + '). Si tienes algo nuevo aquí, descarga primero un respaldo.</p>'
              : '') +
            '  <button type="button" class="boton boton-bloque' + (actual.grupos ? ' boton-peligro' : '') + '" id="confirmar-restaurar">' +
            (actual.grupos ? 'Reemplazar con este respaldo' : 'Restaurar este respaldo') + '</button>' +
            '</div>';
          previa.querySelector('#confirmar-restaurar').focus();
        }).catch(function () { error.textContent = 'No se pudo leer el archivo.'; });
      });
      previa.addEventListener('click', function (e) {
        if (!e.target.closest('#confirmar-restaurar') || !revisado) return;
        var r = Almacen.restaurar(revisado);
        if (!r.ok) { error.textContent = r.error; return; }
        Almacen.ponerModo('real');
        Cuaderno.misGrupos.avisarGuardado(r, 'Respaldo restaurado: ' + plural(r.cuenta.grupos, 'grupo', 'grupos') + ' y ' + plural(r.cuenta.alumnos, 'alumno', 'alumnos') + '.');
        Cuaderno.ir('mis-grupos');
      });

      // Excel
      var btnExcel = contenedor.querySelector('#exportar-asistencia');
      btnExcel.addEventListener('click', function () {
        if (btnExcel.disabled) return;
        var original = btnExcel.innerHTML;
        btnExcel.disabled = true;
        btnExcel.textContent = 'Preparando el archivo…';
        var nombre = 'asistencia-' + Almacen.hoy() + '.xlsx';
        cargarSheetJS().then(function (XLSX) {
          XLSX.writeFile(libroAsistencia(XLSX), nombre, { compression: true });
          Cuaderno.aviso('Listo: se descargó ' + nombre + '.', 4500);
        }).catch(function (e) {
          console.warn('Excel:', e);
          Cuaderno.aviso('No se pudo preparar el Excel. La primera vez se necesita internet; revisa tu conexión e intenta de nuevo.', 6000);
        }).then(function () {
          btnExcel.disabled = false;
          btnExcel.innerHTML = original;
        });
      });
    }
  });

  window.CuadernoRespaldo = { libroAsistencia: libroAsistencia };
})();
