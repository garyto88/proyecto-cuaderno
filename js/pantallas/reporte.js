/*
 * Reporte para papás (P20): resumen por alumno en PDF y en texto para WhatsApp.
 *
 * Rutas (grupos reales, datos guardados en el dispositivo):
 *   #/mi-reportes/<grupoId>                 lista del grupo, firma y PDF de todo el grupo
 *   #/mi-reporte/<grupoId>/<alumnoId>       reporte de un alumno
 * Rutas (demostración, datos inventados):
 *   #/reportes[/<grupoId>]                  igual, con los grupos de ejemplo
 *   #/reporte/<grupoId>/<alumnoId>
 *
 * Con grupos reales hay asistencia y observación (todavía no hay calificaciones reales).
 * En la demostración además salen la calificación parcial y los trabajos sin entregar.
 * El texto y el PDF los arma js/reporte.js a partir de una "ficha".
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  var FRASES = [
    'Participa con entusiasmo en clase.',
    'Trabaja bien en equipo y respeta a sus compañeros.',
    'Ha mejorado en las últimas semanas.',
    'Es importante que entregue sus trabajos a tiempo.',
    'Le recomiendo repasar en casa lo visto en clase.',
    'Necesita traer su material completo a las prácticas.'
  ];

  // ---------- Fuentes de datos ----------

  var observacionesDemo = {}; // en la demostración, solo en memoria

  var FUENTES = {
    real: {
      ruta: 'mi-reporte', rutaGrupo: 'mi-reportes', real: true,
      grupo: function (id) { var g = Almacen.grupo(id); return g ? { id: g.id, nombre: g.nombre, asignatura: g.asignatura || 'la asignatura' } : null; },
      alumnos: function (gid) { return Almacen.alumnosDe(gid).map(function (a) { return { id: a.id, numero: a.numero, nombre: a.nombre }; }); },
      observacion: function (aid) { return Almacen.observacion(aid); },
      ponerObservacion: function (aid, t) { return Almacen.ponerObservacion(aid, t); },
      ajustes: function () { return Almacen.ajustes(); },
      volver: function (gid) { return 'mi-grupo/' + gid; },
      ficha: function (g, a) {
        var h = Almacen.historialAlumno(a.id);
        var aj = Almacen.ajustes();
        return {
          escuela: aj.escuela, docente: aj.docente, asignatura: g.asignatura, grupo: g.nombre, periodo: '',
          alumno: a.nombre, llamado: a.nombre, fecha: Almacen.hoy(),
          asistencia: { clases: h.clases, F: h.F, R: h.R, J: h.J, porcentaje: h.porcentaje },
          calificacion: null, sinEntregar: null,
          observacion: Almacen.observacion(a.id), demostracion: false
        };
      }
    },
    demo: {
      ruta: 'reporte', rutaGrupo: 'reportes', real: false,
      grupo: function (id) { var g = Datos.grupo(id); return g ? { id: g.id, nombre: g.nombre, asignatura: Datos.asignatura } : null; },
      alumnos: function (gid) { return Datos.alumnosDe(gid).map(function (a) { return { id: a.id, numero: a.numero, nombre: Datos.nombreLista(a) }; }); },
      observacion: function (aid) { return observacionesDemo[aid] || ''; },
      ponerObservacion: function (aid, t) {
        var limpio = String(t || '').trim().slice(0, 500);
        if (limpio) observacionesDemo[aid] = limpio; else delete observacionesDemo[aid];
        return { ok: true, guardado: true };
      },
      ajustes: function () { return { docente: Datos.docente.nombre, escuela: Datos.escuela.nombre }; },
      volver: function (gid) { return 'grupo/' + gid; },
      ficha: function (g, a) {
        var alumno = Datos.alumno(a.id);
        var lista = Datos.asistenciasDe(a.id).filter(function (x) { return x.valor; });
        var c = { A: 0, F: 0, R: 0, J: 0 };
        lista.forEach(function (x) { c[x.valor]++; });
        var res = Calculos.alumno(a.id);
        var sinEntregar = Datos.actividadesDe(g.id).filter(function (act) {
          return act.calificada && Datos.calificaciones[act.id] && Datos.calificaciones[act.id][a.id] === null;
        }).map(function (act) { return act.nombre.split(':')[0]; });
        return {
          escuela: Datos.escuela.nombre, docente: Datos.docente.nombre, asignatura: Datos.asignatura, grupo: g.nombre,
          periodo: Datos.trimestre.nombre, alumno: Datos.nombreLista(alumno), llamado: alumno.nombres, fecha: Datos.fechaISO(new Date()),
          asistencia: { clases: lista.length, F: c.F, R: c.R, J: c.J, porcentaje: lista.length ? Math.round(100 * (lista.length - c.F) / lista.length) : null },
          calificacion: res.promedio === null ? null : { promedio: res.promedio, boleta: res.boleta },
          sinEntregar: sinEntregar,
          observacion: observacionesDemo[a.id] || '', demostracion: true
        };
      }
    }
  };

  function noEncontrado(fuente, texto) {
    return '<section class="tarjeta tarjeta-vacia"><h2>' + esc(texto) + '</h2>' +
      '<a class="boton" href="#/' + (fuente.real ? 'mis-grupos' : 'grupos') + '">Ver mis grupos</a></section>';
  }

  /** Descarga el PDF de una o varias fichas. */
  function descargarPDF(boton, fichas, nombre) {
    if (boton.disabled) return;
    var original = boton.innerHTML;
    boton.disabled = true;
    boton.textContent = 'Preparando el PDF…';
    Reporte.cargarJsPDF().then(function (JsPDF) {
      Reporte.pdf(JsPDF, fichas).save(nombre);
      Cuaderno.aviso('Listo: se descargó ' + nombre + '.', 4500);
    }).catch(function (e) {
      console.warn('PDF:', e);
      Cuaderno.aviso('No se pudo preparar el PDF. La primera vez se necesita internet; revisa tu conexión e intenta de nuevo.', 6000);
    }).then(function () {
      boton.disabled = false;
      boton.innerHTML = original;
    });
  }

  // ---------- Reporte de un alumno ----------

  function vistaPrevia(f) {
    var a = f.asistencia;
    var tonoA = !a || !a.clases ? '' : (a.porcentaje >= 90 ? 'asis-texto-alto' : (a.porcentaje >= 80 ? 'asis-texto-medio' : 'asis-texto-bajo'));
    return '' +
      '<dl class="datos-reporte">' +
      (a ? '<div><dt>Asistencia</dt><dd class="' + tonoA + '">' + (a.clases ? '<strong>' + a.porcentaje + ' %</strong><small>' + esc(Reporte.textoAsistencia(a).replace(/^\d+ % \(|\)$/g, '')) + '</small>' : '<small>Todavía no hay registros</small>') + '</dd></div>' : '') +
      (f.calificacion ? '<div><dt>Calificación parcial</dt><dd><strong>' + f.calificacion.promedio.toFixed(1) + '</strong></dd></div>' : '') +
      (f.sinEntregar ? '<div><dt>Trabajos sin entregar</dt><dd>' + (f.sinEntregar.length
        ? '<strong>' + f.sinEntregar.length + '</strong><small>' + esc(f.sinEntregar.join(', ')) + '</small>'
        : '<strong>0</strong><small>¡Entregó todo!</small>') + '</dd></div>' : '') +
      '</dl>';
  }

  function registrarAlumno(fuente) {
    Cuaderno.registrar(fuente.ruta, {
      titulo: 'Reporte para la familia',
      seccion: fuente.real ? 'grupos' : 'evaluar',
      regresar: function (p) { return fuente.rutaGrupo + '/' + p[0]; },
      datosReales: fuente.real,
      render: function (p) {
        var g = fuente.grupo(p[0]);
        var alumnos = g ? fuente.alumnos(g.id) : [];
        var i = alumnos.map(function (a) { return a.id; }).indexOf(p[1]);
        if (!g || i === -1) return noEncontrado(fuente, 'No encontramos a ese alumno');
        var a = alumnos[i];
        var f = fuente.ficha(g, a);
        var ant = alumnos[i - 1], sig = alumnos[i + 1];
        var aj = fuente.ajustes();
        return '' +
          '<nav class="navegar-alumnos" aria-label="Otros alumnos">' +
          (ant ? '<a class="boton boton-secundario boton-chico" href="#/' + fuente.ruta + '/' + esc(g.id) + '/' + esc(ant.id) + '" aria-label="Alumno anterior">‹ Anterior</a>' : '<span></span>') +
          '<span class="navegar-posicion">' + (i + 1) + ' de ' + alumnos.length + '</span>' +
          (sig ? '<a class="boton boton-secundario boton-chico" href="#/' + fuente.ruta + '/' + esc(g.id) + '/' + esc(sig.id) + '" aria-label="Alumno siguiente">Siguiente ›</a>' : '<span></span>') +
          '</nav>' +
          (fuente.real ? '' : '<p class="aviso-sin-internet aviso-demo">' + I.info + '<span><strong>Demostración:</strong> alumno inventado. La observación no se guarda al recargar.</span></p>') +
          '<section class="tarjeta">' +
          '  <p class="saludo-fecha">Grupo ' + esc(g.nombre) + ' · N.° ' + a.numero + '</p>' +
          '  <h2 class="nombre-historial">' + esc(a.nombre) + '</h2>' +
          vistaPrevia(f) +
          (fuente.real ? '<p class="nota">Las calificaciones de tus grupos reales todavía no se capturan en la app; por eso el reporte solo lleva asistencia y tu observación.</p>' : '') +
          '</section>' +
          '<section class="tarjeta">' +
          '  <label class="campo campo-observacion"><span>Observación para la familia <small class="opcional">(opcional)</small></span>' +
          '    <textarea id="observacion" rows="4" maxlength="500" placeholder="Ejemplo: Participa con entusiasmo. Le recomiendo repasar en casa los temas de la semana.">' + esc(f.observacion) + '</textarea>' +
          '    <small class="ayuda-campo"><span id="cuenta-observacion">' + f.observacion.length + '</span>/500 · <span id="estado-observacion">' + (fuente.real ? 'Se guarda sola en este dispositivo.' : 'En la demostración no se guarda.') + '</span></small>' +
          '  </label>' +
          '  <p class="nota">Frases para empezar (toca para agregar):</p>' +
          '  <div class="frases">' + FRASES.map(function (t, k) { return '<button type="button" class="chip chip-frase" data-frase="' + k + '">' + esc(t) + '</button>'; }).join('') + '</div>' +
          '</section>' +
          '<section class="tarjeta">' +
          '  <h2>Mensaje para WhatsApp</h2>' +
          '  <label class="campo"><span class="solo-lector">Mensaje</span><textarea id="mensaje" rows="11" readonly>' + esc(Reporte.texto(f)) + '</textarea></label>' +
          '  <div class="dialogo-acciones">' +
          '    <button type="button" class="boton" id="copiar-mensaje">Copiar mensaje</button>' +
          '    <a class="boton boton-secundario" id="abrir-whatsapp" href="https://wa.me/?text=' + encodeURIComponent(Reporte.texto(f)) + '" target="_blank" rel="noopener">Abrir WhatsApp</a>' +
          '  </div>' +
          '  <p class="nota">WhatsApp te deja elegir a quién mandarlo. Revisa el mensaje antes de enviarlo.</p>' +
          (fuente.real && !aj.docente ? '<p class="nota">¿Quieres firmar con tu nombre? Escríbelo en <a href="#/' + fuente.rutaGrupo + '/' + esc(g.id) + '">Reportes del grupo</a>.</p>' : '') +
          '</section>' +
          '<section class="tarjeta">' +
          '  <h2>PDF para imprimir</h2>' +
          '  <p>Una hoja con el resumen, tu observación y espacio para firmas.</p>' +
          '  <div class="dialogo-acciones">' +
          '    <button type="button" class="boton" id="pdf-alumno">' + I.descarga + 'Descargar PDF</button>' +
          '    <a class="boton boton-secundario" href="#/' + fuente.rutaGrupo + '/' + esc(g.id) + '">PDF de todo el grupo</a>' +
          '  </div>' +
          '</section>';
      },
      alMostrar: function (contenedor, p) {
        var g = fuente.grupo(p[0]);
        var area = contenedor.querySelector('#observacion');
        if (!g || !area) return;
        var a = fuente.alumnos(g.id).filter(function (x) { return x.id === p[1]; })[0];
        var mensaje = contenedor.querySelector('#mensaje');
        var whatsapp = contenedor.querySelector('#abrir-whatsapp');
        var estado = contenedor.querySelector('#estado-observacion');
        var temporizador = null;

        function refrescar() {
          var t = Reporte.texto(fuente.ficha(g, a));
          mensaje.value = t;
          whatsapp.href = 'https://wa.me/?text=' + encodeURIComponent(t);
        }
        function guardar() {
          clearTimeout(temporizador);
          var r = fuente.ponerObservacion(a.id, area.value);
          if (!r.ok) { estado.textContent = r.error; return; }
          if (fuente.real) estado.textContent = r.guardado ? '✓ Guardada en este dispositivo.' : 'No se pudo guardar en este dispositivo.';
          refrescar();
        }
        area.addEventListener('input', function () {
          contenedor.querySelector('#cuenta-observacion').textContent = area.value.length;
          clearTimeout(temporizador);
          temporizador = setTimeout(guardar, 400);
        });
        area.addEventListener('blur', guardar);
        window.addEventListener('hashchange', function salir() { window.removeEventListener('hashchange', salir); if (temporizador) guardar(); });

        contenedor.querySelector('.frases').addEventListener('click', function (e) {
          var b = e.target.closest('[data-frase]');
          if (!b) return;
          var frase = FRASES[Number(b.getAttribute('data-frase'))];
          if (area.value.indexOf(frase) !== -1) return;
          var nuevo = (area.value.trim() ? area.value.trim() + ' ' : '') + frase;
          if (nuevo.length > 500) { Cuaderno.aviso('La observación ya está muy larga.'); return; }
          area.value = nuevo;
          contenedor.querySelector('#cuenta-observacion').textContent = area.value.length;
          guardar();
        });

        contenedor.querySelector('#copiar-mensaje').addEventListener('click', function () {
          guardar();
          Reporte.copiar(mensaje.value, mensaje).then(function (ok) {
            Cuaderno.aviso(ok ? 'Mensaje copiado. Pégalo en WhatsApp.' : 'No se pudo copiar: mantén presionado el texto para copiarlo.', 4000);
          });
        });
        whatsapp.addEventListener('click', guardar);
        contenedor.querySelector('#pdf-alumno').addEventListener('click', function () {
          guardar();
          descargarPDF(this, [fuente.ficha(g, a)], Reporte.nombreArchivo(['reporte', g.nombre, a.nombre]));
        });
      }
    });
  }

  // ---------- Reportes de un grupo ----------

  function registrarGrupo(fuente) {
    Cuaderno.registrar(fuente.rutaGrupo, {
      titulo: function (p) {
        var g = p[0] ? fuente.grupo(p[0]) : null;
        return g ? 'Reportes ' + g.nombre : 'Reportes para papás';
      },
      seccion: fuente.real ? 'grupos' : 'evaluar',
      regresar: function (p) { return fuente.real ? fuente.volver(p[0]) : 'evaluar'; },
      datosReales: fuente.real,
      render: function (p) {
        var gid = p[0] || (!fuente.real ? Datos.grupos[0].id : null);
        var g = gid ? fuente.grupo(gid) : null;
        if (!g) return noEncontrado(fuente, 'No encontramos ese grupo');
        var alumnos = fuente.alumnos(g.id);
        var aj = fuente.ajustes();
        var selector = fuente.real ? '' :
          '<div class="selector-grupos" role="group" aria-label="Grupo">' + Datos.grupos.map(function (x) {
            return '<a class="selector-grupo' + (x.id === g.id ? ' activo' : '') + '" style="--color-grupo:' + esc(x.color) + '" href="#/reportes/' + esc(x.id) + '"' + (x.id === g.id ? ' aria-current="page"' : '') + '>' + esc(x.nombre) + '</a>';
          }).join('') + '</div>';
        if (!alumnos.length) {
          return selector + '<section class="tarjeta tarjeta-vacia"><h2>Este grupo no tiene alumnos</h2>' +
            '<a class="boton" href="#/mi-agregar/' + esc(g.id) + '">Agregar alumnos</a></section>';
        }
        var filas = alumnos.map(function (a) {
          var f = fuente.ficha(g, a);
          var pct = f.asistencia && f.asistencia.clases ? f.asistencia.porcentaje + ' %' : '—';
          return '<li class="fila-alumno fila-mi-alumno"><a href="#/' + fuente.ruta + '/' + esc(g.id) + '/' + esc(a.id) + '">' +
            '<span class="numero-lista">' + a.numero + '</span>' +
            '<span class="fila-alumno-texto"><strong>' + esc(a.nombre) + '</strong>' +
            '<small>Asistencia ' + pct + (f.calificacion ? ' · Parcial ' + f.calificacion.promedio.toFixed(1) : '') + (f.sinEntregar && f.sinEntregar.length ? ' · Debe ' + f.sinEntregar.length : '') + '</small>' +
            (f.observacion ? '<span class="marcas"><span class="marca marca-verde">✓ Con observación</span></span>' : '') +
            '</span>' +
            '<svg class="opcion-flecha icono-editar" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg></a></li>';
        }).join('');
        var conObs = alumnos.filter(function (a) { return fuente.observacion(a.id); }).length;
        return '' +
          selector +
          (fuente.real ? '' : '<p class="aviso-sin-internet aviso-demo">' + I.info + '<span><strong>Demostración:</strong> alumnos y calificaciones inventados.</span></p>') +
          '<p class="intro">Un resumen por alumno para mandarlo por WhatsApp o imprimirlo para la junta de padres. Toca un nombre para escribir tu observación.</p>' +
          (fuente.real
            ? '<details class="tarjeta mas-opciones"' + (aj.docente ? '' : ' open') + '><summary>Firma de tus reportes</summary>' +
              '  <label class="campo"><span>Tu nombre <small class="opcional">(opcional)</small></span><input type="text" id="aj-docente" maxlength="60" autocomplete="name" placeholder="Ejemplo: Profr. Juan Pérez" value="' + esc(aj.docente) + '"></label>' +
              '  <label class="campo"><span>Escuela <small class="opcional">(opcional)</small></span><input type="text" id="aj-escuela" maxlength="80" autocomplete="organization" placeholder="Ejemplo: Secundaria Técnica 00" value="' + esc(aj.escuela) + '"></label>' +
              '  <p class="nota" id="estado-ajustes">Se guardan en este dispositivo y aparecen en el mensaje y el PDF.</p>' +
              '</details>'
            : '') +
          '<section class="tarjeta">' +
          '  <h2>PDF de todo el grupo</h2>' +
          '  <p>' + plural(alumnos.length, 'hoja', 'hojas') + ', una por alumno' + (conObs ? ' (' + plural(conObs, 'tiene', 'tienen') + ' observación)' : '') + '. Lista para imprimir.</p>' +
          '  <button type="button" class="boton boton-bloque" id="pdf-grupo">' + I.descarga + 'Descargar PDF del grupo</button>' +
          '</section>' +
          '<ul class="lista-alumnos">' + filas + '</ul>';
      },
      alMostrar: function (contenedor, p) {
        var gid = p[0] || (!fuente.real ? Datos.grupos[0].id : null);
        var g = gid ? fuente.grupo(gid) : null;
        var boton = contenedor.querySelector('#pdf-grupo');
        if (!g || !boton) return;
        boton.addEventListener('click', function () {
          var fichas = fuente.alumnos(g.id).map(function (a) { return fuente.ficha(g, a); });
          descargarPDF(boton, fichas, Reporte.nombreArchivo(['reportes', g.nombre, fichas[0].fecha]));
        });
        if (fuente.real) {
          var estado = contenedor.querySelector('#estado-ajustes');
          ['docente', 'escuela'].forEach(function (k) {
            var campo = contenedor.querySelector('#aj-' + k);
            campo.addEventListener('change', function () {
              var cambio = {}; cambio[k] = campo.value;
              var r = Almacen.ponerAjustes(cambio);
              estado.textContent = r.guardado ? '✓ Guardado.' : 'No se pudo guardar en este dispositivo.';
            });
          });
        }
      }
    });
  }

  registrarAlumno(FUENTES.real);
  registrarGrupo(FUENTES.real);
  registrarAlumno(FUENTES.demo);
  registrarGrupo(FUENTES.demo);

  window.CuadernoReporte = { fichaDemo: FUENTES.demo.ficha, fichaReal: FUENTES.real.ficha };
})();
