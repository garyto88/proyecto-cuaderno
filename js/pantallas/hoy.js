/*
 * Mi día: grupos que tocan hoy (en orden de horario) y avisos importantes.
 * Si hoy no hay clases (fin de semana, vacaciones o suspensión), muestra el siguiente día de clases.
 * Todo se calcula con los datos de ejemplo (js/datos.js).
 */
(function () {
  var esc = Cuaderno.esc;

  function saludo(ahora) {
    var h = ahora.getHours();
    if (h >= 5 && h < 12) return 'Buenos días';
    if (h >= 12 && h < 19) return 'Buenas tardes';
    return 'Buenas noches';
  }

  function mayuscula(texto) { return texto.charAt(0).toUpperCase() + texto.slice(1); }

  function minutos(hhmm) {
    var p = hhmm.split(':');
    return Number(p[0]) * 60 + Number(p[1]);
  }

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  /** Estado de una clase respecto a la hora actual (solo si el día mostrado es hoy). */
  function estadoClase(clase, esHoy, ahora) {
    if (!esHoy) return null;
    var m = ahora.getHours() * 60 + ahora.getMinutes();
    if (m >= minutos(clase.fin)) return { clave: 'terminada', texto: 'Terminó' };
    if (m >= minutos(clase.inicio)) return { clave: 'ahora', texto: 'Ahora' };
    return null;
  }

  function listaTomada(grupoId, fechaISO) {
    return (Datos.asistencias[grupoId] || []).some(function (c) { return c.fecha === fechaISO; });
  }

  // ---------- Avisos ----------

  function calcularAvisos(hoyISO) {
    var avisos = [];

    // 1. Faltas seguidas (por grupo).
    Datos.grupos.forEach(function (g) {
      var lista = Datos.alumnosConFaltasSeguidas(g.id, 3);
      if (!lista.length) return;
      avisos.push({
        tipo: 'urgente',
        titulo: plural(lista.length, 'alumno', 'alumnos') + ' de ' + g.nombre + ' con 3 faltas seguidas',
        detalle: lista.map(function (a) {
          var n = Datos.faltasSeguidas(a.id);
          return Datos.nombreCorto(a) + (n > 3 ? ' (' + n + ' faltas)' : '');
        }),
        sugerencia: 'Conviene avisar a la familia o a orientación.',
        accion: { texto: 'Ver grupo', ruta: 'grupo/' + g.id }
      });
    });

    // 2. Actividades sin calificar (ya pasó su fecha).
    var pendientes = Datos.actividades.filter(function (a) { return !a.calificada && a.fecha <= hoyISO; });
    if (pendientes.length) {
      avisos.push({
        tipo: 'pendiente',
        titulo: plural(pendientes.length, 'actividad sin calificar', 'actividades sin calificar'),
        detalle: pendientes.map(function (a) { return Datos.grupo(a.grupoId).nombre + ': ' + a.nombre; }),
        accion: { texto: 'Calificar ahora', ruta: 'captura' }
      });
    }

    // 3. Alumnos que deben 2 o más trabajos.
    var porGrupo = [];
    var total = 0;
    Datos.grupos.forEach(function (g) {
      var acts = Datos.actividadesDe(g.id).filter(function (a) { return a.calificada; });
      var deben = Datos.alumnosDe(g.id).filter(function (al) {
        var faltantes = acts.filter(function (a) { return Datos.calificaciones[a.id][al.id] === null; }).length;
        return faltantes >= 2;
      }).length;
      if (deben) { porGrupo.push(g.nombre + ': ' + plural(deben, 'alumno', 'alumnos')); total += deben; }
    });
    if (total) {
      avisos.push({
        tipo: 'info',
        titulo: plural(total, 'alumno debe', 'alumnos deben') + ' 2 trabajos o más',
        detalle: porGrupo,
        accion: { texto: 'Ver quién necesita apoyo', ruta: 'apoyo' }
      });
    }

    return avisos;
  }

  function htmlAviso(a) {
    var icono = a.tipo === 'urgente' ? Cuaderno.iconos.alerta : (a.tipo === 'pendiente' ? Cuaderno.iconos.toque : Cuaderno.iconos.info);
    return '' +
      '<article class="aviso aviso-' + a.tipo + '">' +
      '  <div class="aviso-encabezado"><span class="aviso-icono" aria-hidden="true">' + icono + '</span>' +
      '    <h3>' + esc(a.titulo) + '</h3></div>' +
      '  <ul class="aviso-detalle">' + a.detalle.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' +
      (a.sugerencia ? '<p class="aviso-sugerencia">' + esc(a.sugerencia) + '</p>' : '') +
      '  <a class="boton boton-secundario boton-chico" href="#/' + esc(a.accion.ruta) + '">' + esc(a.accion.texto) + '</a>' +
      '</article>';
  }

  // ---------- Clases ----------

  function htmlClase(c, fechaISO, esHoy, ahora) {
    var g = c.grupo;
    var estado = estadoClase(c, esHoy, ahora);
    var tomada = listaTomada(g.id, fechaISO);
    var botonLista = tomada
      ? '<a class="boton boton-secundario boton-chico" href="#/lista/' + esc(g.id) + '">✓ Lista tomada</a>'
      : '<a class="boton boton-chico" href="#/lista/' + esc(g.id) + '">' + Cuaderno.iconos.lista + 'Pasar lista</a>';
    return '' +
      '<li class="clase' + (estado ? ' clase-' + estado.clave : '') + '">' +
      '  <div class="clase-hora"><strong>' + esc(c.inicio) + '</strong><span>' + esc(c.fin) + '</span></div>' +
      '  <div class="clase-cuerpo">' +
      '    <div class="clase-titulo">' +
      '      <span class="clase-grupo" style="--color-grupo:' + esc(g.color) + '">' + esc(g.nombre) + '</span>' +
      (estado ? '<span class="clase-estado">' + esc(estado.texto) + '</span>' : '') +
      '    </div>' +
      '    <p class="clase-datos">' + esc(Datos.asignatura) + ' · ' + esc(c.aula) + ' · ' + Datos.alumnosDe(g.id).length + ' alumnos</p>' +
      '    <div class="clase-acciones">' + botonLista +
      '      <a class="boton boton-secundario boton-chico" href="#/captura/' + esc(g.id) + '">Calificar</a>' +
      '    </div>' +
      '  </div>' +
      '</li>';
  }

  /** Cuenta regresiva del periodo y próximo día sin clases (calendario escolar, P22). */
  function avisoCalendario() {
    if (!Cuaderno.calendario) return '';
    var a = Cuaderno.calendario.avisoHoy();
    if (!a) return '';
    return '<a class="aviso-calendario' + (a.urgente ? ' aviso-calendario-urgente' : '') + '" href="#/calendario">' +
      '<span class="aviso-icono" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg></span>' +
      '<span><strong>' + esc(a.titulo) + '</strong>' + (a.detalle ? '<small>' + esc(a.detalle) + '</small>' : '') + (a.extra ? '<small>' + esc(a.extra) + '</small>' : '') + '</span>' +
      '<svg class="opcion-flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></a>';
  }

  /** En modo "Mis grupos reales": acceso rápido al pase de lista de tus grupos. */
  function misGruposHoy() {
    if (!window.Almacen || Almacen.modo() !== 'real' || !Cuaderno.existe('mi-lista')) return '';
    var grupos = Almacen.grupos().filter(function (g) { return Almacen.cuantosAlumnos(g.id); });
    if (!grupos.length) {
      return '<section class="tarjeta tarjeta-mis-grupos"><h2>Tus grupos reales</h2>' +
        '<p>Agrega a tus alumnos para pasar lista de verdad.</p>' +
        '<a class="boton boton-chico" href="#/mis-grupos">Ir a mis grupos</a></section>';
    }
    var hoy = Almacen.hoy();
    return '' +
      '<section aria-labelledby="titulo-mis-grupos-hoy">' +
      '  <h2 class="titulo-seccion" id="titulo-mis-grupos-hoy">Tus grupos: pase de lista de hoy</h2>' +
      '  <ul class="lista-hoy-real">' + grupos.map(function (g) {
        var tomada = !!Almacen.lista(g.id, hoy);
        return '<li class="tarjeta fila-hoy-real">' +
          '<span class="clase-grupo" style="--color-grupo:' + esc(g.color) + '">' + esc(g.nombre) + '</span>' +
          (tomada
            ? '<a class="boton boton-secundario boton-chico" href="#/mi-lista-resumen/' + esc(g.id) + '/' + hoy + '">✓ Lista tomada</a>'
            : '<a class="boton boton-chico" href="#/mi-lista/' + esc(g.id) + '">' + Cuaderno.iconos.lista + 'Pasar lista</a>') +
          '</li>';
      }).join('') + '</ul>' +
      '  <p class="nota">Abajo siguen las clases de la demostración, con alumnos inventados.</p>' +
      '</section>';
  }

  Cuaderno.registrar('hoy', {
    titulo: 'Mi día',
    seccion: 'hoy',
    render: function () {
      var ahora = new Date();
      var dia = Datos.diaDeTrabajo();
      var fechaISO = Datos.fechaISO(dia.fecha);
      var hoyISO = Datos.fechaISO(ahora);
      var clases = Datos.clasesDelDia(dia.fecha);
      var avisos = calcularAvisos(hoyISO);

      var encabezado = '' +
        '<section class="saludo">' +
        '  <p class="saludo-fecha">' + esc(mayuscula(Datos.fechaLarga(ahora))) + ' · ' + esc(Datos.trimestre.nombre) + '</p>' +
        '  <h2>' + esc(saludo(ahora)) + ', ' + esc(Datos.docente.saludo) + '</h2>' +
        '  <p class="saludo-resumen">' +
        (dia.esHoy
          ? 'Hoy tienes ' + plural(clases.length, 'clase', 'clases')
          : 'Hoy no tienes clases') +
        (avisos.length ? ' y ' + plural(avisos.length, 'aviso', 'avisos') + '.' : '.') +
        '  </p>' +
        '</section>';

      var aviso = dia.esHoy ? '' :
        '<p class="nota-dia">Hoy no hay clases. Así se verá tu próximo día de clases.</p>';

      var htmlClases = '' +
        '<section aria-labelledby="titulo-clases">' +
        '  <h2 class="titulo-seccion" id="titulo-clases">' + (dia.esHoy ? 'Tus clases de hoy' : 'Próximas clases: ' + esc(Datos.fechaLarga(dia.fecha))) + '</h2>' +
        aviso +
        '  <ol class="lista-clases">' +
        clases.map(function (c) { return htmlClase(c, fechaISO, dia.esHoy, ahora); }).join('') +
        '  </ol>' +
        '</section>';

      var htmlAvisos = avisos.length ? '' +
        '<section aria-labelledby="titulo-avisos">' +
        '  <h2 class="titulo-seccion" id="titulo-avisos">Avisos</h2>' +
        avisos.map(htmlAviso).join('') +
        '</section>' : '';

      return encabezado + avisoCalendario() + misGruposHoy() + htmlClases + htmlAvisos;
    }
  });
})();
