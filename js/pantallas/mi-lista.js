/*
 * Pase de lista REAL (fase 2, P18): con los grupos propios, guardado por fecha en este dispositivo.
 * Funciona sin internet: todo se guarda en el navegador (js/almacen.js) y el service worker
 * guarda la app para abrirla sin señal.
 *
 * Rutas:
 *   #/mi-lista/<grupoId>                         lista de hoy
 *   #/mi-lista/<grupoId>/<AAAA-MM-DD>            lista de otro día (para ponerse al corriente o corregir)
 *   #/mi-lista-resumen/<grupoId>/<AAAA-MM-DD>    resumen del día
 *   #/mi-historial/<grupoId>                     asistencia del grupo: por alumno y por día
 *   #/mi-historial-alumno/<grupoId>/<alumnoId>   historial de un alumno
 *
 * Cada toque se guarda solo (si el celular se apaga, no se pierde la lista).
 * Porcentaje de asistencia = (asistencias + retardos + justificadas) / clases: la falta justificada no lo baja.
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;
  var TIPOS = ['A', 'F', 'R', 'J'];
  var NOMBRES = { A: 'Asistencia', F: 'Falta', R: 'Retardo', J: 'Justificada' };
  var PLURALES = { A: 'Asistencias', F: 'Faltas', R: 'Retardos', J: 'Justificadas' };

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
  function mayuscula(t) { return t.charAt(0).toUpperCase() + t.slice(1); }

  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
  function fechaLarga(iso, conAnio) {
    var p = iso.split('-').map(Number);
    var f = new Date(p[0], p[1] - 1, p[2]);
    return DIAS[f.getDay()] + ' ' + p[2] + ' de ' + MESES[p[1] - 1] + (conAnio ? ' de ' + p[0] : '');
  }
  function fechaCorta(iso) {
    var p = iso.split('-').map(Number);
    var f = new Date(p[0], p[1] - 1, p[2]);
    return DIAS[f.getDay()].slice(0, 3) + ' ' + p[2] + ' ' + MESES[p[1] - 1].slice(0, 3);
  }
  function textoDia(iso) {
    var hoy = Almacen.hoy();
    if (iso === hoy) return 'Hoy, ' + fechaLarga(iso);
    return mayuscula(fechaLarga(iso, iso.slice(0, 4) !== hoy.slice(0, 4)));
  }

  function tono(porcentaje) {
    if (porcentaje === null) return 'ne';
    if (porcentaje < 80) return 'bajo';
    if (porcentaje < 90) return 'medio';
    return 'alto';
  }

  function noEncontrado(texto) { return Cuaderno.misGrupos.noEncontrado(texto); }

  function contar(marcas, alumnos) {
    var c = { A: 0, F: 0, R: 0, J: 0, total: 0 };
    alumnos.forEach(function (a) {
      var v = marcas[a.id];
      if (v) { c[v]++; c.total++; }
    });
    return c;
  }

  /** Faltas seguidas del alumno ANTES de esa fecha (para avisar mientras se pasa lista). */
  function faltasSeguidasAntes(historial, fecha) {
    var n = 0;
    // registros viene del más reciente al más antiguo
    for (var i = 0; i < historial.registros.length; i++) {
      var r = historial.registros[i];
      if (r.fecha >= fecha) continue;
      if (r.valor !== 'F') break;
      n++;
    }
    return n;
  }

  // ---------- Pase de lista ----------

  Cuaderno.registrar('mi-lista', {
    titulo: function (p) {
      var g = Almacen.grupo(p[0]);
      return g ? 'Lista ' + g.nombre : 'Pase de lista';
    },
    seccion: 'grupos',
    regresar: function (p) { return 'mi-grupo/' + p[0]; },
    datosReales: true,
    render: function (p) {
      var g = Almacen.grupo(p[0]);
      if (!g) return noEncontrado('No encontramos ese grupo');
      var alumnos = Almacen.alumnosDe(g.id);
      if (!alumnos.length) {
        return '<section class="tarjeta tarjeta-vacia"><h2>Este grupo no tiene alumnos</h2>' +
          '<p>Agrega a tus alumnos para poder pasar lista.</p>' +
          '<a class="boton" href="#/mi-agregar/' + esc(g.id) + '">Agregar alumnos</a></section>';
      }
      var hoy = Almacen.hoy();
      var fecha = p[1] || hoy;
      if (!Almacen.esFecha(fecha)) {
        return '<section class="tarjeta tarjeta-vacia"><h2>Esa fecha no es válida</h2>' +
          '<a class="boton" href="#/mi-lista/' + esc(g.id) + '">Pasar lista de hoy</a></section>';
      }
      if (fecha > hoy) {
        return '<section class="tarjeta tarjeta-vacia"><h2>Ese día todavía no llega</h2>' +
          '<p>Solo se puede pasar lista de hoy o de días anteriores.</p>' +
          '<a class="boton" href="#/mi-lista/' + esc(g.id) + '">Pasar lista de hoy</a></section>';
      }
      var previo = Almacen.lista(g.id, fecha);

      var filas = alumnos.map(function (a) {
        var valor = previo && previo[a.id] ? previo[a.id] : 'A';
        var seguidas = faltasSeguidasAntes(Almacen.historialAlumno(a.id), fecha);
        var nuevo = previo && !previo[a.id];
        return '' +
          '<li class="fila-lista estado-' + valor + '" data-alumno="' + esc(a.id) + '">' +
          '  <div class="fila-lista-nombre">' +
          '    <span class="numero-lista">' + a.numero + '</span>' +
          '    <span><strong id="nom-' + esc(a.id) + '">' + esc(a.nombre) + '</strong>' +
          (seguidas >= 3 ? '<span class="marca marca-roja">Trae ' + seguidas + ' faltas seguidas</span>' : '') +
          (nuevo ? '<span class="marca marca-azul">No estaba en la lista guardada</span>' : '') +
          '    </span>' +
          '  </div>' +
          '  <div class="opciones-asistencia" role="radiogroup" aria-labelledby="nom-' + esc(a.id) + '">' +
          TIPOS.map(function (t) {
            var idInput = 'as-' + a.id + '-' + t;
            return '<input type="radio" class="solo-lector" name="as-' + esc(a.id) + '" id="' + esc(idInput) + '" value="' + t + '"' +
              (t === valor ? ' checked' : '') + '>' +
              '<label for="' + esc(idInput) + '" class="opcion-' + t + '" title="' + NOMBRES[t] + '">' +
              '<span class="letra" aria-hidden="true">' + t + '</span><span class="palabra">' + NOMBRES[t] + '</span></label>';
          }).join('') +
          '  </div>' +
          '</li>';
      }).join('');

      return '' +
        '<section class="cabecera-lista">' +
        '  <div class="fecha-lista">' +
        '    <p class="saludo-fecha"><strong>' + esc(textoDia(fecha)) + '</strong>' + (g.asignatura ? ' · ' + esc(g.asignatura) : '') + '</p>' +
        '    <label class="cambiar-fecha"><span>Cambiar día</span>' +
        '      <input type="date" id="fecha-lista" value="' + fecha + '" max="' + hoy + '"></label>' +
        '  </div>' +
        '  <p class="estado-guardado" id="estado-guardado" aria-live="polite">' +
        (previo ? '✓ Lista guardada. Lo que cambies se guarda solo.' : 'Lista nueva: todavía no se guarda.') + '</p>' +
        '  <div class="contadores" aria-live="polite">' +
        TIPOS.map(function (t) {
          return '<div class="contador contador-' + t + '"><strong id="cuenta-' + t + '">0</strong><span>' + PLURALES[t] + '</span></div>';
        }).join('') +
        '  </div>' +
        '  <p class="ayuda-lista">Todos empiezan con <strong>A</strong>. Toca <strong>F</strong> falta, <strong>R</strong> retardo o <strong>J</strong> justificada. Cada toque se guarda en este dispositivo, aunque no haya internet.</p>' +
        '</section>' +
        '<ul class="lista-asistencia">' + filas + '</ul>' +
        '<div class="barra-guardar">' +
        '  <button type="button" class="boton boton-secundario" id="todos-asistencia">Todos con A</button>' +
        '  <button type="button" class="boton" id="guardar-lista">Guardar lista</button>' +
        '</div>';
    },
    alMostrar: function (contenedor, p) {
      var g = Almacen.grupo(p[0]);
      if (!g || !contenedor.querySelector('.lista-asistencia')) return;
      var fecha = p[1] || Almacen.hoy();
      var estado = contenedor.querySelector('#estado-guardado');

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
          fila.className = 'fila-lista estado-' + marcas[fila.getAttribute('data-alumno')];
        });
        return marcas;
      }

      function guardar() {
        var r = Almacen.guardarLista(g.id, fecha, actualizar());
        if (!r.ok) { estado.textContent = r.error; estado.className = 'estado-guardado estado-error'; return r; }
        if (r.guardado) {
          estado.textContent = '✓ Guardado en este dispositivo.';
          estado.className = 'estado-guardado estado-ok';
        } else {
          estado.textContent = 'No se pudo guardar en este dispositivo: anota la lista en papel.';
          estado.className = 'estado-guardado estado-error';
        }
        return r;
      }

      contenedor.addEventListener('change', function (e) {
        if (e.target.matches('.opciones-asistencia input')) guardar();
        if (e.target.id === 'fecha-lista') {
          var nueva = e.target.value;
          if (Almacen.esFecha(nueva) && nueva <= Almacen.hoy()) Cuaderno.ir('mi-lista/' + g.id + '/' + nueva);
          else Cuaderno.aviso('Elige hoy o un día anterior.');
        }
      });

      contenedor.querySelector('#todos-asistencia').addEventListener('click', function () {
        contenedor.querySelectorAll('.opciones-asistencia input[value="A"]').forEach(function (r) { r.checked = true; });
        guardar();
        Cuaderno.aviso('Todos quedaron con asistencia.');
      });

      contenedor.querySelector('#guardar-lista').addEventListener('click', function () {
        var r = guardar();
        if (!r.ok) return;
        Cuaderno.misGrupos.avisarGuardado(r, 'Lista de ' + g.nombre + ' guardada.');
        Cuaderno.ir('mi-lista-resumen/' + g.id + '/' + fecha);
      });

      actualizar();
    }
  });

  // ---------- Resumen del día ----------

  Cuaderno.registrar('mi-lista-resumen', {
    titulo: function (p) {
      var g = Almacen.grupo(p[0]);
      return g ? 'Resumen ' + g.nombre : 'Resumen';
    },
    seccion: 'grupos',
    regresar: function (p) { return 'mi-grupo/' + p[0]; },
    datosReales: true,
    render: function (p) {
      var g = Almacen.grupo(p[0]);
      if (!g) return noEncontrado('No encontramos ese grupo');
      var fecha = p[1];
      var marcas = Almacen.esFecha(fecha) ? Almacen.lista(g.id, fecha) : null;
      if (!marcas) {
        return '<section class="tarjeta tarjeta-vacia"><h2>No hay lista de ese día</h2>' +
          '<p>Pasa lista para ver el resumen.</p>' +
          '<a class="boton" href="#/mi-lista/' + esc(g.id) + '">Pasar lista</a></section>';
      }
      var alumnos = Almacen.alumnosDe(g.id).filter(function (a) { return marcas[a.id]; });
      var c = contar(marcas, alumnos);
      var porTipo = { F: [], R: [], J: [] };
      alumnos.forEach(function (a) { if (porTipo[marcas[a.id]]) porTipo[marcas[a.id]].push(a); });
      var vinieron = c.A + c.R;
      var alertas = alumnos.map(function (a) { return { a: a, n: Almacen.historialAlumno(a.id).faltasSeguidas }; })
        .filter(function (x) { return x.n >= 3; });

      function lista(arr, vacio) {
        if (!arr.length) return '<p class="nota">' + esc(vacio) + '</p>';
        return '<ul class="lista-simple">' + arr.map(function (a) { return '<li>' + esc(a.numero + '. ' + a.nombre) + '</li>'; }).join('') + '</ul>';
      }

      return '' +
        '<section class="tarjeta resumen-lista">' +
        '  <p class="saludo-fecha">' + esc(textoDia(fecha)) + '</p>' +
        '  <p class="resumen-principal"><strong>' + vinieron + ' de ' + c.total + '</strong> alumnos vinieron (' + (c.total ? Math.round(100 * vinieron / c.total) : 0) + ' %).</p>' +
        '  <div class="contadores">' +
        TIPOS.map(function (t) {
          return '<div class="contador contador-' + t + '"><strong>' + c[t] + '</strong><span>' + (c[t] === 1 ? NOMBRES[t] : PLURALES[t]) + '</span></div>';
        }).join('') +
        '  </div>' +
        '</section>' +
        (alertas.length
          ? '<article class="aviso aviso-urgente">' +
            '  <div class="aviso-encabezado"><span class="aviso-icono" aria-hidden="true">' + I.alerta + '</span>' +
            '    <h3>' + plural(alertas.length, 'alumno lleva', 'alumnos llevan') + ' 3 faltas seguidas o más</h3></div>' +
            '  <ul class="aviso-detalle">' + alertas.map(function (x) {
              return '<li><a href="#/mi-historial-alumno/' + esc(g.id) + '/' + esc(x.a.id) + '">' + esc(x.a.nombre) + '</a>: ' + x.n + ' faltas seguidas</li>';
            }).join('') + '</ul>' +
            '  <p class="aviso-sugerencia">Conviene avisar a la familia o a orientación.</p>' +
            '</article>'
          : '') +
        '<section class="tarjeta"><h2>Faltaron (' + c.F + ')</h2>' + lista(porTipo.F, 'Nadie faltó. ¡Excelente!') + '</section>' +
        (c.R ? '<section class="tarjeta"><h2>Llegaron tarde (' + c.R + ')</h2>' + lista(porTipo.R, '') + '</section>' : '') +
        (c.J ? '<section class="tarjeta"><h2>Faltas justificadas (' + c.J + ')</h2>' + lista(porTipo.J, '') + '</section>' : '') +
        '<div class="clase-acciones acciones-resumen">' +
        '  <a class="boton" href="#/mi-historial/' + esc(g.id) + '">Ver asistencia del grupo</a>' +
        '  <a class="boton boton-secundario" href="#/mi-lista/' + esc(g.id) + '/' + fecha + '">Corregir esta lista</a>' +
        (Cuaderno.existe('mi-nota') ? '  <a class="boton boton-secundario" href="#/mi-nota/' + esc(g.id) + '/' + fecha + '">' + (Almacen.nota(g.id, fecha) ? 'Ver nota de la clase' : 'Escribir nota de la clase') + '</a>' : '') +
        '</div>' +
        '<section class="tarjeta zona-borrar">' +
        '  <h2>Borrar esta lista</h2>' +
        '  <p>Por si la pasaste en el día equivocado. No se puede deshacer.</p>' +
        '  <button type="button" class="boton boton-peligro-borde boton-bloque" id="borrar-lista">Borrar la lista del ' + esc(fechaLarga(fecha)) + '</button>' +
        '</section>';
    },
    alMostrar: function (contenedor, p) {
      var boton = contenedor.querySelector('#borrar-lista');
      if (!boton) return;
      var g = Almacen.grupo(p[0]);
      boton.addEventListener('click', function () {
        Cuaderno.misGrupos.confirmarEnLinea(boton, {
          pregunta: '¿Borrar la lista de ' + g.nombre + ' del ' + fechaLarga(p[1]) + '?',
          detalle: 'Se quitan esas asistencias y faltas del historial.',
          textoSi: 'Sí, borrar',
          alSi: function () {
            var r = Almacen.borrarLista(g.id, p[1]);
            if (!r.ok) { Cuaderno.aviso(r.error); return; }
            Cuaderno.misGrupos.avisarGuardado(r, 'Se borró la lista del ' + fechaLarga(p[1]) + '.');
            Cuaderno.ir('mi-historial/' + g.id);
          }
        });
      });
    }
  });

  // ---------- Asistencia del grupo ----------

  var ordenHistorial = 'lista';

  Cuaderno.registrar('mi-historial', {
    titulo: function (p) {
      var g = Almacen.grupo(p[0]);
      return g ? 'Asistencia ' + g.nombre : 'Asistencia';
    },
    seccion: 'grupos',
    regresar: function (p) { return 'mi-grupo/' + p[0]; },
    datosReales: true,
    render: function (p) {
      var g = Almacen.grupo(p[0]);
      if (!g) return noEncontrado('No encontramos ese grupo');
      var fechas = Almacen.fechasDeLista(g.id);
      if (!fechas.length) {
        return '<section class="tarjeta tarjeta-vacia"><h2>Todavía no has pasado lista</h2>' +
          '<p>Cuando pases lista, aquí verás las faltas, retardos y el porcentaje de asistencia de cada alumno.</p>' +
          '<a class="boton" href="#/mi-lista/' + esc(g.id) + '">' + I.lista + 'Pasar lista</a></section>';
      }
      var alumnos = Almacen.alumnosDe(g.id).map(function (a) { return { a: a, h: Almacen.historialAlumno(a.id) }; });
      var conDatos = alumnos.filter(function (x) { return x.h.clases; });
      var totalClases = 0, totalPresentes = 0;
      conDatos.forEach(function (x) { totalClases += x.h.clases; totalPresentes += x.h.clases - x.h.F; });
      var promedio = totalClases ? Math.round(100 * totalPresentes / totalClases) : null;
      var seguidas = alumnos.filter(function (x) { return x.h.faltasSeguidas >= 3; }).length;
      var bajo80 = conDatos.filter(function (x) { return x.h.porcentaje < 80; }).length;

      var ordenados = alumnos.slice();
      if (ordenHistorial === 'faltas') {
        ordenados.sort(function (x, y) {
          var px = x.h.porcentaje === null ? 101 : x.h.porcentaje, py = y.h.porcentaje === null ? 101 : y.h.porcentaje;
          return px - py || y.h.F - x.h.F || x.a.numero - y.a.numero;
        });
      }

      var filas = ordenados.map(function (x) {
        var h = x.h;
        return '' +
          '<li class="fila-alumno fila-mi-alumno">' +
          '  <a href="#/mi-historial-alumno/' + esc(g.id) + '/' + esc(x.a.id) + '">' +
          '    <span class="numero-lista">' + x.a.numero + '</span>' +
          '    <span class="fila-alumno-texto"><strong>' + esc(x.a.nombre) + '</strong>' +
          '      <small>' + (h.clases
            ? plural(h.F, 'falta', 'faltas') + ' · ' + plural(h.R, 'retardo', 'retardos') + (h.J ? ' · ' + plural(h.J, 'justificada', 'justificadas') : '')
            : 'Sin registros todavía') + '</small>' +
          (h.faltasSeguidas >= 3 ? '<span class="marcas"><span class="marca marca-roja">' + h.faltasSeguidas + ' faltas seguidas</span></span>' : '') +
          '    </span>' +
          '    <span class="porcentaje-asistencia asis-caja-' + tono(h.porcentaje) + '">' + (h.porcentaje === null ? '—' : h.porcentaje + ' %') + '</span>' +
          '  </a>' +
          '</li>';
      }).join('');

      var dias = fechas.map(function (f) {
        var marcas = Almacen.lista(g.id, f);
        var c = { A: 0, F: 0, R: 0, J: 0 };
        Object.keys(marcas).forEach(function (k) { c[marcas[k]]++; });
        return '<li><a class="fila-dia" href="#/mi-lista-resumen/' + esc(g.id) + '/' + f + '">' +
          '<span class="fila-dia-fecha">' + esc(mayuscula(fechaCorta(f))) + (f === Almacen.hoy() ? ' <small>(hoy)</small>' : '') + '</span>' +
          '<span class="fila-dia-cuentas"><span class="tono-texto-alto">' + (c.A + c.R) + ' vinieron</span> · <span class="' + (c.F ? 'tono-texto-bajo' : '') + '">' + plural(c.F, 'falta', 'faltas') + '</span></span>' +
          '</a></li>';
      });

      return '' +
        '<section class="tarjeta">' +
        '  <dl class="grupo-cifras">' +
        '    <div><dt>Listas</dt><dd>' + fechas.length + '</dd></div>' +
        '    <div><dt>Asistencia</dt><dd>' + (promedio === null ? '—' : promedio + ' %') + '</dd></div>' +
        '    <div><dt>Faltas seguidas</dt><dd class="' + (seguidas ? 'cifra-alerta' : '') + '">' + seguidas + '</dd></div>' +
        '  </dl>' +
        (bajo80 ? '<p class="aviso-chico aviso-chico-ambar">' + plural(bajo80, 'alumno tiene', 'alumnos tienen') + ' menos de 80 % de asistencia.</p>' : '') +
        '  <div class="clase-acciones"><a class="boton boton-chico" href="#/mi-lista/' + esc(g.id) + '">' + I.lista + 'Pasar lista de hoy</a></div>' +
        '</section>' +
        '<div class="encabezado-historial">' +
        '  <h2 class="titulo-seccion">Por alumno</h2>' +
        '  <div class="selector-orden" role="group" aria-label="Ordenar">' +
        '    <button type="button" class="chip' + (ordenHistorial === 'lista' ? ' chip-activo' : '') + '" data-orden="lista" aria-pressed="' + (ordenHistorial === 'lista') + '">N.° de lista</button>' +
        '    <button type="button" class="chip' + (ordenHistorial === 'faltas' ? ' chip-activo' : '') + '" data-orden="faltas" aria-pressed="' + (ordenHistorial === 'faltas') + '">Menor asistencia</button>' +
        '  </div>' +
        '</div>' +
        '<ul class="lista-alumnos" id="historial-alumnos">' + filas + '</ul>' +
        '<p class="nota">El porcentaje cuenta asistencias, retardos y faltas justificadas: <strong>la falta justificada no lo baja</strong>. Solo cuentan los días en que el alumno ya estaba en la lista.</p>' +
        '<h2 class="titulo-seccion">Por día</h2>' +
        '<ul class="lista-dias">' + dias.slice(0, 10).join('') + '</ul>' +
        (dias.length > 10 ? '<details class="mas-dias"><summary>Ver los ' + (dias.length - 10) + ' días anteriores</summary><ul class="lista-dias">' + dias.slice(10).join('') + '</ul></details>' : '') +
        '<label class="campo campo-otro-dia"><span>Pasar o corregir la lista de otro día</span>' +
        '<input type="date" id="otro-dia" max="' + Almacen.hoy() + '"></label>';
    },
    alMostrar: function (contenedor, p) {
      var g = Almacen.grupo(p[0]);
      if (!g) return;
      contenedor.addEventListener('click', function (e) {
        var b = e.target.closest('[data-orden]');
        if (!b) return;
        ordenHistorial = b.getAttribute('data-orden');
        Cuaderno.ir('mi-historial/' + g.id);
      });
      var otro = contenedor.querySelector('#otro-dia');
      if (otro) {
        otro.addEventListener('change', function () {
          if (Almacen.esFecha(otro.value) && otro.value <= Almacen.hoy()) Cuaderno.ir('mi-lista/' + g.id + '/' + otro.value);
        });
      }
    }
  });

  // ---------- Historial de un alumno ----------

  Cuaderno.registrar('mi-historial-alumno', {
    titulo: 'Asistencia',
    seccion: 'grupos',
    regresar: function (p) { return 'mi-historial/' + p[0]; },
    datosReales: true,
    render: function (p) {
      var g = Almacen.grupo(p[0]);
      var a = Almacen.alumno(p[1]);
      if (!g || !a || a.grupoId !== g.id) return noEncontrado('No encontramos a ese alumno');
      var h = Almacen.historialAlumno(a.id);
      var cabecera = '' +
        '<section class="tarjeta">' +
        '  <p class="saludo-fecha">' + esc(g.nombre) + ' · N.° ' + a.numero + '</p>' +
        '  <h2 class="nombre-historial">' + esc(a.nombre) + '</h2>' +
        (h.clases
          ? '  <p class="porcentaje-grande asis-texto-' + tono(h.porcentaje) + '"><strong>' + h.porcentaje + ' %</strong> de asistencia en ' + plural(h.clases, 'clase', 'clases') + '</p>' +
            '  <div class="contadores">' + TIPOS.map(function (t) {
              return '<div class="contador contador-' + t + '"><strong>' + h[t] + '</strong><span>' + (h[t] === 1 ? NOMBRES[t] : PLURALES[t]) + '</span></div>';
            }).join('') + '</div>' +
            (h.faltasSeguidas >= 3 ? '<p class="aviso-chico aviso-chico-rojo">Lleva <strong>' + h.faltasSeguidas + ' faltas seguidas</strong>. Conviene avisar a la familia o a orientación.</p>' : '')
          : '  <p class="nota">Todavía no hay listas con este alumno.</p>') +
        '</section>';
      if (!h.clases) return cabecera + (Cuaderno.existe('mi-reporte') ? '<a class="boton boton-secundario boton-bloque" href="#/mi-reporte/' + esc(g.id) + '/' + esc(a.id) + '">' + I.libreta + 'Reporte para la familia</a>' : '');
      return cabecera +
        '<h2 class="titulo-seccion">Día por día</h2>' +
        '<ul class="lista-dias">' + h.registros.map(function (r) {
          return '<li><a class="fila-dia" href="#/mi-lista/' + esc(g.id) + '/' + r.fecha + '" aria-label="' + esc(mayuscula(fechaLarga(r.fecha)) + ': ' + NOMBRES[r.valor] + '. Tocar para corregir') + '">' +
            '<span class="fila-dia-fecha">' + esc(mayuscula(fechaCorta(r.fecha))) + '</span>' +
            '<span class="marca-asistencia marca-' + r.valor + '">' + NOMBRES[r.valor] + '</span></a></li>';
        }).join('') + '</ul>' +
        '<p class="nota">Toca un día para corregir esa lista.</p>' +
        (Cuaderno.existe('mi-reporte') ? '<a class="boton boton-secundario boton-bloque" href="#/mi-reporte/' + esc(g.id) + '/' + esc(a.id) + '">' + I.libreta + 'Reporte para la familia</a>' : '');
    }
  });

  // Para Mi día y Mis grupos.
  Cuaderno.miLista = { textoDia: textoDia, fechaLarga: fechaLarga };
})();
