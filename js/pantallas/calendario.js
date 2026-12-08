/*
 * Calendario escolar (P22): periodos de evaluación, Consejo Técnico, vacaciones y suspensiones.
 *
 * Rutas:
 *   #/calendario                     hoy, cuenta regresiva del periodo, próximas fechas y todo el ciclo
 *   #/calendario-evento/nuevo        agregar una fecha
 *   #/calendario-evento/<id>         cambiar o borrar una fecha
 *
 * Viene con un calendario DE EJEMPLO (ficticio y aproximado, ciclo 2026-2027). En cuanto el maestro
 * cambia algo, se guarda su versión en este dispositivo (Almacen.guardarCalendario) y puede volver
 * al ejemplo con "Restablecer". Mi día usa Cuaderno.calendario.avisoHoy() para la cuenta regresiva.
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;

  var TIPOS = {
    periodo: { nombre: 'Periodo de evaluación', clase: 'evento-periodo', sinClases: false },
    entrega: { nombre: 'Registro de calificaciones', clase: 'evento-entrega', sinClases: false },
    cte: { nombre: 'Consejo Técnico Escolar', clase: 'evento-cte', sinClases: true },
    vacaciones: { nombre: 'Vacaciones', clase: 'evento-vacaciones', sinClases: true },
    suspension: { nombre: 'Suspensión de clases', clase: 'evento-suspension', sinClases: true },
    otro: { nombre: 'Otro', clase: 'evento-otro', sinClases: false }
  };

  // Calendario de ejemplo: fechas ficticias y aproximadas (no es el calendario oficial de la SEP).
  var EJEMPLO = [
    ['periodo', 'Primer trimestre', '2026-08-31', '2026-11-27'],
    ['periodo', 'Segundo trimestre', '2026-11-30', '2027-03-12'],
    ['periodo', 'Tercer trimestre', '2027-03-15', '2027-07-15'],
    ['entrega', 'Registro de calificaciones del 1.er trimestre', '2026-11-30', '2026-12-04'],
    ['entrega', 'Registro de calificaciones del 2.º trimestre', '2027-03-15', '2027-03-19'],
    ['entrega', 'Registro de calificaciones finales', '2027-07-05', '2027-07-09'],
    ['suspension', 'Día de la Independencia', '2026-09-16'],
    ['cte', 'Consejo Técnico Escolar', '2026-09-25'],
    ['cte', 'Consejo Técnico Escolar', '2026-10-30'],
    ['suspension', 'Día de Muertos', '2026-11-02'],
    ['suspension', 'Aniversario de la Revolución', '2026-11-16'],
    ['cte', 'Consejo Técnico Escolar', '2026-11-27'],
    ['vacaciones', 'Vacaciones de invierno', '2026-12-21', '2027-01-06'],
    ['cte', 'Consejo Técnico Escolar', '2027-01-29'],
    ['suspension', 'Día de la Constitución', '2027-02-01'],
    ['cte', 'Consejo Técnico Escolar', '2027-02-26'],
    ['suspension', 'Natalicio de Benito Juárez', '2027-03-15'],
    ['vacaciones', 'Vacaciones de primavera', '2027-03-22', '2027-04-02'],
    ['cte', 'Consejo Técnico Escolar', '2027-03-26'],
    ['cte', 'Consejo Técnico Escolar', '2027-04-30'],
    ['suspension', 'Batalla de Puebla', '2027-05-05'],
    ['cte', 'Consejo Técnico Escolar', '2027-05-28'],
    ['cte', 'Consejo Técnico Escolar', '2027-06-25'],
    ['otro', 'Fin de cursos', '2027-07-15']
  ].map(function (e, i) { return { id: 'ej-' + i, tipo: e[0], nombre: e[1], inicio: e[2], fin: e[3] || e[2] }; });

  function eventos() {
    var propios = window.Almacen ? Almacen.calendario() : null;
    return (propios || EJEMPLO).slice().sort(function (a, b) {
      return a.inicio < b.inicio ? -1 : (a.inicio > b.inicio ? 1 : (a.tipo === 'periodo' ? -1 : 1));
    });
  }
  function esEjemplo() { return !(window.Almacen && Almacen.calendario()); }

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
  function deISO(iso) { var p = iso.split('-').map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  function aISO(f) { return f.getFullYear() + '-' + (f.getMonth() < 9 ? '0' : '') + (f.getMonth() + 1) + '-' + (f.getDate() < 10 ? '0' : '') + f.getDate(); }
  function sumar(iso, dias) { var f = deISO(iso); f.setDate(f.getDate() + dias); return aISO(f); }
  function hoy() { return window.Almacen ? Almacen.hoy() : aISO(new Date()); }

  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  function fechaLarga(iso) { var f = deISO(iso); return DIAS[f.getDay()] + ' ' + f.getDate() + ' de ' + MESES[f.getMonth()]; }
  function fechaCorta(iso) { var f = deISO(iso); return f.getDate() + ' ' + MESES[f.getMonth()].slice(0, 3); }
  function rango(e) {
    if (e.inicio === e.fin) return fechaLarga(e.inicio);
    var a = deISO(e.inicio), b = deISO(e.fin);
    if (a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()) return 'del ' + a.getDate() + ' al ' + b.getDate() + ' de ' + MESES[b.getMonth()];
    return 'del ' + a.getDate() + ' de ' + MESES[a.getMonth()] + ' al ' + b.getDate() + ' de ' + MESES[b.getMonth()] + (a.getFullYear() !== b.getFullYear() ? ' de ' + b.getFullYear() : '');
  }

  /** ¿Hay clases ese día? (lunes a viernes y sin CTE, vacaciones ni suspensión) */
  function hayClases(iso, lista) {
    var d = deISO(iso).getDay();
    if (d === 0 || d === 6) return false;
    return !lista.some(function (e) { return TIPOS[e.tipo].sinClases && iso >= e.inicio && iso <= e.fin; });
  }

  /** Días de clase desde mañana hasta "fin" (incluido). */
  function diasDeClaseHasta(desde, fin, lista) {
    var n = 0;
    for (var f = sumar(desde, 1); f <= fin; f = sumar(f, 1)) if (hayClases(f, lista)) n++;
    return n;
  }
  function diasNaturales(desde, hasta) { return Math.round((deISO(hasta) - deISO(desde)) / 86400000); }

  /** Periodo de evaluación en curso (o el próximo si hoy no hay). */
  function periodo(fecha, lista) {
    var ps = lista.filter(function (e) { return e.tipo === 'periodo'; });
    return ps.filter(function (e) { return fecha >= e.inicio && fecha <= e.fin; })[0] || null;
  }

  /**
   * Para Mi día: { titulo, detalle, urgente } con la cuenta regresiva del periodo y el próximo día sin clases,
   * o null si no hay periodo en curso.
   */
  function avisoHoy() {
    var lista = eventos(), f = hoy();
    var p = periodo(f, lista);
    var r = null;
    if (p) {
      var clases = diasDeClaseHasta(f, p.fin, lista) + (hayClases(f, lista) ? 1 : 0);
      r = {
        titulo: f === p.fin ? 'Hoy cierra el ' + p.nombre.toLowerCase()
          : 'Faltan ' + plural(clases, 'día de clase', 'días de clase') + ' para cerrar el ' + p.nombre.toLowerCase(),
        detalle: 'Cierra el ' + fechaLarga(p.fin) + ' (en ' + plural(diasNaturales(f, p.fin), 'día', 'días') + ').',
        urgente: clases <= 15 // unas tres semanas de clase
      };
    }
    // Próximo día sin clases en los siguientes 7 días
    var sin = lista.filter(function (e) { return TIPOS[e.tipo].sinClases && e.fin >= f && e.inicio <= sumar(f, 7); })[0];
    if (sin) {
      var cuando = sin.inicio <= f ? 'Hoy' : (sin.inicio === sumar(f, 1) ? 'Mañana' : (fechaLarga(sin.inicio).charAt(0).toUpperCase() + fechaLarga(sin.inicio).slice(1)));
      var texto = cuando + ' no hay clases: ' + sin.nombre + (sin.inicio !== sin.fin ? ' (' + rango(sin) + ')' : '') + '.';
      r = r || { titulo: texto, detalle: '', urgente: false };
      if (r.titulo !== texto) r.extra = texto;
    }
    return r;
  }

  // ---------- Pantalla principal ----------

  function itemEvento(e, f) {
    var t = TIPOS[e.tipo];
    var estado = e.fin < f ? ' evento-pasado' : (e.inicio <= f ? ' evento-actual' : '');
    return '<li><a class="evento ' + t.clase + estado + '" href="#/calendario-evento/' + esc(e.id) + '">' +
      '<span class="evento-tipo">' + esc(t.nombre) + (t.sinClases ? ' · sin clases' : '') + '</span>' +
      '<strong>' + esc(e.nombre) + '</strong>' +
      '<span class="evento-fecha">' + esc(rango(e)) + '</span></a></li>';
  }

  Cuaderno.registrar('calendario', {
    titulo: 'Calendario escolar',
    seccion: 'mas',
    regresar: 'atras',
    datosReales: function () { return !esEjemplo(); },
    render: function () {
      var lista = eventos(), f = hoy();
      var p = periodo(f, lista);
      var cabecera;
      if (p) {
        var total = diasNaturales(p.inicio, p.fin) || 1;
        var avance = Math.max(0, Math.min(100, Math.round(100 * diasNaturales(p.inicio, f) / total)));
        var clases = diasDeClaseHasta(f, p.fin, lista) + (hayClases(f, lista) ? 1 : 0);
        cabecera = '' +
          '<section class="tarjeta tarjeta-periodo">' +
          '  <p class="saludo-fecha">Hoy, ' + esc(fechaLarga(f)) + '</p>' +
          '  <h2>' + esc(p.nombre) + '</h2>' +
          '  <p class="cuenta-regresiva"><strong>' + clases + '</strong> ' + (clases === 1 ? 'día de clase' : 'días de clase') + ' para cerrarlo</p>' +
          '  <p class="nota">Cierra el ' + esc(fechaLarga(p.fin)) + ' · faltan ' + plural(diasNaturales(f, p.fin), 'día', 'días') + ' en total (con fines de semana, vacaciones y días sin clases).</p>' +
          '  <div class="barra-periodo" role="img" aria-label="Avance del periodo: ' + avance + ' %"><span style="width:' + avance + '%"></span></div>' +
          '  <p class="nota barra-periodo-texto"><span>' + esc(fechaCorta(p.inicio)) + '</span><span>' + avance + ' % del periodo</span><span>' + esc(fechaCorta(p.fin)) + '</span></p>' +
          '</section>';
      } else {
        var sig = lista.filter(function (e) { return e.tipo === 'periodo' && e.inicio > f; })[0];
        cabecera = '<section class="tarjeta tarjeta-periodo"><p class="saludo-fecha">Hoy, ' + esc(fechaLarga(f)) + '</p>' +
          '<h2>No hay un periodo de evaluación en curso</h2>' +
          (sig ? '<p>El ' + esc(sig.nombre.toLowerCase()) + ' empieza el ' + esc(fechaLarga(sig.inicio)) + '.</p>' : '<p>Agrega los periodos de tu escuela.</p>') + '</section>';
      }
      var proximos = lista.filter(function (e) { return e.fin >= f && e.tipo !== 'periodo'; }).slice(0, 5);
      var porMes = {};
      lista.forEach(function (e) {
        var k = e.inicio.slice(0, 7);
        (porMes[k] = porMes[k] || []).push(e);
      });
      var meses = Object.keys(porMes).sort().map(function (k) {
        var m = Number(k.slice(5, 7)) - 1;
        var abierto = k === f.slice(0, 7);
        return '<details class="mes-calendario"' + (abierto ? ' open' : '') + '><summary>' + MESES[m].charAt(0).toUpperCase() + MESES[m].slice(1) + ' ' + k.slice(0, 4) +
          ' <small>(' + plural(porMes[k].length, 'fecha', 'fechas') + ')</small></summary>' +
          '<ul class="lista-eventos">' + porMes[k].map(function (e) { return itemEvento(e, f); }).join('') + '</ul></details>';
      }).join('');

      return '' +
        (esEjemplo()
          ? '<p class="aviso-sin-internet aviso-demo">' + I.info + '<span><strong>Calendario de ejemplo:</strong> fechas ficticias y aproximadas, no es el calendario oficial. Toca una fecha para cambiarla por la de tu escuela; tus cambios se guardan en este dispositivo.</span></p>'
          : '<p class="aviso-sin-internet aviso-demo">' + I.info + '<span><strong>Tu calendario:</strong> lo cambiaste tú y se guarda en este dispositivo.</span></p>') +
        cabecera +
        '<h2 class="titulo-seccion">Próximas fechas</h2>' +
        (proximos.length ? '<ul class="lista-eventos">' + proximos.map(function (e) { return itemEvento(e, f); }).join('') + '</ul>' : '<p class="nota">No hay fechas próximas.</p>') +
        '<div class="clase-acciones acciones-calendario"><a class="boton" href="#/calendario-evento/nuevo">+ Agregar fecha</a></div>' +
        '<h2 class="titulo-seccion">Todo el ciclo</h2>' +
        meses +
        (esEjemplo() ? '' :
          '<section class="tarjeta zona-borrar"><h2>Volver al calendario de ejemplo</h2><p>Se pierden tus cambios al calendario.</p>' +
          '<button type="button" class="boton boton-peligro-borde boton-bloque" id="restablecer">Restablecer el ejemplo</button></section>');
    },
    alMostrar: function (contenedor) {
      var b = contenedor.querySelector('#restablecer');
      if (!b) return;
      b.addEventListener('click', function () {
        Cuaderno.misGrupos.confirmarEnLinea(b, {
          pregunta: '¿Volver al calendario de ejemplo?', detalle: 'Se borran las fechas que agregaste o cambiaste.', textoSi: 'Sí, restablecer',
          alSi: function () { var r = Almacen.restablecerCalendario(); Cuaderno.misGrupos.avisarGuardado(r, 'Calendario de ejemplo restablecido.'); Cuaderno.ir('calendario'); }
        });
      });
    }
  });

  // ---------- Agregar o cambiar una fecha ----------

  Cuaderno.registrar('calendario-evento', {
    titulo: function (p) { return p[0] === 'nuevo' ? 'Agregar fecha' : 'Cambiar fecha'; },
    seccion: 'mas',
    regresar: 'calendario',
    datosReales: function () { return !esEjemplo(); },
    render: function (p) {
      var nuevo = p[0] === 'nuevo';
      var e = nuevo ? { tipo: 'cte', nombre: TIPOS.cte.nombre, inicio: hoy(), fin: hoy() } : eventos().filter(function (x) { return x.id === p[0]; })[0];
      if (!e) return '<section class="tarjeta tarjeta-vacia"><h2>No encontramos esa fecha</h2><a class="boton" href="#/calendario">Ver calendario</a></section>';
      return '' +
        '<form class="tarjeta" id="form-evento" novalidate>' +
        '  <label class="campo"><span>Tipo</span><select id="ev-tipo">' + Object.keys(TIPOS).map(function (k) {
          return '<option value="' + k + '"' + (k === e.tipo ? ' selected' : '') + '>' + esc(TIPOS[k].nombre) + (TIPOS[k].sinClases ? ' (sin clases)' : '') + '</option>';
        }).join('') + '</select></label>' +
        '  <label class="campo"><span>Nombre</span><input type="text" id="ev-nombre" maxlength="60" value="' + esc(e.nombre) + '"></label>' +
        '  <div class="campos-fechas">' +
        '    <label class="campo"><span>Inicio</span><input type="date" id="ev-inicio" value="' + e.inicio + '"></label>' +
        '    <label class="campo"><span>Fin <small class="opcional">(si dura varios días)</small></span><input type="date" id="ev-fin" value="' + e.fin + '"></label>' +
        '  </div>' +
        '  <p class="error-campo" id="error-evento" role="alert"></p>' +
        '  <button type="submit" class="boton boton-bloque">' + (nuevo ? 'Agregar' : 'Guardar cambios') + '</button>' +
        (esEjemplo() ? '  <p class="nota">Al guardar, el calendario de ejemplo se convierte en tu calendario (se guarda en este dispositivo).</p>' : '') +
        '</form>' +
        (nuevo ? '' : '<section class="tarjeta zona-borrar"><h2>Quitar esta fecha</h2><button type="button" class="boton boton-peligro-borde boton-bloque" id="borrar-evento">Quitar ' + esc(e.nombre) + '</button></section>');
    },
    alMostrar: function (contenedor, p) {
      var form = contenedor.querySelector('#form-evento');
      if (!form) return;
      var nuevo = p[0] === 'nuevo';
      var tipo = form.querySelector('#ev-tipo'), nombre = form.querySelector('#ev-nombre');
      var inicio = form.querySelector('#ev-inicio'), fin = form.querySelector('#ev-fin');
      var error = form.querySelector('#error-evento');
      var nombresTipo = Object.keys(TIPOS).map(function (k) { return TIPOS[k].nombre; });
      tipo.addEventListener('change', function () {
        // Si el nombre era el del tipo anterior (o está vacío), se cambia por el del tipo nuevo.
        if (!nombre.value.trim() || nombresTipo.indexOf(nombre.value.trim()) !== -1) nombre.value = tipo.value === 'otro' ? '' : TIPOS[tipo.value].nombre;
      });
      inicio.addEventListener('change', function () { if (!fin.value || fin.value < inicio.value) fin.value = inicio.value; });
      function guardarLista(lista, mensaje) {
        var r = Almacen.guardarCalendario(lista);
        if (!r.ok) { error.textContent = r.error; return; }
        Cuaderno.misGrupos.avisarGuardado(r, mensaje);
        Cuaderno.ir('calendario');
      }
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var ev = { tipo: tipo.value, nombre: nombre.value, inicio: inicio.value, fin: fin.value || inicio.value };
        var problema = Almacen.validarEvento(ev);
        if (problema) { error.textContent = problema; return; }
        var lista = eventos();
        if (nuevo) lista.push(ev);
        else lista = lista.map(function (x) { return x.id === p[0] ? Object.assign({ id: x.id }, ev) : x; });
        guardarLista(lista, nuevo ? 'Fecha agregada.' : 'Fecha guardada.');
      });
      var borrar = contenedor.querySelector('#borrar-evento');
      if (borrar) {
        borrar.addEventListener('click', function () {
          Cuaderno.misGrupos.confirmarEnLinea(borrar, {
            pregunta: '¿Quitar esta fecha del calendario?', textoSi: 'Sí, quitar',
            alSi: function () { guardarLista(eventos().filter(function (x) { return x.id !== p[0]; }), 'Fecha quitada.'); }
          });
        });
      }
    }
  });

  Cuaderno.calendario = { avisoHoy: avisoHoy, eventos: eventos, hayClases: hayClases, diasDeClaseHasta: diasDeClaseHasta, EJEMPLO: EJEMPLO };
})();
