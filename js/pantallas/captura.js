/*
 * Captura rápida de calificaciones.
 *
 * Rutas:
 *   #/captura                         → actividades sin calificar de todos los grupos y elección de grupo
 *   #/captura/<grupo>                 → actividades del grupo (sin calificar y ya calificadas) + "Nueva actividad"
 *   #/captura/<grupo>/nueva           → crear una actividad (nombre, criterio y escala)
 *   #/captura/<grupo>/<actividad>     → calificar con un toque por alumno
 *   #/captura/<grupo>/<actividad>/resumen → promedio, reparto y quién no entregó
 *
 * Escalas: '5a10' (botones 5, 6, 7, 8, 9 y 10) o 'niveles' (Requiere apoyo, En proceso,
 * Logrado y Destacado; su equivalencia de 5 a 10 está en Datos.escalaNiveles).
 * En los dos casos existe "No entregó" (se guarda como null).
 *
 * Lo capturado y no guardado se conserva como borrador mientras no se recargue la página.
 * Al guardar se escribe en Datos.calificaciones; la actividad queda "calificada" cuando
 * todos los alumnos tienen calificación o "No entregó". Todo vive en memoria (es una maqueta).
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;
  var NE = 'NE'; // valor del botón "No entregó"
  var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

  var borradores = {}; // { [actividadId]: { [alumnoId]: número | null } } — cambios sin guardar

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  function fechaCorta(iso) {
    var p = iso.split('-');
    return Number(p[2]) + ' ' + MESES[Number(p[1]) - 1];
  }

  function decimal(n) {
    return (Math.round(n * 10) / 10).toFixed(1);
  }

  function actividad(grupoId, actividadId) {
    return Datos.actividades.filter(function (a) { return a.id === actividadId && a.grupoId === grupoId; })[0] || null;
  }

  function criterioDe(act) {
    return Datos.criterios.filter(function (c) { return c.id === act.criterioId; })[0] || null;
  }

  function textoCriterio(act) {
    var c = criterioDe(act);
    return c ? c.nombre + ' (' + c.porcentaje + ' %)' : 'Criterio quitado: no cuenta';
  }

  function textoEscala(act) {
    return act.escala === 'niveles' ? '4 niveles' : 'de 5 a 10';
  }

  /** Botones de la escala, de menor a mayor. */
  function opcionesEscala(act) {
    if (act.escala === 'niveles') {
      return Datos.escalaNiveles.slice().sort(function (a, b) { return a.nivel - b.nivel; }).map(function (n) {
        return { valor: n.nivel, letra: n.corto, palabra: n.nombre };
      });
    }
    return [5, 6, 7, 8, 9, 10].map(function (v) { return { valor: v, letra: String(v), palabra: '' }; });
  }

  /** Color de una calificación: 'bajo' (menos de 6), 'medio' (6 a 7.9) o 'alto' (8 o más). */
  function tono(act, valor) {
    if (valor === null) return 'ne';
    var n = Datos.valorNumerico(act, valor);
    if (n === null) return '';
    return n < 6 ? 'bajo' : (n < 8 ? 'medio' : 'alto');
  }

  function textoValor(act, valor) {
    if (valor === null) return 'No entregó';
    if (act.escala === 'niveles') {
      var n = Datos.escalaNiveles.filter(function (e) { return e.nivel === valor; })[0];
      return n ? n.nombre : '';
    }
    return String(valor);
  }

  /** Calificaciones a mostrar: el borrador si existe; si no, lo guardado. */
  function valoresDe(act) {
    return borradores[act.id] || Datos.calificaciones[act.id] || {};
  }

  function tieneValor(valores, alumnoId) {
    return Object.prototype.hasOwnProperty.call(valores, alumnoId) && valores[alumnoId] !== undefined;
  }

  /** { capturados, total, noEntregaron, promedio (de quienes entregaron, o null) } */
  function estadisticas(act, valores) {
    var alumnos = Datos.alumnosDe(act.grupoId);
    var capturados = 0, noEntregaron = 0, suma = 0, cuantos = 0;
    alumnos.forEach(function (a) {
      if (!tieneValor(valores, a.id)) return;
      capturados++;
      var v = valores[a.id];
      if (v === null) { noEntregaron++; return; }
      var n = Datos.valorNumerico(act, v);
      if (n !== null) { suma += n; cuantos++; }
    });
    return { capturados: capturados, total: alumnos.length, noEntregaron: noEntregaron, promedio: cuantos ? suma / cuantos : null };
  }

  function faltoHoy(grupoId) {
    var dia = Datos.diaDeTrabajo();
    if (!dia.esHoy) return {};
    var fecha = Datos.fechaISO(dia.fecha);
    var clase = (Datos.asistencias[grupoId] || []).filter(function (c) { return c.fecha === fecha; })[0];
    var faltaron = {};
    if (clase) Object.keys(clase.registros).forEach(function (id) { if (clase.registros[id] === 'F') faltaron[id] = true; });
    return faltaron;
  }

  function noEncontrado(texto, ruta, boton) {
    return '<section class="tarjeta tarjeta-vacia"><h2>' + esc(texto) + '</h2>' +
      '<a class="boton" href="#/' + esc(ruta) + '">' + esc(boton) + '</a></section>';
  }

  function insigniaGrupo(g) {
    return '<span class="grupo-insignia grupo-insignia-chica" style="--color-grupo:' + esc(g.color) + '">' + esc(g.nombre) + '</span>';
  }

  /** Marca de estado de una actividad para las listas. */
  function marcaEstado(act) {
    if (borradores[act.id]) return '<span class="marca marca-ambar">Cambios sin guardar</span>';
    var e = estadisticas(act, Datos.calificaciones[act.id] || {});
    if (act.calificada) {
      return '<span class="marca marca-verde">Promedio ' + (e.promedio === null ? '—' : decimal(e.promedio)) + '</span>';
    }
    if (e.capturados) return '<span class="marca marca-ambar">' + e.capturados + ' de ' + e.total + ' calificados</span>';
    return '<span class="marca marca-roja">Sin calificar</span>';
  }

  function htmlActividad(act, conGrupo) {
    var g = Datos.grupo(act.grupoId);
    return '' +
      '<li><a class="actividad-opcion" href="#/captura/' + esc(g.id) + '/' + esc(act.id) + '">' +
      (conGrupo ? insigniaGrupo(g) : '') +
      '  <span class="actividad-texto">' +
      '    <strong>' + esc(act.nombre) + '</strong>' +
      '    <small>' + esc(textoCriterio(act)) + ' · ' + esc(fechaCorta(act.fecha)) + ' · Escala ' + esc(textoEscala(act)) + '</small>' +
      '    <span class="marcas">' + marcaEstado(act) + '</span>' +
      '  </span>' +
      '  <svg class="opcion-flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' +
      '</a></li>';
  }

  function ordenarRecientes(lista) {
    return lista.slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : (a.fecha > b.fecha ? -1 : 0); });
  }

  // ---------- #/captura: inicio ----------

  function renderInicio() {
    var pendientes = ordenarRecientes(Datos.actividades.filter(function (a) { return !a.calificada; }));
    var htmlPendientes = pendientes.length
      ? '<ul class="lista-actividades">' + pendientes.map(function (a) { return htmlActividad(a, true); }).join('') + '</ul>'
      : '<p class="tarjeta nota">¡Todo al día! No tienes actividades sin calificar.</p>';

    var grupos = Cuaderno.menu(Datos.grupos.map(function (g) {
      var acts = Datos.actividadesDe(g.id);
      var sin = acts.filter(function (a) { return !a.calificada; }).length;
      return {
        ruta: 'captura/' + g.id,
        icono: I.grupo,
        titulo: Datos.asignatura + ' ' + g.nombre,
        detalle: plural(acts.length, 'actividad', 'actividades') + (sin ? ' · ' + sin + ' sin calificar' : ' · todas calificadas')
      };
    }));

    return '' +
      '<p class="intro">Elige una actividad y califica con <strong>un toque por alumno</strong>. Puedes usar la escala de 5 a 10 o 4 niveles.</p>' +
      '<h2 class="titulo-seccion">Sin calificar</h2>' + htmlPendientes +
      '<h2 class="titulo-seccion">Todas las actividades por grupo</h2>' + grupos;
  }

  // ---------- #/captura/<grupo>: actividades del grupo ----------

  function selectorGrupos(actual) {
    return '<nav class="selector-grupos" aria-label="Cambiar de grupo">' + Datos.grupos.map(function (g) {
      var es = g.id === actual;
      return '<a href="#/captura/' + esc(g.id) + '" class="selector-grupo' + (es ? ' activo' : '') + '"' +
        (es ? ' aria-current="page"' : '') + ' style="--color-grupo:' + esc(g.color) + '">' + esc(g.nombre) + '</a>';
    }).join('') + '</nav>';
  }

  function renderGrupo(g) {
    var acts = Datos.actividadesDe(g.id);
    var pendientes = ordenarRecientes(acts.filter(function (a) { return !a.calificada; }));
    var listas = ordenarRecientes(acts.filter(function (a) { return a.calificada; }));
    return '' +
      selectorGrupos(g.id) +
      '<a class="boton boton-bloque boton-nueva" href="#/captura/' + esc(g.id) + '/nueva">+ Nueva actividad</a>' +
      '<h2 class="titulo-seccion">Sin calificar (' + pendientes.length + ')</h2>' +
      (pendientes.length
        ? '<ul class="lista-actividades">' + pendientes.map(function (a) { return htmlActividad(a, false); }).join('') + '</ul>'
        : '<p class="tarjeta nota">Nada pendiente en ' + esc(g.nombre) + '. Crea una actividad nueva cuando la necesites.</p>') +
      '<h2 class="titulo-seccion">Ya calificadas (' + listas.length + ')</h2>' +
      '<p class="nota">Toca una para corregir calificaciones.</p>' +
      '<ul class="lista-actividades">' + listas.map(function (a) { return htmlActividad(a, false); }).join('') + '</ul>';
  }

  // ---------- #/captura/<grupo>/nueva ----------

  function renderNueva(g) {
    var opcionesCriterio = Datos.criterios.map(function (c, i) {
      return '<option value="' + esc(c.id) + '"' + (i === 0 ? ' selected' : '') + '>' + esc(c.nombre + ' (' + c.porcentaje + ' %)') + '</option>';
    }).join('');
    return '' +
      '<form class="tarjeta" id="form-nueva" novalidate>' +
      '  <p class="saludo-fecha">' + esc(Datos.asignatura + ' ' + g.nombre) + ' · ' + esc(Datos.fechaLarga(Datos.fechaISO(new Date()))) + '</p>' +
      '  <label class="campo"><span>¿Qué vas a calificar?</span>' +
      '    <input type="text" id="nueva-nombre" maxlength="60" placeholder="Ej. Práctica 5: Resistencias en serie" autocomplete="off" required>' +
      '  </label>' +
      '  <p class="error-campo" id="nueva-error" aria-live="polite"></p>' +
      '  <label class="campo"><span>Criterio</span>' +
      '    <select id="nueva-criterio">' + opcionesCriterio + '</select>' +
      '  </label>' +
      '  <fieldset class="elegir-escala">' +
      '    <legend>Escala</legend>' +
      '    <input type="radio" class="solo-lector" name="nueva-escala" id="escala-5a10" value="5a10" checked>' +
      '    <label for="escala-5a10"><strong>5 a 10</strong><small>Un número por alumno</small></label>' +
      '    <input type="radio" class="solo-lector" name="nueva-escala" id="escala-niveles" value="niveles">' +
      '    <label for="escala-niveles"><strong>4 niveles</strong><small>Destacado, Logrado, En proceso o Requiere apoyo</small></label>' +
      '  </fieldset>' +
      '  <div class="clase-acciones">' +
      '    <button type="submit" class="boton">Crear y calificar</button>' +
      '    <a class="boton boton-secundario" href="#/captura/' + esc(g.id) + '">Cancelar</a>' +
      '  </div>' +
      '</form>';
  }

  function alMostrarNueva(contenedor, g) {
    var form = contenedor.querySelector('#form-nueva');
    var nombre = contenedor.querySelector('#nueva-nombre');
    var error = contenedor.querySelector('#nueva-error');
    nombre.addEventListener('input', function () { error.textContent = ''; nombre.removeAttribute('aria-invalid'); });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var texto = nombre.value.trim().replace(/\s+/g, ' ');
      var repetida = Datos.actividadesDe(g.id).some(function (a) { return a.nombre.toLowerCase() === texto.toLowerCase(); });
      if (!texto || repetida) {
        error.textContent = texto ? 'Ya tienes una actividad con ese nombre en ' + g.nombre + '.' : 'Escribe el nombre de la actividad.';
        nombre.setAttribute('aria-invalid', 'true');
        nombre.focus();
        return;
      }
      var n = Datos.actividadesDe(g.id).length + 1;
      while (Datos.actividades.some(function (a) { return a.id === g.id + '-act' + n; })) n++;
      var nueva = {
        id: g.id + '-act' + n,
        grupoId: g.id,
        criterioId: contenedor.querySelector('#nueva-criterio').value,
        nombre: texto,
        fecha: Datos.fechaISO(new Date()),
        escala: contenedor.querySelector('input[name="nueva-escala"]:checked').value,
        calificada: false
      };
      Datos.actividades.push(nueva);
      Datos.calificaciones[nueva.id] = {};
      Cuaderno.aviso('Actividad creada. Ya puedes calificar.');
      Cuaderno.ir('captura/' + g.id + '/' + nueva.id);
    });
  }

  // ---------- #/captura/<grupo>/<actividad>: calificar ----------

  function htmlFilaCaptura(act, a, valores, faltaron) {
    var tiene = tieneValor(valores, a.id);
    var valor = tiene ? valores[a.id] : undefined;
    var nombre = 'nom-' + a.id;
    var grupoRadios = 'cal-' + a.id;
    var opciones = opcionesEscala(act).map(function (o) {
      var id = grupoRadios + '-' + o.valor;
      return '<input type="radio" class="solo-lector" name="' + esc(grupoRadios) + '" id="' + esc(id) + '" value="' + o.valor + '"' +
        (valor === o.valor ? ' checked' : '') + '>' +
        '<label for="' + esc(id) + '" class="tono-' + tono(act, o.valor) + '"' + (o.palabra ? ' title="' + esc(o.palabra) + '"' : '') + '>' +
        '<span class="letra" aria-hidden="' + (o.palabra ? 'true' : 'false') + '">' + esc(o.letra) + '</span>' +
        (o.palabra ? '<span class="palabra">' + esc(o.palabra) + '</span>' : '') + '</label>';
    }).join('');
    var idNE = grupoRadios + '-ne';
    return '' +
      '<li class="fila-captura' + (tiene ? ' tono-fila-' + tono(act, valor) : ' sin-calificar') + '" data-alumno="' + esc(a.id) + '">' +
      '  <div class="fila-captura-interior" role="radiogroup" aria-labelledby="' + esc(nombre) + '">' +
      '    <div class="fila-captura-nombre">' +
      '      <span class="numero-lista">' + a.numero + '</span>' +
      '      <span class="fila-captura-texto"><strong id="' + esc(nombre) + '">' + esc(Datos.nombreLista(a)) + '</strong>' +
      (faltaron[a.id] ? '<span class="marca marca-roja">Faltó hoy</span>' : '') + '</span>' +
      '      <input type="radio" class="solo-lector" name="' + esc(grupoRadios) + '" id="' + esc(idNE) + '" value="' + NE + '"' + (tiene && valor === null ? ' checked' : '') + '>' +
      '      <label for="' + esc(idNE) + '" class="opcion-ne">No entregó</label>' +
      '    </div>' +
      '    <div class="opciones-calificacion opciones-' + esc(act.escala) + '">' + opciones + '</div>' +
      '  </div>' +
      '</li>';
  }

  function renderCaptura(g, act) {
    var valores = valoresDe(act);
    var alumnos = Datos.alumnosDe(g.id);
    var faltaron = faltoHoy(g.id);
    var guardadas = estadisticas(act, Datos.calificaciones[act.id] || {});
    var puedeCambiarEscala = !act.calificada && !guardadas.capturados && !borradores[act.id];

    var ayuda = act.escala === 'niveles'
      ? 'Toca el nivel de cada alumno: <strong>R</strong> requiere apoyo, <strong>P</strong> en proceso, <strong>L</strong> logrado y <strong>D</strong> destacado.'
      : 'Toca la calificación de cada alumno, de <strong>5</strong> a <strong>10</strong>.';

    return '' +
      '<section class="tarjeta cabecera-captura">' +
      '  <p class="saludo-fecha">' + esc(Datos.asignatura + ' ' + g.nombre) + ' · ' + esc(Datos.fechaLarga(act.fecha)) + '</p>' +
      '  <h2>' + esc(act.nombre) + '</h2>' +
      '  <p class="nota">' + esc(textoCriterio(act)) + ' · Escala ' + esc(textoEscala(act)) + '</p>' +
      (puedeCambiarEscala ? '' +
        '  <div class="cambiar-escala" role="group" aria-label="Escala">' +
        '    <button type="button" class="' + (act.escala === '5a10' ? 'activa' : '') + '" data-escala="5a10" aria-pressed="' + (act.escala === '5a10') + '">5 a 10</button>' +
        '    <button type="button" class="' + (act.escala === 'niveles' ? 'activa' : '') + '" data-escala="niveles" aria-pressed="' + (act.escala === 'niveles') + '">4 niveles</button>' +
        '  </div>' : '') +
      '  <div class="avance" aria-live="polite">' +
      '    <div class="avance-barra" aria-hidden="true"><span id="avance-relleno"></span></div>' +
      '    <p class="avance-texto"><strong id="avance-cuenta"></strong> <span id="avance-promedio"></span></p>' +
      '  </div>' +
      '  <p class="ayuda-lista">' + ayuda + ' Si no lo hizo, toca <strong>No entregó</strong>.</p>' +
      '</section>' +
      (borradores[act.id] ? '' +
        '<p class="nota-borrador">Tienes cambios sin guardar de hace un momento. ' +
        '<button type="button" class="enlace-boton" id="descartar-borrador">Descartar cambios</button></p>' : '') +
      '<ul class="lista-captura">' + alumnos.map(function (a) { return htmlFilaCaptura(act, a, valores, faltaron); }).join('') + '</ul>' +
      '<div class="barra-guardar">' +
      '  <button type="button" class="boton boton-secundario" id="ir-faltante">Ir al que falta</button>' +
      '  <button type="button" class="boton" id="guardar-captura">Guardar</button>' +
      '</div>' +
      '<dialog class="dialogo" id="dialogo-faltan" aria-labelledby="dialogo-titulo">' +
      '  <h2 id="dialogo-titulo">Faltan alumnos por calificar</h2>' +
      '  <p id="dialogo-texto"></p>' +
      '  <div class="dialogo-acciones">' +
      '    <button type="button" class="boton" id="dialogo-ne"></button>' +
      '    <button type="button" class="boton boton-secundario" id="dialogo-avance">Guardar avance y terminar después</button>' +
      '    <button type="button" class="boton boton-secundario" id="dialogo-seguir">Seguir calificando</button>' +
      '  </div>' +
      '</dialog>';
  }

  function alMostrarCaptura(contenedor, g, act) {
    var alumnos = Datos.alumnosDe(g.id);
    var filas = contenedor.querySelectorAll('.fila-captura');
    var dialogo = contenedor.querySelector('#dialogo-faltan');
    var irFaltante = contenedor.querySelector('#ir-faltante');

    /** Lee lo marcado en pantalla: { [alumnoId]: número | null } (sin los que no tienen nada). */
    function marcas() {
      var r = {};
      filas.forEach(function (fila) {
        var elegido = fila.querySelector('input:checked');
        if (!elegido) return;
        r[fila.getAttribute('data-alumno')] = elegido.value === NE ? null : Number(elegido.value);
      });
      return r;
    }

    function hayCambios(actuales) {
      var guardadas = Datos.calificaciones[act.id] || {};
      return alumnos.some(function (a) {
        var t1 = tieneValor(actuales, a.id), t2 = tieneValor(guardadas, a.id);
        return t1 !== t2 || (t1 && actuales[a.id] !== guardadas[a.id]);
      });
    }

    function actualizar() {
      var actuales = marcas();
      var e = estadisticas(act, actuales);
      var faltan = e.total - e.capturados;
      contenedor.querySelector('#avance-relleno').style.width = (e.total ? 100 * e.capturados / e.total : 0) + '%';
      contenedor.querySelector('#avance-cuenta').textContent = e.capturados + ' de ' + e.total + ' calificados';
      contenedor.querySelector('#avance-promedio').textContent = e.promedio === null ? '' :
        '· Promedio ' + decimal(e.promedio) + (e.noEntregaron ? ' · ' + plural(e.noEntregaron, 'no entregó', 'no entregaron') : '');
      irFaltante.textContent = faltan ? 'Faltan ' + faltan + ' ↓' : '✓ Todos';
      irFaltante.disabled = !faltan;
      filas.forEach(function (fila) {
        var id = fila.getAttribute('data-alumno');
        fila.className = 'fila-captura' + (tieneValor(actuales, id) ? ' tono-fila-' + tono(act, actuales[id]) : ' sin-calificar');
      });
      // Conserva el borrador si hay algo distinto a lo guardado.
      if (hayCambios(actuales)) borradores[act.id] = actuales;
      else delete borradores[act.id];
    }

    contenedor.addEventListener('change', function (e) {
      if (e.target.matches('.fila-captura input')) actualizar();
    });

    irFaltante.addEventListener('click', function () {
      var siguiente = contenedor.querySelector('.fila-captura.sin-calificar');
      if (!siguiente) return;
      siguiente.scrollIntoView({ behavior: 'smooth', block: 'center' });
      var primero = siguiente.querySelector('.opciones-calificacion input');
      if (primero) { try { primero.focus({ preventScroll: true }); } catch (err) { primero.focus(); } }
      siguiente.classList.add('resaltar');
      setTimeout(function () { siguiente.classList.remove('resaltar'); }, 1200);
    });

    contenedor.querySelectorAll('.cambiar-escala button').forEach(function (b) {
      b.addEventListener('click', function () {
        var escala = b.getAttribute('data-escala');
        if (escala === act.escala) return;
        if (Object.keys(marcas()).length) {
          Cuaderno.aviso('Para cambiar la escala, primero guarda o descarta lo que llevas.');
          return;
        }
        act.escala = escala;
        Cuaderno.aviso('Escala cambiada a ' + textoEscala(act) + '.');
        Cuaderno.ir('captura/' + g.id + '/' + act.id);
      });
    });

    var descartar = contenedor.querySelector('#descartar-borrador');
    if (descartar) {
      descartar.addEventListener('click', function () {
        delete borradores[act.id];
        Cuaderno.aviso('Se descartaron los cambios sin guardar.');
        Cuaderno.ir('captura/' + g.id + '/' + act.id);
      });
    }

    function guardar(valores) {
      Datos.calificaciones[act.id] = valores;
      var e = estadisticas(act, valores);
      act.calificada = e.capturados === e.total;
      delete borradores[act.id];
      Cuaderno.aviso(act.calificada ? 'Calificaciones guardadas.' : 'Avance guardado: ' + e.capturados + ' de ' + e.total + '.');
      Cuaderno.ir('captura/' + g.id + '/' + act.id + '/resumen');
    }

    contenedor.querySelector('#guardar-captura').addEventListener('click', function () {
      var actuales = marcas();
      var e = estadisticas(act, actuales);
      var faltan = e.total - e.capturados;
      if (!e.capturados) {
        Cuaderno.aviso('Todavía no calificas a nadie. Toca una calificación en cada alumno.');
        return;
      }
      if (!faltan) { guardar(actuales); return; }
      contenedor.querySelector('#dialogo-texto').textContent =
        (faltan === 1 ? 'Falta 1 alumno' : 'Faltan ' + faltan + ' alumnos') + ' sin calificación. ¿Qué quieres hacer?';
      contenedor.querySelector('#dialogo-ne').textContent = faltan === 1
        ? 'Ponerle “No entregó” y guardar'
        : 'Ponerles “No entregó” y guardar';
      if (typeof dialogo.showModal === 'function') dialogo.showModal();
      else dialogo.setAttribute('open', '');
    });

    function cerrarDialogo() {
      if (typeof dialogo.close === 'function') dialogo.close();
      else dialogo.removeAttribute('open');
    }

    contenedor.querySelector('#dialogo-ne').addEventListener('click', function () {
      var actuales = marcas();
      alumnos.forEach(function (a) { if (!tieneValor(actuales, a.id)) actuales[a.id] = null; });
      cerrarDialogo();
      guardar(actuales);
    });
    contenedor.querySelector('#dialogo-avance').addEventListener('click', function () {
      cerrarDialogo();
      guardar(marcas());
    });
    contenedor.querySelector('#dialogo-seguir').addEventListener('click', function () {
      cerrarDialogo();
      irFaltante.click();
    });

    actualizar();
  }

  // ---------- #/captura/<grupo>/<actividad>/resumen ----------

  function renderResumen(g, act) {
    var valores = Datos.calificaciones[act.id] || {};
    var e = estadisticas(act, valores);
    if (!e.capturados) {
      return '<section class="tarjeta tarjeta-vacia"><h2>Todavía no hay calificaciones</h2>' +
        '<p>Califica esta actividad para ver sus resultados.</p>' +
        '<a class="boton" href="#/captura/' + esc(g.id) + '/' + esc(act.id) + '">Calificar</a></section>';
    }
    var alumnos = Datos.alumnosDe(g.id);
    var opciones = opcionesEscala(act).slice().reverse(); // de mayor a menor
    var cuenta = {};
    opciones.forEach(function (o) { cuenta[o.valor] = 0; });
    var noEntregaron = [], bajos = [];
    alumnos.forEach(function (a) {
      if (!tieneValor(valores, a.id)) return;
      var v = valores[a.id];
      if (v === null) { noEntregaron.push(a); return; }
      if (cuenta[v] !== undefined) cuenta[v]++;
      if (tono(act, v) === 'bajo') bajos.push(a);
    });
    var mayor = Math.max.apply(null, opciones.map(function (o) { return cuenta[o.valor]; }).concat([noEntregaron.length, 1]));

    function barra(etiqueta, n, clase) {
      return '<li><span class="reparto-etiqueta">' + esc(etiqueta) + '</span>' +
        '<span class="reparto-barra"><span class="' + clase + '" style="width:' + (100 * n / mayor) + '%"></span></span>' +
        '<strong class="reparto-numero">' + n + '</strong></li>';
    }

    function nombres(lista) {
      return '<ul class="lista-simple">' + lista.map(function (a) {
        return '<li>' + esc(a.numero + '. ' + Datos.nombreLista(a)) + '</li>';
      }).join('') + '</ul>';
    }

    var faltan = e.total - e.capturados;
    return '' +
      '<section class="tarjeta">' +
      '  <p class="saludo-fecha">' + esc(Datos.asignatura + ' ' + g.nombre) + ' · ' + esc(textoCriterio(act)) + '</p>' +
      '  <h2>' + esc(act.nombre) + '</h2>' +
      (faltan ? '<p class="estado-total estado-falta">Avance guardado: ' + e.capturados + ' de ' + e.total + '. Faltan ' + faltan + '.</p>'
        : '<p class="estado-total estado-ok">✓ Actividad calificada completa.</p>') +
      '  <dl class="grupo-cifras">' +
      '    <div><dt>Promedio</dt><dd>' + (e.promedio === null ? '—' : decimal(e.promedio)) + '</dd></div>' +
      '    <div><dt>Entregaron</dt><dd>' + (e.capturados - e.noEntregaron) + '</dd></div>' +
      '    <div><dt>No entregaron</dt><dd class="' + (e.noEntregaron ? 'cifra-alerta' : '') + '">' + e.noEntregaron + '</dd></div>' +
      '  </dl>' +
      (act.escala === 'niveles' ? '<p class="nota">Para el promedio, cada nivel equivale a: ' +
        esc(Datos.escalaNiveles.map(function (n) { return n.nombre + ' ' + n.equivale; }).join(', ')) + '.</p>' : '') +
      '</section>' +
      '<section class="tarjeta">' +
      '  <h2>Reparto de calificaciones</h2>' +
      '  <ul class="reparto">' +
      opciones.map(function (o) { return barra(act.escala === 'niveles' ? o.palabra : o.letra, cuenta[o.valor], 'tono-' + tono(act, o.valor)); }).join('') +
      barra('No entregó', noEntregaron.length, 'tono-ne') +
      '  </ul>' +
      '</section>' +
      (noEntregaron.length ? '<section class="tarjeta"><h2>No entregaron (' + noEntregaron.length + ')</h2>' + nombres(noEntregaron) +
        '<p class="nota">En la versión real podrás mandarles un recordatorio o avisar a su tutor.</p></section>' : '') +
      (bajos.length ? '<section class="tarjeta"><h2>' + (act.escala === 'niveles' ? 'Requieren apoyo' : 'Sacaron 5') + ' (' + bajos.length + ')</h2>' + nombres(bajos) + '</section>' : '') +
      '<div class="clase-acciones acciones-resumen">' +
      (faltan ? '<a class="boton" href="#/captura/' + esc(g.id) + '/' + esc(act.id) + '">Seguir calificando</a>' : '') +
      '  <a class="boton' + (faltan ? ' boton-secundario' : '') + '" href="#/captura/' + esc(g.id) + '">Calificar otra actividad</a>' +
      (faltan ? '' : '<a class="boton boton-secundario" href="#/captura/' + esc(g.id) + '/' + esc(act.id) + '">Corregir</a>') +
      '  <a class="boton boton-secundario" href="#/hoy">Volver a Mi día</a>' +
      '</div>';
  }

  // ---------- Registro ----------

  /** Interpreta los parámetros: { g, act, vista: 'inicio'|'grupo'|'nueva'|'captura'|'resumen'|'error', error } */
  function leer(params) {
    if (!params[0]) return { vista: 'inicio' };
    var g = Datos.grupo(params[0]);
    if (!g) return { vista: 'error', error: noEncontrado('No encontramos ese grupo', 'captura', 'Ver actividades') };
    if (!params[1]) return { vista: 'grupo', g: g };
    if (params[1] === 'nueva') return { vista: 'nueva', g: g };
    var act = actividad(g.id, params[1]);
    if (!act) return { vista: 'error', g: g, error: noEncontrado('No encontramos esa actividad', 'captura/' + g.id, 'Ver actividades de ' + g.nombre) };
    return { vista: params[2] === 'resumen' ? 'resumen' : 'captura', g: g, act: act };
  }

  Cuaderno.registrar('captura', {
    titulo: function (params) {
      var r = leer(params);
      if (r.vista === 'grupo') return 'Calificar ' + r.g.nombre;
      if (r.vista === 'nueva') return 'Nueva actividad';
      if (r.vista === 'captura') return 'Calificar ' + r.g.nombre;
      if (r.vista === 'resumen') return 'Resultados ' + r.g.nombre;
      return 'Captura rápida';
    },
    seccion: 'evaluar',
    regresar: function (params) {
      var r = leer(params);
      if (r.vista === 'inicio') return 'evaluar';
      if (r.vista === 'grupo' || !r.g) return 'captura';
      return 'captura/' + r.g.id;
    },
    render: function (params) {
      var r = leer(params);
      if (r.vista === 'error') return r.error;
      if (r.vista === 'inicio') return renderInicio();
      if (r.vista === 'grupo') return renderGrupo(r.g);
      if (r.vista === 'nueva') return renderNueva(r.g);
      if (r.vista === 'resumen') return renderResumen(r.g, r.act);
      return renderCaptura(r.g, r.act);
    },
    alMostrar: function (contenedor, params) {
      var r = leer(params);
      if (r.vista === 'nueva') alMostrarNueva(contenedor, r.g);
      if (r.vista === 'captura') alMostrarCaptura(contenedor, r.g, r.act);
    }
  });
})();
