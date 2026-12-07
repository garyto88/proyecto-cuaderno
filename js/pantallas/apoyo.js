/*
 * Alumnos que necesitan apoyo (#/apoyo para todos los grupos, #/apoyo/<grupo> para uno).
 *
 * Clasifica a cada alumno en tres niveles con Calculos.nivel() (js/calculos.js), según su
 * promedio del trimestre, asistencia, faltas seguidas y trabajos sin entregar:
 *   - Necesitan apoyo, Nivel esperado y Avanzados.
 * Para cada alumno de apoyo se puede preparar un mensaje para la familia (se copia; no se envía nada).
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;
  var U = Calculos.UMBRALES;

  var NIVELES = [
    {
      id: 'apoyo', titulo: 'Necesitan apoyo', marca: 'marca-roja',
      consejo: 'Platica con cada uno, avisa a su familia u orientación y usa la versión de apoyo de las actividades.',
      vacio: 'Nadie necesita apoyo en este momento. ¡Excelente!'
    },
    {
      id: 'esperado', titulo: 'Nivel esperado', marca: 'marca-azul',
      consejo: 'Van bien. Sigue con las actividades normales y revisa si alguno debe trabajos.',
      vacio: 'No hay alumnos en este nivel.'
    },
    {
      id: 'avanzado', titulo: 'Avanzados', marca: 'marca-verde',
      consejo: 'Dales retos extra o pídeles que ayuden a un compañero como monitores de equipo.',
      vacio: 'Todavía no hay alumnos en este nivel.'
    }
  ];

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  /** Lista de { res, nivel } de los grupos elegidos. */
  function clasificar(grupos) {
    var lista = [];
    grupos.forEach(function (g) {
      Calculos.grupo(g.id).alumnos.forEach(function (res) {
        lista.push({ res: res, nivel: Calculos.nivel(res) });
      });
    });
    return lista;
  }

  function ordenarApoyo(lista) {
    return lista.slice().sort(function (a, b) {
      return (b.nivel.motivos.length - a.nivel.motivos.length) ||
        ((a.res.promedio === null ? 99 : a.res.promedio) - (b.res.promedio === null ? 99 : b.res.promedio)) ||
        (a.res.alumno.id < b.res.alumno.id ? -1 : 1);
    });
  }

  function selector(actual) {
    var opciones = [{ ruta: 'apoyo', nombre: 'Todos', color: '#1F4E79', activo: !actual }].concat(Datos.grupos.map(function (g) {
      return { ruta: 'apoyo/' + g.id, nombre: g.nombre, color: g.color, activo: actual === g.id };
    }));
    return '<nav class="selector-grupos selector-cuatro" aria-label="Elegir grupo">' + opciones.map(function (o) {
      return '<a href="#/' + esc(o.ruta) + '" class="selector-grupo' + (o.activo ? ' activo' : '') + '"' +
        (o.activo ? ' aria-current="page"' : '') + ' style="--color-grupo:' + esc(o.color) + '">' + esc(o.nombre) + '</a>';
    }).join('') + '</nav>';
  }

  function htmlAlumno(item, def, conGrupo) {
    var a = item.res.alumno;
    var g = Datos.grupo(a.grupoId);
    return '' +
      '<li class="fila-apoyo">' +
      '  <div class="fila-apoyo-cabeza">' +
      (conGrupo
        ? '<span class="grupo-insignia grupo-insignia-mini" style="--color-grupo:' + esc(g.color) + '">' + esc(g.nombre) + '</span>'
        : '<span class="numero-lista">' + a.numero + '</span>') +
      '    <div class="fila-apoyo-texto"><strong>' + esc(Datos.nombreLista(a)) + '</strong>' +
      '      <span class="marcas">' + item.nivel.motivos.map(function (m) {
        return '<span class="marca ' + def.marca + '">' + esc(m) + '</span>';
      }).join('') + '</span>' +
      '    </div>' +
      '  </div>' +
      (def.id === 'apoyo' ? '' +
        '  <div class="clase-acciones fila-apoyo-acciones">' +
        '    <button type="button" class="boton boton-chico" data-mensaje="' + esc(a.id) + '">Avisar a la familia</button>' +
        '    <a class="boton boton-secundario boton-chico" href="#/trimestre/' + esc(g.id) + '">Calificaciones</a>' +
        '  </div>' : '') +
      '</li>';
  }

  function htmlNivel(def, items, conGrupo) {
    var lista = def.id === 'apoyo' ? ordenarApoyo(items) : items;
    return '' +
      '<details class="tarjeta seccion-nivel" id="nivel-' + def.id + '"' + (def.id === 'esperado' ? '' : ' open') + '>' +
      '  <summary><span class="nivel-titulo">' + esc(def.titulo) + '</span><span class="nivel-cuenta">' + items.length + '</span></summary>' +
      '  <p class="nivel-consejo">' + esc(def.consejo) +
      (def.id !== 'esperado' ? ' <a href="#/planeacion/vista/niveles/' + def.id + '">Ver un ejemplo de actividad en versión ' + (def.id === 'apoyo' ? 'de apoyo' : 'avanzada') + '</a>' : '') + '</p>' +
      (lista.length
        ? '<ul class="lista-apoyo">' + lista.map(function (it) { return htmlAlumno(it, def, conGrupo); }).join('') + '</ul>'
        : '<p class="nota">' + esc(def.vacio) + '</p>') +
      '</details>';
  }

  function htmlComoSeDecide() {
    return '<details class="tarjeta como-se-calcula"><summary>¿Cómo se decide el nivel?</summary>' +
      '<p>Se usa la <a href="#/trimestre">calificación del trimestre</a> y la asistencia de cada alumno:</p>' +
      '<ul class="lista-simple">' +
      '<li><strong>Necesita apoyo</strong> si tiene al menos uno de estos: promedio menor que ' + U.apoyoPromedio +
      ', asistencia menor que ' + U.apoyoAsistencia + ' %, ' + U.apoyoFaltasSeguidas + ' faltas seguidas o más, o debe ' +
      U.apoyoSinEntregar + ' trabajos o más.</li>' +
      '<li><strong>Avanzado</strong> si tiene promedio de ' + U.avanzadoPromedio + ' o más, asistencia de ' +
      U.avanzadoAsistencia + ' % o más y ningún trabajo pendiente.</li>' +
      '<li><strong>Nivel esperado:</strong> todos los demás.</li>' +
      '</ul>' +
      '<p class="nota">Es una guía para ayudarte a mirar a tiempo, no una etiqueta para el alumno. En la versión real podrás ajustar estos números.</p>' +
      '</details>';
  }

  // ---------- Mensaje para la familia ----------

  function textoMensaje(item) {
    var a = item.res.alumno;
    var g = Datos.grupo(a.grupoId);
    var puntos = [];
    var n = item.nivel;
    if (n.faltasSeguidas >= U.apoyoFaltasSeguidas) puntos.push('lleva ' + n.faltasSeguidas + ' faltas seguidas a la clase');
    else if (n.asistencia !== null && n.asistencia < U.apoyoAsistencia) puntos.push('ha faltado a varias clases (asistencia de ' + n.asistencia + ' %)');
    if (item.res.noEntregadas >= U.apoyoSinEntregar) puntos.push('tiene ' + item.res.noEntregadas + ' trabajos sin entregar');
    if (item.res.promedio !== null && item.res.promedio < U.apoyoPromedio) puntos.push('su promedio en este trimestre va en ' + item.res.promedio.toFixed(1));
    var lista = puntos.length > 1 ? puntos.slice(0, -1).join(', ') + ' y ' + puntos[puntos.length - 1] : puntos[0];
    return 'Buen día. Le escribo como docente de ' + Datos.asignatura + ' de ' + a.nombres + ', del grupo ' + g.nombre +
      ' de la ' + Datos.escuela.nombre + '.\n\n' +
      'Le comparto que ' + a.nombres + ' ' + lista + '. Me gustaría que platicáramos para apoyarle a tiempo.\n\n' +
      '¿Podría responder este mensaje o pasar a la escuela en estos días? Muchas gracias.';
  }

  function copiar(texto, campo) {
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(texto).then(function () { return true; }, function () { return copiarConSeleccion(campo); });
    }
    return Promise.resolve(copiarConSeleccion(campo));
  }

  function copiarConSeleccion(campo) {
    try {
      campo.focus();
      campo.select();
      return document.execCommand('copy');
    } catch (e) { return false; }
  }

  function htmlDialogo() {
    return '<dialog class="dialogo dialogo-mensaje" id="dialogo-mensaje" aria-labelledby="mensaje-titulo">' +
      '  <h2 id="mensaje-titulo">Mensaje para la familia</h2>' +
      '  <p class="nota" id="mensaje-para"></p>' +
      '  <label class="campo"><span class="solo-lector">Texto del mensaje</span>' +
      '    <textarea id="mensaje-texto" rows="9"></textarea></label>' +
      '  <p class="nota">Puedes cambiar el texto. En la versión real se enviará por WhatsApp desde la app; aquí solo se copia.</p>' +
      '  <div class="dialogo-acciones">' +
      '    <button type="button" class="boton" id="mensaje-copiar" autofocus>Copiar mensaje</button>' +
      '    <button type="button" class="boton boton-secundario" id="mensaje-cerrar">Cerrar</button>' +
      '  </div>' +
      '</dialog>';
  }

  // ---------- Pantalla ----------

  Cuaderno.registrar('apoyo', {
    titulo: function (params) {
      var g = params[0] ? Datos.grupo(params[0]) : null;
      return g ? 'Apoyo ' + g.nombre : 'Niveles de apoyo';
    },
    seccion: 'evaluar',
    regresar: 'atras',
    render: function (params) {
      var g = params[0] ? Datos.grupo(params[0]) : null;
      if (params[0] && !g) {
        return '<section class="tarjeta tarjeta-vacia"><h2>No encontramos ese grupo</h2>' +
          '<a class="boton" href="#/apoyo">Ver todos los grupos</a></section>';
      }
      var items = clasificar(g ? [g] : Datos.grupos);
      var porNivel = {};
      NIVELES.forEach(function (d) { porNivel[d.id] = items.filter(function (it) { return it.nivel.nivel === d.id; }); });
      return '' +
        selector(g ? g.id : null) +
        '<p class="intro">Según su calificación del trimestre y su asistencia' + (g ? ' en ' + esc(g.nombre) : ' en tus ' + Datos.grupos.length + ' grupos') +
        ' (' + plural(items.length, 'alumno', 'alumnos') + ').</p>' +
        '<div class="resumen-niveles">' + NIVELES.map(function (d) {
          return '<button type="button" class="resumen-nivel resumen-' + d.id + '" data-ir="' + d.id + '">' +
            '<strong>' + porNivel[d.id].length + '</strong><span>' + esc(d.titulo) + '</span></button>';
        }).join('') + '</div>' +
        NIVELES.map(function (d) { return htmlNivel(d, porNivel[d.id], !g); }).join('') +
        htmlComoSeDecide() +
        htmlDialogo();
    },
    alMostrar: function (contenedor, params) {
      var g = params[0] ? Datos.grupo(params[0]) : null;
      if (params[0] && !g) return;
      var items = clasificar(g ? [g] : Datos.grupos);
      var dialogo = contenedor.querySelector('#dialogo-mensaje');
      var campo = contenedor.querySelector('#mensaje-texto');
      var ultimoBoton = null;

      contenedor.querySelectorAll('[data-ir]').forEach(function (b) {
        b.addEventListener('click', function () {
          var seccion = contenedor.querySelector('#nivel-' + b.getAttribute('data-ir'));
          seccion.open = true;
          seccion.scrollIntoView({ behavior: 'smooth', block: 'start' });
          var resumen = seccion.querySelector('summary');
          try { resumen.focus({ preventScroll: true }); } catch (e) { resumen.focus(); }
        });
      });

      contenedor.addEventListener('click', function (e) {
        var b = e.target.closest('[data-mensaje]');
        if (!b) return;
        var item = items.filter(function (it) { return it.res.alumno.id === b.getAttribute('data-mensaje'); })[0];
        if (!item) return;
        ultimoBoton = b;
        contenedor.querySelector('#mensaje-para').textContent = 'Para la familia de ' + Datos.nombreCorto(item.res.alumno) +
          ' (' + Datos.grupo(item.res.alumno.grupoId).nombre + ')';
        campo.value = textoMensaje(item);
        if (typeof dialogo.showModal === 'function') dialogo.showModal();
        else dialogo.setAttribute('open', '');
        // Empieza arriba y con el foco en "Copiar" (así en el celular no se abre el teclado).
        campo.scrollTop = 0;
        contenedor.querySelector('#mensaje-copiar').focus();
      });

      function cerrar() {
        if (typeof dialogo.close === 'function') dialogo.close();
        else dialogo.removeAttribute('open');
      }
      dialogo.addEventListener('close', function () { if (ultimoBoton) ultimoBoton.focus(); });

      contenedor.querySelector('#mensaje-cerrar').addEventListener('click', cerrar);
      contenedor.querySelector('#mensaje-copiar').addEventListener('click', function () {
        copiar(campo.value, campo).then(function (ok) {
          if (ok) { cerrar(); Cuaderno.aviso('Mensaje copiado. Pégalo en WhatsApp.'); }
          else Cuaderno.aviso('No se pudo copiar. Selecciona el texto y cópialo a mano.', 4500);
        });
      });
    }
  });
})();
