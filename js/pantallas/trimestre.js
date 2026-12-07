/*
 * Calificación del trimestre (#/trimestre y #/trimestre/<grupo>).
 *
 * - Calcula la calificación final de cada alumno con js/calculos.js (criterios + actividades calificadas).
 * - En celular: lista de alumnos que se abre para ver el desglose. En escritorio: tabla.
 * - "Descargar en Excel": genera un .xlsx con SheetJS (se carga desde cdn.jsdelivr.net solo al tocar
 *   el botón) con una hoja por grupo y una hoja "Cómo se calculó".
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;
  var URL_SHEETJS = 'https://cdn.jsdelivr.net/npm/xlsx@0.18.5/dist/xlsx.full.min.js';
  var ARCHIVO = 'calificaciones-trimestre-' + Datos.trimestre.numero + '-ejemplo.xlsx';

  var orden = 'lista'; // 'lista' (número de lista) o 'menor' (de menor a mayor promedio)

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  function decimal(n) { return n === null ? '—' : n.toFixed(1); }

  function tono(promedio) {
    if (promedio === null) return 'ne';
    return promedio < 6 ? 'bajo' : (promedio < 8 ? 'medio' : 'alto');
  }

  function ordenar(lista) {
    if (orden !== 'menor') return lista;
    return lista.slice().sort(function (a, b) {
      var pa = a.promedio === null ? 99 : a.promedio, pb = b.promedio === null ? 99 : b.promedio;
      return pa - pb || a.alumno.numero - b.alumno.numero;
    });
  }

  function selectorGrupos(actual) {
    return '<nav class="selector-grupos" aria-label="Cambiar de grupo">' + Datos.grupos.map(function (g) {
      var es = g.id === actual;
      return '<a href="#/trimestre/' + esc(g.id) + '" class="selector-grupo' + (es ? ' activo' : '') + '"' +
        (es ? ' aria-current="page"' : '') + ' style="--color-grupo:' + esc(g.color) + '">' + esc(g.nombre) + '</a>';
    }).join('') + '</nav>';
  }

  // ---------- Avisos sobre lo que todavía no cuenta ----------

  function notas(r) {
    var items = [];
    if (r.criteriosSinActividades.length) {
      var nombres = r.criteriosSinActividades.map(function (c) { return c.nombre + ' (' + c.porcentaje + ' %)'; }).join(', ');
      items.push((r.criteriosSinActividades.length === 1 ? 'El criterio ' + esc(nombres) + ' todavía no tiene' : 'Los criterios ' + esc(nombres) + ' todavía no tienen') +
        ' actividades calificadas: su porcentaje se reparte entre los demás para no bajar a nadie.');
    }
    if (r.sinTerminar) {
      items.push(plural(r.sinTerminar, 'actividad', 'actividades') + ' sin terminar de calificar todavía no ' +
        (r.sinTerminar === 1 ? 'cuenta' : 'cuentan') + '. <a href="#/captura/' + esc(r.grupo.id) + '">Calificar ahora</a>');
    }
    if (r.sinCriterio) {
      items.push(plural(r.sinCriterio, 'actividad es', 'actividades son') + ' de un criterio que quitaste y no cuenta' + (r.sinCriterio === 1 ? '' : 'n') + '.');
    }
    if (!items.length) return '';
    return '<div class="aviso aviso-pendiente notas-trimestre">' +
      '<div class="aviso-encabezado"><span class="aviso-icono" aria-hidden="true">' + I.info + '</span><h3>Para que lo tomes en cuenta</h3></div>' +
      '<ul class="aviso-detalle">' + items.map(function (t) { return '<li>' + t + '</li>'; }).join('') + '</ul></div>';
  }

  // ---------- Vista de celular: lista desplegable ----------

  function htmlDesglose(res) {
    return '<ul class="desglose">' + res.criterios.map(function (c) {
      var detalle = c.actividades
        ? plural(c.actividades, 'actividad', 'actividades') + (c.noEntregadas ? ', ' + c.noEntregadas + ' sin entregar' : '')
        : 'Sin actividades: no cuenta';
      return '<li><span><strong>' + esc(c.criterio.nombre) + '</strong> <small>(' + c.criterio.porcentaje + ' %)</small><br><small>' + esc(detalle) + '</small></span>' +
        '<b class="cifra tono-texto-' + tono(c.promedio) + '">' + decimal(c.promedio) + '</b></li>';
    }).join('') + '</ul>' +
      '<p class="nota">Faltas en el trimestre: ' + res.faltas + (res.noEntregadas ? ' · Trabajos sin entregar: ' + res.noEntregadas : '') + '</p>';
  }

  function htmlListaCelular(lista) {
    return '<ul class="lista-trimestre">' + lista.map(function (res) {
      var a = res.alumno;
      return '<li><details>' +
        '<summary>' +
        '  <span class="numero-lista">' + a.numero + '</span>' +
        '  <span class="trimestre-nombre">' + esc(Datos.nombreLista(a)) +
        (res.noEntregadas >= 2 ? '<span class="marca marca-ambar">Debe ' + res.noEntregadas + ' trabajos</span>' : '') + '</span>' +
        '  <span class="trimestre-final tono-caja-' + tono(res.promedio) + '"><b>' + (res.boleta === null ? '—' : res.boleta) + '</b><small>' + decimal(res.promedio) + '</small></span>' +
        '</summary>' + htmlDesglose(res) +
        '</details></li>';
    }).join('') + '</ul>';
  }

  // ---------- Vista de escritorio: tabla ----------

  function htmlTabla(lista) {
    var cab = '<tr><th scope="col">No.</th><th scope="col">Alumno</th>' +
      Datos.criterios.map(function (c) { return '<th scope="col" class="num">' + esc(c.nombre) + '<br><small>' + c.porcentaje + ' %</small></th>'; }).join('') +
      '<th scope="col" class="num">Promedio</th><th scope="col" class="num">Boleta</th><th scope="col" class="num">Faltas</th></tr>';
    var filas = lista.map(function (res) {
      var a = res.alumno;
      return '<tr><td class="num">' + a.numero + '</td><th scope="row">' + esc(Datos.nombreLista(a)) + '</th>' +
        res.criterios.map(function (c) { return '<td class="num tono-texto-' + tono(c.promedio) + '">' + decimal(c.promedio) + '</td>'; }).join('') +
        '<td class="num"><strong>' + decimal(res.promedio) + '</strong></td>' +
        '<td class="num"><span class="boleta tono-caja-' + tono(res.promedio) + '">' + (res.boleta === null ? '—' : res.boleta) + '</span></td>' +
        '<td class="num">' + res.faltas + '</td></tr>';
    }).join('');
    return '<div class="tabla-desplazable tabla-trimestre"><table class="tabla"><caption class="solo-lector">Calificaciones del trimestre</caption>' +
      '<thead>' + cab + '</thead><tbody>' + filas + '</tbody></table></div>';
  }

  function htmlComoSeCalcula() {
    var niveles = Datos.escalaNiveles.map(function (n) { return n.nombre + ' = ' + n.equivale; }).join(', ');
    return '<details class="tarjeta como-se-calcula"><summary>¿Cómo se calcula?</summary>' +
      '<ol class="lista-simple">' +
      '<li>Se promedian las actividades de cada criterio. <strong>"No entregó" cuenta como ' + Calculos.VALOR_NO_ENTREGO + '</strong>.</li>' +
      '<li>Los niveles se convierten a número: ' + esc(niveles) + '.</li>' +
      '<li>Cada promedio se multiplica por el porcentaje de su criterio (' +
      esc(Datos.criterios.map(function (c) { return c.nombre + ' ' + c.porcentaje + ' %'; }).join(', ')) + ') y se suman.</li>' +
      '<li>Para la boleta: menos de 6 se anota 5; de 6 en adelante se redondea (7.5 → 8).</li>' +
      '</ol>' +
      '<p class="nota">Puedes cambiar los porcentajes en <a href="#/criterios">Mis criterios</a>. En la versión real también podrás elegir tu regla de redondeo.</p>' +
      '</details>';
  }

  // ---------- Excel ----------

  var cargaSheetJS = null;

  function cargarSheetJS() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (cargaSheetJS) return cargaSheetJS;
    cargaSheetJS = new Promise(function (resolver, rechazar) {
      var s = document.createElement('script');
      var tiempo = setTimeout(function () { rechazar(new Error('Tiempo agotado')); }, 20000);
      s.src = URL_SHEETJS;
      s.async = true;
      s.onload = function () { clearTimeout(tiempo); window.XLSX ? resolver(window.XLSX) : rechazar(new Error('SheetJS no cargó')); };
      s.onerror = function () { clearTimeout(tiempo); rechazar(new Error('No se pudo descargar SheetJS')); };
      document.head.appendChild(s);
    }).catch(function (e) { cargaSheetJS = null; throw e; });
    return cargaSheetJS;
  }

  function hojaDeGrupo(XLSX, r) {
    var g = r.grupo;
    var criterios = Datos.criterios;
    var encabezado = ['No.', 'Alumno (apellidos y nombre)']
      .concat(criterios.map(function (c) { return c.nombre + ' (' + c.porcentaje + ' %)'; }))
      .concat(['Promedio', 'Calificación boleta', 'Faltas', 'Trabajos sin entregar']);
    var filas = [
      [Datos.escuela.nombre + ' · ' + Datos.asignatura + ' (' + Datos.enfasis + ') ' + g.nombre],
      [Datos.trimestre.nombre + ' · Ciclo ' + Datos.ciclo + ' · Generado el ' + Datos.fechaLarga(new Date())],
      ['DEMOSTRACIÓN: todos los nombres y calificaciones son inventados.'],
      [],
      encabezado
    ];
    r.alumnos.forEach(function (res) {
      filas.push([res.alumno.numero, Datos.nombreLista(res.alumno)]
        .concat(res.criterios.map(function (c) { return c.promedio === null ? '' : c.promedio; }))
        .concat([res.promedio === null ? '' : res.promedio, res.boleta === null ? '' : res.boleta, res.faltas, res.noEntregadas]));
    });
    filas.push([]);
    filas.push(['', 'Promedio del grupo'].concat(criterios.map(function () { return ''; }))
      .concat([r.promedioGrupo === null ? '' : r.promedioGrupo]));
    filas.push(['', 'Aprobados (6 o más)'].concat(criterios.map(function () { return ''; })).concat([r.aprobados]));
    filas.push(['', 'Con 5'].concat(criterios.map(function () { return ''; })).concat([r.conCinco]));

    var hoja = XLSX.utils.aoa_to_sheet(filas);
    // Un decimal en promedios de criterio y promedio final.
    var primeraFila = 5, ultimaFila = 4 + r.alumnos.length; // índices base 0
    for (var f = primeraFila; f <= ultimaFila + 2; f++) {
      for (var c = 2; c <= 2 + criterios.length; c++) {
        var celda = hoja[XLSX.utils.encode_cell({ r: f, c: c })];
        if (celda && celda.t === 'n') celda.z = '0.0';
      }
    }
    hoja['!cols'] = [{ wch: 5 }, { wch: 36 }].concat(criterios.map(function () { return { wch: 15 }; }))
      .concat([{ wch: 10 }, { wch: 11 }, { wch: 8 }, { wch: 11 }]);
    var ultimaColumna = encabezado.length - 1;
    hoja['!merges'] = [0, 1, 2].map(function (fila) { return { s: { r: fila, c: 0 }, e: { r: fila, c: ultimaColumna } }; });
    hoja['!autofilter'] = { ref: XLSX.utils.encode_range({ s: { r: 4, c: 0 }, e: { r: ultimaFila, c: ultimaColumna } }) };
    return hoja;
  }

  function hojaExplicacion(XLSX) {
    var filas = [
      ['Cómo se calculó la calificación del trimestre'],
      [],
      ['Criterio', 'Porcentaje']
    ];
    Datos.criterios.forEach(function (c) { filas.push([c.nombre, c.porcentaje / 100]); });
    filas.push([]);
    filas.push(['Reglas']);
    filas.push(['1. Se promedian las actividades calificadas de cada criterio. "No entregó" cuenta como ' + Calculos.VALOR_NO_ENTREGO + '.']);
    filas.push(['2. Los niveles se convierten a número: ' + Datos.escalaNiveles.map(function (n) { return n.nombre + ' = ' + n.equivale; }).join(', ') + '.']);
    filas.push(['3. Cada promedio se multiplica por el porcentaje de su criterio y se suman.']);
    filas.push(['4. Si un criterio no tiene actividades calificadas, su porcentaje se reparte entre los demás.']);
    filas.push(['5. Calificación para la boleta: menos de 6 se anota 5; de 6 en adelante se redondea al entero más cercano.']);
    filas.push([]);
    filas.push(['Archivo de ejemplo generado por la demostración de Proyecto Cuaderno (nombre provisional).']);
    var hoja = XLSX.utils.aoa_to_sheet(filas);
    for (var i = 0; i < Datos.criterios.length; i++) {
      var celda = hoja[XLSX.utils.encode_cell({ r: 3 + i, c: 1 })];
      if (celda) celda.z = '0%';
    }
    hoja['!cols'] = [{ wch: 28 }, { wch: 12 }];
    return hoja;
  }

  /** Arma el libro: una hoja por grupo (empezando por el que se está viendo) y la explicación. */
  function crearLibro(XLSX, grupoActual) {
    var libro = XLSX.utils.book_new();
    var grupos = Datos.grupos.slice().sort(function (a, b) {
      return (a.id === grupoActual ? -1 : 0) - (b.id === grupoActual ? -1 : 0);
    });
    grupos.forEach(function (g) {
      XLSX.utils.book_append_sheet(libro, hojaDeGrupo(XLSX, Calculos.grupo(g.id)), g.nombre);
    });
    XLSX.utils.book_append_sheet(libro, hojaExplicacion(XLSX), 'Cómo se calculó');
    libro.Props = { Title: 'Calificaciones del trimestre (ejemplo)', Author: 'Proyecto Cuaderno (demostración)' };
    return libro;
  }

  // ---------- Pantalla ----------

  function grupoDe(params) {
    return params[0] ? Datos.grupo(params[0]) : Datos.grupos[0];
  }

  Cuaderno.registrar('trimestre', {
    titulo: function (params) {
      var g = grupoDe(params);
      return g ? 'Trimestre ' + g.nombre : 'Calificación del trimestre';
    },
    seccion: 'evaluar',
    regresar: 'evaluar',
    render: function (params) {
      var g = grupoDe(params);
      if (!g) {
        return '<section class="tarjeta tarjeta-vacia"><h2>No encontramos ese grupo</h2>' +
          '<a class="boton" href="#/trimestre">Ver calificaciones</a></section>';
      }
      var r = Calculos.grupo(g.id);
      var lista = ordenar(r.alumnos);
      return '' +
        selectorGrupos(g.id) +
        '<section class="tarjeta">' +
        '  <p class="saludo-fecha">' + esc(Datos.asignatura + ' ' + g.nombre) + ' · ' + esc(Datos.trimestre.nombre) + '</p>' +
        '  <p>Se calcula sola con <a href="#/criterios">tus criterios</a> y tus actividades calificadas.</p>' +
        '  <dl class="grupo-cifras">' +
        '    <div><dt>Promedio del grupo</dt><dd>' + decimal(r.promedioGrupo) + '</dd></div>' +
        '    <div><dt>Aprobados</dt><dd>' + r.aprobados + '</dd></div>' +
        '    <div><dt>Con 5</dt><dd class="' + (r.conCinco ? 'cifra-alerta' : '') + '">' + r.conCinco + '</dd></div>' +
        '  </dl>' +
        '  <button type="button" class="boton boton-bloque boton-excel" id="descargar-excel">' + I.descarga + 'Descargar en Excel</button>' +
        '  <p class="nota nota-excel">Un archivo con tus ' + Datos.grupos.length + ' grupos (una hoja por grupo), listo para pasar a la boleta. Datos de ejemplo.</p>' +
        '</section>' +
        notas(r) +
        '<div class="encabezado-lista-trimestre">' +
        '  <h2 class="titulo-seccion">' + plural(r.alumnos.length, 'alumno', 'alumnos') + '</h2>' +
        '  <div class="cambiar-escala" role="group" aria-label="Ordenar">' +
        '    <button type="button" data-orden="lista" class="' + (orden === 'lista' ? 'activa' : '') + '" aria-pressed="' + (orden === 'lista') + '">No. de lista</button>' +
        '    <button type="button" data-orden="menor" class="' + (orden === 'menor' ? 'activa' : '') + '" aria-pressed="' + (orden === 'menor') + '">Menor a mayor</button>' +
        '  </div>' +
        '</div>' +
        '<p class="nota solo-celular">Toca un alumno para ver cómo salió su calificación. El número grande es el de la boleta.</p>' +
        '<div class="solo-celular">' + htmlListaCelular(lista) + '</div>' +
        '<div class="solo-escritorio">' + htmlTabla(lista) + '</div>' +
        htmlComoSeCalcula();
    },
    alMostrar: function (contenedor, params) {
      var g = grupoDe(params);
      if (!g) return;

      contenedor.querySelectorAll('[data-orden]').forEach(function (b) {
        b.addEventListener('click', function () {
          if (orden === b.getAttribute('data-orden')) return;
          orden = b.getAttribute('data-orden');
          var y = window.scrollY;
          Cuaderno.ir('trimestre/' + g.id);
          window.scrollTo(0, y);
        });
      });

      var boton = contenedor.querySelector('#descargar-excel');
      boton.addEventListener('click', function () {
        if (boton.disabled) return;
        var textoOriginal = boton.innerHTML;
        boton.disabled = true;
        boton.textContent = 'Preparando el archivo…';
        cargarSheetJS().then(function (XLSX) {
          XLSX.writeFile(crearLibro(XLSX, g.id), ARCHIVO, { compression: true });
          Cuaderno.aviso('Listo: se descargó ' + ARCHIVO + '.', 4500);
        }).catch(function (e) {
          console.warn('Excel:', e);
          Cuaderno.aviso('No se pudo preparar el Excel. Revisa tu conexión a internet e intenta de nuevo.', 5000);
        }).then(function () {
          boton.disabled = false;
          boton.innerHTML = textoOriginal;
        });
      });
    }
  });

  // Para pruebas automáticas (herramientas/probar-trimestre.js).
  window.CuadernoTrimestre = { crearLibro: crearLibro, cargarSheetJS: cargarSheetJS };
})();
