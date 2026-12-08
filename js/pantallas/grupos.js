/*
 * Mis grupos (#/grupos), detalle de un grupo (#/grupo/<id>)
 * e importación de alumnos desde Excel simulada (#/importar).
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  /** Porcentaje de asistencia del grupo: todo lo que no es falta cuenta como asistencia. */
  function asistenciaGrupo(grupoId) {
    var total = 0, presentes = 0;
    (Datos.asistencias[grupoId] || []).forEach(function (clase) {
      Object.keys(clase.registros).forEach(function (id) {
        total++;
        if (clase.registros[id] !== 'F') presentes++;
      });
    });
    return total ? Math.round(100 * presentes / total) : null;
  }

  function faltasDe(alumnoId) {
    return Datos.asistenciasDe(alumnoId).filter(function (x) { return x.valor === 'F'; }).length;
  }

  function trabajosSinEntregar(alumno) {
    return Datos.actividadesDe(alumno.grupoId).filter(function (a) {
      return a.calificada && Datos.calificaciones[a.id][alumno.id] === null;
    }).length;
  }

  /** Invitación a usar los grupos reales (fase 2). */
  function tarjetaMisGrupos() {
    if (!window.Almacen) return '';
    var n = Almacen.grupos().length;
    return '' +
      '<section class="tarjeta tarjeta-mis-grupos">' +
      '  <h2>' + (n ? 'Tus grupos reales' : '¿Quieres probar con tus grupos?') + '</h2>' +
      '  <p>' + (n
        ? 'Tienes ' + plural(n, 'grupo guardado', 'grupos guardados') + ' en este dispositivo.'
        : 'Crea tus grupos y agrega a tus alumnos reales. <strong>Se guardan solo en este dispositivo</strong>: no se envían a internet.') + '</p>' +
      '  <a class="boton boton-bloque" href="#/mis-grupos">' + I.grupo + (n ? 'Ir a mis grupos reales' : 'Usar mis grupos reales') + '</a>' +
      '</section>';
  }

  // ---------- Lista de grupos ----------

  Cuaderno.registrar('grupos', {
    titulo: 'Mis grupos',
    seccion: 'grupos',
    render: function () {
      var tarjetas = Datos.grupos.map(function (g) {
        var alumnos = Datos.alumnosDe(g.id);
        var asistencia = asistenciaGrupo(g.id);
        var seguidas = Datos.alumnosConFaltasSeguidas(g.id, 3).length;
        var dias = Datos.horario.filter(function (h) { return h.grupoId === g.id; });
        var nombresDias = ['', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie'];
        return '' +
          '<li class="tarjeta tarjeta-grupo">' +
          '  <div class="grupo-cabecera">' +
          '    <span class="grupo-insignia" style="--color-grupo:' + esc(g.color) + '">' + esc(g.nombre) + '</span>' +
          '    <div><h2>' + esc(Datos.asignatura) + ' ' + esc(g.nombre) + '</h2>' +
          '      <p class="nota">' + esc(dias.map(function (h) { return nombresDias[h.dia] + ' ' + h.inicio; }).join(' · ')) + '</p></div>' +
          '  </div>' +
          '  <dl class="grupo-cifras">' +
          '    <div><dt>Alumnos</dt><dd>' + alumnos.length + '</dd></div>' +
          '    <div><dt>Asistencia</dt><dd>' + (asistencia === null ? '—' : asistencia + '\u00a0%') + '</dd></div>' +
          '    <div><dt>Faltas seguidas</dt><dd class="' + (seguidas ? 'cifra-alerta' : '') + '">' + seguidas + '</dd></div>' +
          '  </dl>' +
          '  <div class="clase-acciones">' +
          '    <a class="boton boton-chico" href="#/grupo/' + esc(g.id) + '">Ver alumnos</a>' +
          '    <a class="boton boton-secundario boton-chico" href="#/lista/' + esc(g.id) + '">' + I.lista + 'Pasar lista</a>' +
          '  </div>' +
          '</li>';
      }).join('');

      return '' +
        '<p class="intro">' + esc(Datos.escuela.nombre) + ' · <span class="sin-corte">Ciclo ' + esc(Datos.ciclo) + '</span></p>' +
        '<ul class="lista-grupos">' + tarjetas + '</ul>' +
        tarjetaMisGrupos() +
        '<section class="tarjeta tarjeta-importar">' +
        '  <h2>¿Tienes tu lista en Excel?</h2>' +
        '  <p>Sube la lista que te da control escolar y tus alumnos quedan listos en segundos. Sin capturar nombre por nombre.</p>' +
        '  <a class="boton boton-bloque" href="#/importar">' + I.subir + 'Importar alumnos desde Excel</a>' +
        '</section>';
    }
  });

  // ---------- Detalle de un grupo ----------

  Cuaderno.registrar('grupo', {
    titulo: function (params) {
      var g = Datos.grupo(params[0]);
      return g ? 'Grupo ' + g.nombre : 'Grupo';
    },
    seccion: 'grupos',
    regresar: 'atras',
    render: function (params) {
      var g = Datos.grupo(params[0]);
      if (!g) {
        return '<section class="tarjeta tarjeta-vacia"><h2>No encontramos ese grupo</h2>' +
          '<a class="boton" href="#/grupos">Ver mis grupos</a></section>';
      }
      var alumnos = Datos.alumnosDe(g.id);
      var asistencia = asistenciaGrupo(g.id);
      var clases = (Datos.asistencias[g.id] || []).length;

      var filas = alumnos.map(function (a) {
        var seguidas = Datos.faltasSeguidas(a.id);
        var faltas = faltasDe(a.id);
        var sinEntregar = trabajosSinEntregar(a);
        var marcas = '';
        if (seguidas >= 3) marcas += '<span class="marca marca-roja">' + seguidas + ' faltas seguidas</span>';
        if (sinEntregar >= 2) marcas += '<span class="marca marca-ambar">Debe ' + sinEntregar + ' trabajos</span>';
        return '' +
          '<li class="fila-alumno" data-buscar="' + esc(Datos.nombreLista(a).toLowerCase()) + '">' +
          '  <span class="numero-lista">' + a.numero + '</span>' +
          '  <span class="fila-alumno-texto"><strong>' + esc(Datos.nombreLista(a)) + '</strong>' +
          '    <small>' + plural(faltas, 'falta', 'faltas') + ' en ' + clases + ' clases</small>' +
          (marcas ? '<span class="marcas">' + marcas + '</span>' : '') +
          '  </span>' +
          '</li>';
      }).join('');

      return '' +
        '<section class="tarjeta">' +
        '  <dl class="grupo-cifras">' +
        '    <div><dt>Alumnos</dt><dd>' + alumnos.length + '</dd></div>' +
        '    <div><dt>Asistencia</dt><dd>' + (asistencia === null ? '—' : asistencia + '\u00a0%') + '</dd></div>' +
        '    <div><dt>Clases</dt><dd>' + clases + '</dd></div>' +
        '  </dl>' +
        '  <div class="clase-acciones">' +
        '    <a class="boton boton-chico" href="#/lista/' + esc(g.id) + '">' + I.lista + 'Pasar lista</a>' +
        '    <a class="boton boton-secundario boton-chico" href="#/captura/' + esc(g.id) + '">Calificar</a>' +
        (Cuaderno.existe('reportes') ? '    <a class="boton boton-secundario boton-chico" href="#/reportes/' + esc(g.id) + '">' + I.libreta + 'Reportes para papás</a>' : '') +
        '  </div>' +
        '</section>' +
        '<label class="buscador">' +
        '  <span class="solo-lector">Buscar alumno</span>' +
        '  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>' +
        '  <input type="search" id="buscar-alumno" placeholder="Buscar alumno" autocomplete="off">' +
        '</label>' +
        '<ul class="lista-alumnos" id="lista-alumnos">' + filas + '</ul>' +
        '<p class="nota" id="sin-resultados" hidden>No hay alumnos con ese nombre.</p>';
    },
    alMostrar: function (contenedor) {
      var campo = contenedor.querySelector('#buscar-alumno');
      if (!campo) return;
      var quitarAcentos = function (t) { return t.normalize('NFD').replace(/[̀-ͯ]/g, ''); };
      campo.addEventListener('input', function () {
        var texto = quitarAcentos(campo.value.trim().toLowerCase());
        var visibles = 0;
        contenedor.querySelectorAll('.fila-alumno').forEach(function (fila) {
          var coincide = quitarAcentos(fila.getAttribute('data-buscar')).indexOf(texto) !== -1;
          fila.hidden = !coincide;
          if (coincide) visibles++;
        });
        contenedor.querySelector('#sin-resultados').hidden = visibles > 0;
      });
    }
  });

  // ---------- Importar desde Excel (simulado) ----------

  var MUESTRA = [
    ['1', 'Aguilar', 'Nava', 'Fernanda'],
    ['2', 'Castro', 'Ríos', 'Emiliano'],
    ['3', 'Domínguez', 'Peña', 'Valeria'],
    ['4', 'Estrada', 'Luna', 'Josué'],
    ['5', 'Figueroa', 'Solís', 'Itzel']
  ];

  function tablaMuestra() {
    return '' +
      '<div class="tabla-desplazable"><table class="tabla">' +
      '  <thead><tr><th>N.°</th><th>Ap. paterno</th><th>Ap. materno</th><th>Nombre(s)</th></tr></thead>' +
      '  <tbody>' + MUESTRA.map(function (f) {
        return '<tr>' + f.map(function (c) { return '<td>' + esc(c) + '</td>'; }).join('') + '</tr>';
      }).join('') +
      '  <tr class="fila-mas"><td colspan="4">… y 25 alumnos más</td></tr>' +
      '  </tbody></table></div>';
  }

  var PASOS = {
    1: function () {
      return '' +
        '<section class="tarjeta">' +
        '  <h2>1. Elige tu archivo</h2>' +
        '  <p>Sirve la lista en Excel que te da control escolar (.xlsx o .xls). La app busca sola las columnas de número, apellidos y nombre.</p>' +
        '  <div class="hoja-ejemplo" aria-hidden="true">' +
        '    <div class="hoja-barra">lista_grupo.xlsx</div>' +
        '    <div class="hoja-celdas">' +
        '      <span class="cab">A</span><span class="cab">B</span><span class="cab">C</span><span class="cab">D</span>' +
        '      <span>N.°</span><span>Ap. paterno</span><span>Ap. materno</span><span>Nombre(s)</span>' +
        '      <span>1</span><span>Aguilar</span><span>Nava</span><span>Fernanda</span>' +
        '      <span>2</span><span>Castro</span><span>Ríos</span><span>Emiliano</span>' +
        '    </div>' +
        '  </div>' +
        '  <button type="button" class="boton boton-bloque" data-paso="2">Elegir archivo de ejemplo</button>' +
        '  <p class="nota">En esta demostración no se sube ningún archivo: usamos una lista inventada.</p>' +
        '</section>';
    },
    2: function () {
      return '' +
        '<section class="tarjeta">' +
        '  <h2>2. Revisa que esté bien</h2>' +
        '  <p class="resultado-ok">' + I.lista + '<span>Encontramos <strong>30 alumnos</strong> en <em>lista_grupo.xlsx</em>.</span></p>' +
        tablaMuestra() +
        '  <label class="campo">' +
        '    <span>¿A qué grupo los agregamos?</span>' +
        '    <select id="grupo-destino">' +
        '      <option value="nuevo">Grupo nuevo: 1° B</option>' +
        Datos.grupos.map(function (g) { return '<option value="' + esc(g.id) + '">' + esc(g.nombre) + ' (reemplazar lista)</option>'; }).join('') +
        '    </select>' +
        '  </label>' +
        '  <div class="clase-acciones">' +
        '    <button type="button" class="boton" data-paso="3">Importar 30 alumnos</button>' +
        '    <button type="button" class="boton boton-secundario" data-paso="1">Elegir otro archivo</button>' +
        '  </div>' +
        '</section>';
    },
    3: function (destino) {
      return '' +
        '<section class="tarjeta tarjeta-vacia">' +
        '  <svg class="ilustracion ilustracion-ok" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="24"/><path d="M21 33l7 7 15-16" class="acento-trazo"/></svg>' +
        '  <h2>¡Listo!</h2>' +
        '  <p>Así de rápido quedarían tus 30 alumnos en <strong>' + esc(destino) + '</strong>. ' +
        '  En la versión real se guardan en tu celular y puedes pasar lista de inmediato.</p>' +
        '  <p class="nota">(Demostración: la lista de ejemplo no se agregó de verdad.)</p>' +
        '  <p class="nota">¿Quieres probar con tu lista real? <a href="#/mi-importar">Importa tu archivo</a>: se guarda solo en este dispositivo.</p>' +
        '  <a class="boton" href="#/grupos">Volver a Mis grupos</a>' +
        '</section>';
    }
  };

  Cuaderno.registrar('importar', {
    titulo: 'Importar desde Excel',
    seccion: 'grupos',
    regresar: 'grupos',
    render: function () {
      return '<ol class="pasos-progreso" aria-label="Pasos"><li class="activo">Archivo</li><li>Revisar</li><li>Listo</li></ol>' +
        '<div id="paso-importar">' + PASOS[1]() + '</div>';
    },
    alMostrar: function (contenedor) {
      var caja = contenedor.querySelector('#paso-importar');
      var marcas = contenedor.querySelectorAll('.pasos-progreso li');
      contenedor.addEventListener('click', function (e) {
        var boton = e.target.closest('[data-paso]');
        if (!boton) return;
        var paso = Number(boton.getAttribute('data-paso'));
        var destino = '';
        if (paso === 3) {
          var sel = contenedor.querySelector('#grupo-destino');
          destino = sel.options[sel.selectedIndex].text.replace(' (reemplazar lista)', '').replace('Grupo nuevo: ', '');
        }
        caja.innerHTML = PASOS[paso](destino);
        marcas.forEach(function (li, i) {
          li.classList.toggle('activo', i === paso - 1);
          li.classList.toggle('hecho', i < paso - 1);
        });
        window.scrollTo(0, 0);
        var titulo = caja.querySelector('h2');
        if (titulo) { titulo.setAttribute('tabindex', '-1'); titulo.focus(); }
      });
    }
  });
})();
