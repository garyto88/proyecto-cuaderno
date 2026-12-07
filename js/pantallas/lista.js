/*
 * Pase de lista (#/lista/<grupoId>) y su resumen (#/lista/<grupoId>/resumen).
 *
 * - Un toque por alumno: Asistencia, Falta, Retardo o Justificada (todos empiezan en Asistencia).
 * - Al guardar, la lista queda en Datos.asistencias[grupoId] con la fecha del día de trabajo
 *   (hoy, o el próximo día de clases si hoy no hay). Así "Mi día" la marca como tomada.
 * - Los cambios viven solo en memoria: se pierden al recargar (es una maqueta).
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;
  var TIPOS = ['A', 'F', 'R', 'J'];

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  function fechaDeLista() {
    return Datos.fechaISO(Datos.diaDeTrabajo().fecha);
  }

  function registroDe(grupoId, fecha) {
    return (Datos.asistencias[grupoId] || []).filter(function (c) { return c.fecha === fecha; })[0] || null;
  }

  /** Faltas seguidas de un alumno contando solo las clases ANTERIORES a "fecha". */
  function faltasSeguidasAntes(alumnoId, fecha) {
    var lista = Datos.asistenciasDe(alumnoId).filter(function (x) { return x.fecha < fecha; });
    var n = 0;
    for (var i = lista.length - 1; i >= 0 && lista[i].valor === 'F'; i--) n++;
    return n;
  }

  function guardar(grupoId, fecha, marcas) {
    var clases = Datos.asistencias[grupoId] = Datos.asistencias[grupoId] || [];
    var existente = registroDe(grupoId, fecha);
    var registros = {};
    Object.keys(marcas).forEach(function (id) { registros[id] = marcas[id]; });
    if (existente) {
      existente.registros = registros;
    } else {
      clases.push({ fecha: fecha, registros: registros });
      clases.sort(function (a, b) { return a.fecha < b.fecha ? -1 : (a.fecha > b.fecha ? 1 : 0); });
    }
  }

  function grupoNoEncontrado() {
    return '<section class="tarjeta tarjeta-vacia"><h2>No encontramos ese grupo</h2>' +
      '<a class="boton" href="#/grupos">Ver mis grupos</a></section>';
  }

  var avisoSinInternet = '' +
    '<p class="aviso-sin-internet">' + I.celular +
    '<span><strong>Funciona sin internet.</strong> En la versión real, la lista se guarda en tu celular ' +
    'y se envía sola cuando vuelva la señal.</span></p>';

  // ---------- Pase de lista ----------

  Cuaderno.registrar('lista', {
    titulo: function (params) {
      var g = Datos.grupo(params[0]);
      if (!g) return 'Pase de lista';
      return (params[1] === 'resumen' ? 'Resumen ' : 'Lista ') + g.nombre;
    },
    seccion: 'grupos',
    regresar: 'atras',
    render: function (params) {
      var g = Datos.grupo(params[0]);
      if (!g) return grupoNoEncontrado();
      if (params[1] === 'resumen') return renderResumen(g);

      var fecha = fechaDeLista();
      var previo = registroDe(g.id, fecha);
      var alumnos = Datos.alumnosDe(g.id);

      var filas = alumnos.map(function (a) {
        var valor = previo && previo.registros[a.id] ? previo.registros[a.id] : 'A';
        var seguidas = faltasSeguidasAntes(a.id, fecha);
        return '' +
          '<li class="fila-lista estado-' + valor + '" data-alumno="' + esc(a.id) + '">' +
          '  <div class="fila-lista-nombre">' +
          '    <span class="numero-lista">' + a.numero + '</span>' +
          '    <span><strong id="nom-' + esc(a.id) + '">' + esc(Datos.nombreLista(a)) + '</strong>' +
          (seguidas >= 3 ? '<span class="marca marca-roja">Trae ' + seguidas + ' faltas seguidas</span>' : '') +
          '    </span>' +
          '  </div>' +
          '  <div class="opciones-asistencia" role="radiogroup" aria-labelledby="nom-' + esc(a.id) + '">' +
          TIPOS.map(function (t) {
            var idInput = 'as-' + a.id + '-' + t;
            return '<input type="radio" class="solo-lector" name="as-' + esc(a.id) + '" id="' + esc(idInput) + '" value="' + t + '"' +
              (t === valor ? ' checked' : '') + '>' +
              '<label for="' + esc(idInput) + '" class="opcion-' + t + '" title="' + esc(Datos.TIPOS_ASISTENCIA[t].nombre) + '">' +
              '<span class="letra" aria-hidden="true">' + t + '</span><span class="palabra">' + esc(Datos.TIPOS_ASISTENCIA[t].nombre) + '</span></label>';
          }).join('') +
          '  </div>' +
          '</li>';
      }).join('');

      return '' +
        '<section class="cabecera-lista">' +
        '  <p class="saludo-fecha">' + esc(Datos.asignatura) + ' · ' + esc(Datos.fechaLarga(fecha)) +
        (previo ? ' · <strong>editando lista guardada</strong>' : '') + '</p>' +
        '  <div class="contadores" aria-live="polite">' +
        TIPOS.map(function (t) {
          return '<div class="contador contador-' + t + '"><strong id="cuenta-' + t + '">0</strong><span>' +
            esc(Datos.TIPOS_ASISTENCIA[t].nombre) + 's</span></div>';
        }).join('') +
        '  </div>' +
        '  <p class="ayuda-lista">Todos empiezan con <strong>A</strong> (asistencia). Toca <strong>F</strong> falta, <strong>R</strong> retardo o <strong>J</strong> justificada.</p>' +
        '</section>' +
        avisoSinInternet +
        '<ul class="lista-asistencia">' + filas + '</ul>' +
        '<div class="barra-guardar">' +
        '  <button type="button" class="boton boton-secundario" id="todos-asistencia">Todos con A</button>' +
        '  <button type="button" class="boton" id="guardar-lista">Guardar lista</button>' +
        '</div>';
    },
    alMostrar: function (contenedor, params) {
      var g = Datos.grupo(params[0]);
      if (!g || params[1] === 'resumen') return;

      function marcasActuales() {
        var marcas = {};
        contenedor.querySelectorAll('.fila-lista').forEach(function (fila) {
          var elegido = fila.querySelector('input:checked');
          marcas[fila.getAttribute('data-alumno')] = elegido ? elegido.value : 'A';
        });
        return marcas;
      }

      function actualizar() {
        var cuentas = { A: 0, F: 0, R: 0, J: 0 };
        var marcas = marcasActuales();
        Object.keys(marcas).forEach(function (id) { cuentas[marcas[id]]++; });
        TIPOS.forEach(function (t) { contenedor.querySelector('#cuenta-' + t).textContent = cuentas[t]; });
        contenedor.querySelectorAll('.fila-lista').forEach(function (fila) {
          var v = marcas[fila.getAttribute('data-alumno')];
          fila.className = 'fila-lista estado-' + v;
        });
      }

      contenedor.addEventListener('change', function (e) {
        if (e.target.matches('.opciones-asistencia input')) actualizar();
      });

      contenedor.querySelector('#todos-asistencia').addEventListener('click', function () {
        contenedor.querySelectorAll('.opciones-asistencia input[value="A"]').forEach(function (r) { r.checked = true; });
        actualizar();
        Cuaderno.aviso('Todos quedaron con asistencia.');
      });

      contenedor.querySelector('#guardar-lista').addEventListener('click', function () {
        guardar(g.id, fechaDeLista(), marcasActuales());
        Cuaderno.aviso('Lista de ' + g.nombre + ' guardada.');
        Cuaderno.ir('lista/' + g.id + '/resumen');
      });

      actualizar();
    }
  });

  // ---------- Resumen ----------

  function renderResumen(g) {
    var fecha = fechaDeLista();
    var registro = registroDe(g.id, fecha);
    if (!registro) {
      return '<section class="tarjeta tarjeta-vacia"><h2>Todavía no hay lista de hoy</h2>' +
        '<p>Pasa lista para ver el resumen.</p>' +
        '<a class="boton" href="#/lista/' + esc(g.id) + '">Pasar lista</a></section>';
    }
    var alumnos = Datos.alumnosDe(g.id);
    var cuentas = { A: 0, F: 0, R: 0, J: 0 };
    var porTipo = { F: [], R: [], J: [] };
    alumnos.forEach(function (a) {
      var v = registro.registros[a.id] || 'A';
      cuentas[v]++;
      if (porTipo[v]) porTipo[v].push(a);
    });
    var presentes = cuentas.A + cuentas.R; // una falta justificada tampoco vino a clase
    var porcentaje = alumnos.length ? Math.round(100 * presentes / alumnos.length) : 0;

    var alertas = alumnos.filter(function (a) { return Datos.faltasSeguidas(a.id) >= 3; });

    function listaNombres(lista, vacio) {
      if (!lista.length) return '<p class="nota">' + esc(vacio) + '</p>';
      return '<ul class="lista-simple">' + lista.map(function (a) {
        return '<li>' + esc(a.numero + '. ' + Datos.nombreLista(a)) + '</li>';
      }).join('') + '</ul>';
    }

    return '' +
      '<section class="tarjeta resumen-lista">' +
      '  <p class="saludo-fecha">' + esc(Datos.fechaLarga(fecha)) + '</p>' +
      '  <p class="resumen-principal"><strong>' + presentes + ' de ' + alumnos.length + '</strong> alumnos vinieron hoy (' + porcentaje + '\u00a0%).</p>' +
      '  <div class="contadores">' +
      TIPOS.map(function (t) {
        return '<div class="contador contador-' + t + '"><strong>' + cuentas[t] + '</strong><span>' +
          esc(Datos.TIPOS_ASISTENCIA[t].nombre) + (cuentas[t] === 1 ? '' : 's') + '</span></div>';
      }).join('') +
      '  </div>' +
      '</section>' +
      (alertas.length ? '' +
        '<article class="aviso aviso-urgente">' +
        '  <div class="aviso-encabezado"><span class="aviso-icono" aria-hidden="true">' + I.alerta + '</span>' +
        '    <h3>' + plural(alertas.length, 'alumno lleva', 'alumnos llevan') + ' 3 faltas seguidas o más</h3></div>' +
        '  <ul class="aviso-detalle">' + alertas.map(function (a) {
          return '<li>' + esc(Datos.nombreCorto(a)) + ': ' + Datos.faltasSeguidas(a.id) + ' faltas seguidas</li>';
        }).join('') + '</ul>' +
        '  <p class="aviso-sugerencia">Conviene avisar a la familia o a orientación.</p>' +
        '</article>' : '') +
      '<section class="tarjeta">' +
      '  <h2>Faltaron (' + cuentas.F + ')</h2>' + listaNombres(porTipo.F, 'Nadie faltó. ¡Excelente!') +
      '</section>' +
      (cuentas.R ? '<section class="tarjeta"><h2>Llegaron tarde (' + cuentas.R + ')</h2>' + listaNombres(porTipo.R, '') + '</section>' : '') +
      (cuentas.J ? '<section class="tarjeta"><h2>Faltas justificadas (' + cuentas.J + ')</h2>' + listaNombres(porTipo.J, '') + '</section>' : '') +
      avisoSinInternet +
      '<div class="clase-acciones acciones-resumen">' +
      '  <a class="boton" href="#/hoy">Volver a Mi día</a>' +
      '  <a class="boton boton-secundario" href="#/lista/' + esc(g.id) + '">Corregir lista</a>' +
      '</div>';
  }
})();
