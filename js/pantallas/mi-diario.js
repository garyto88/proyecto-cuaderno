/*
 * Diario de clase (fase 2, P21): una nota rápida por grupo y por día, guardada en este dispositivo.
 *
 * Rutas:
 *   #/mi-diario                 todas las notas, de la más reciente a la más antigua, con buscador
 *   #/mi-diario/<grupoId>       solo las de un grupo
 *   #/mi-nota/<grupoId>         nota de hoy de ese grupo
 *   #/mi-nota/<grupoId>/<AAAA-MM-DD>   nota de otro día
 *
 * Cada nota tiene: qué se vio, incidencias y pendientes (con casilla "hecho").
 * Al escribir, se guarda sola. El buscador no distingue acentos ni mayúsculas.
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;

  var CAMPOS = [
    { k: 'tema', titulo: 'Qué se vio', corto: 'Se vio', ayuda: 'Ejemplo: Ley de Ohm con la práctica del multímetro.' },
    { k: 'incidencias', titulo: 'Incidencias', corto: 'Incidencias', ayuda: 'Ejemplo: se fue la luz 15 minutos; dos alumnos sin material.' },
    { k: 'pendientes', titulo: 'Pendientes para la próxima clase', corto: 'Pendiente', ayuda: 'Ejemplo: revisar los reportes de la práctica 3.' }
  ];

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }
  function fechaCorta(iso) {
    var t = Cuaderno.miLista.fechaLarga(iso, iso.slice(0, 4) !== Almacen.hoy().slice(0, 4));
    return t.charAt(0).toUpperCase() + t.slice(1);
  }

  /** Quita acentos y pasa a minúsculas, carácter por carácter (para poder resaltar en el texto original). */
  function normalizar(t) { return String(t).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase(); }

  /** HTML del texto con las coincidencias de la búsqueda en <mark>. */
  function resaltar(texto, consulta) {
    texto = String(texto || '');
    var q = normalizar(consulta.trim());
    if (!q) return esc(texto);
    var plano = '', mapa = [];
    for (var i = 0; i < texto.length; i++) {
      var n = normalizar(texto[i]);
      for (var j = 0; j < n.length; j++) { plano += n[j]; mapa.push(i); }
    }
    var html = '', ultimo = 0, desde = 0, pos;
    while (q && (pos = plano.indexOf(q, desde)) !== -1) {
      var ini = mapa[pos], fin = mapa[pos + q.length - 1] + 1;
      html += esc(texto.slice(ultimo, ini)) + '<mark>' + esc(texto.slice(ini, fin)) + '</mark>';
      ultimo = fin;
      desde = pos + q.length;
    }
    return html + esc(texto.slice(ultimo));
  }

  function coincide(nota, nombreGrupo, consulta) {
    var q = normalizar(consulta.trim());
    if (!q) return true;
    return normalizar([nombreGrupo, nota.tema, nota.incidencias, nota.pendientes, fechaCorta(nota.fecha)].join(' \n ')).indexOf(q) !== -1;
  }

  // ---------- Lista de notas ----------

  var filtros = { texto: '', soloPendientes: false };

  function tarjetaNota(n, grupos, consulta) {
    var g = grupos[n.grupoId];
    return '' +
      '<li class="tarjeta nota-diario">' +
      '  <a class="nota-cabecera" href="#/mi-nota/' + esc(n.grupoId) + '/' + n.fecha + '">' +
      '    <span class="clase-grupo" style="--color-grupo:' + esc(g.color) + '">' + resaltar(g.nombre, consulta) + '</span>' +
      '    <span class="nota-fecha">' + esc(fechaCorta(n.fecha)) + '</span>' +
      '    <span class="nota-editar">' + '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg><span class="solo-lector">Editar nota</span></span>' +
      '  </a>' +
      CAMPOS.map(function (c) {
        if (!n[c.k]) return '';
        if (c.k === 'pendientes') {
          return '<div class="nota-campo nota-pendiente' + (n.hecho ? ' hecho' : '') + '">' +
            '<label class="interruptor-linea"><input type="checkbox" data-hecho="' + esc(n.grupoId) + '|' + n.fecha + '"' + (n.hecho ? ' checked' : '') + '>' +
            '<span><strong>' + c.corto + (n.hecho ? ' (hecho)' : '') + ':</strong> <span class="nota-texto">' + resaltar(n.pendientes, consulta) + '</span></span></label></div>';
        }
        return '<p class="nota-campo"><strong>' + c.corto + ':</strong> <span class="nota-texto">' + resaltar(n[c.k], consulta) + '</span></p>';
      }).join('') +
      '</li>';
  }

  function renderLista(grupoId) {
    var grupos = {};
    Almacen.grupos().forEach(function (g) { grupos[g.id] = g; });
    var notas = Almacen.notas(grupoId).filter(function (n) { return grupos[n.grupoId]; });
    var visibles = notas.filter(function (n) {
      return (!filtros.soloPendientes || (n.pendientes && !n.hecho)) && coincide(n, grupos[n.grupoId].nombre, filtros.texto);
    });
    if (!notas.length) {
      return '<section class="tarjeta tarjeta-vacia"><h2>Todavía no hay notas</h2>' +
        '<p>Al terminar cada clase, anota en un minuto qué se vio, si hubo incidencias y qué queda pendiente.</p></section>';
    }
    var pendientes = notas.filter(function (n) { return n.pendientes && !n.hecho; }).length;
    return '' +
      '<p class="nota" id="cuenta-notas" aria-live="polite">' + (visibles.length === notas.length
        ? plural(notas.length, 'nota', 'notas') + (pendientes ? ' · ' + plural(pendientes, 'pendiente sin hacer', 'pendientes sin hacer') : '')
        : 'Se muestran ' + visibles.length + ' de ' + plural(notas.length, 'nota', 'notas') + '.') + '</p>' +
      (visibles.length
        ? '<ul class="lista-notas">' + visibles.map(function (n) { return tarjetaNota(n, grupos, filtros.texto); }).join('') + '</ul>'
        : '<p class="tarjeta">No hay notas con esa búsqueda.</p>');
  }

  Cuaderno.registrar('mi-diario', {
    titulo: function (p) {
      var g = p[0] ? Almacen.grupo(p[0]) : null;
      return g ? 'Diario ' + g.nombre : 'Diario de clase';
    },
    seccion: 'planear',
    regresar: function (p) { return p[0] ? 'mi-grupo/' + p[0] : 'atras'; },
    datosReales: true,
    render: function (p) {
      var grupos = Almacen.grupos();
      if (!grupos.length) {
        return '<section class="tarjeta tarjeta-vacia"><h2>Primero crea tus grupos</h2>' +
          '<p>El diario de clase funciona con tus grupos reales: una nota rápida por clase, guardada solo en este dispositivo.</p>' +
          '<a class="boton" href="#/mis-grupos">Ir a mis grupos reales</a></section>';
      }
      var g = p[0] ? Almacen.grupo(p[0]) : null;
      if (p[0] && !g) return Cuaderno.misGrupos.noEncontrado('No encontramos ese grupo');
      var nueva = g
        ? '<a class="boton boton-bloque" href="#/mi-nota/' + esc(g.id) + '">' + I.libreta + 'Nota de hoy de ' + esc(g.nombre) + '</a>'
        : '<p class="etiqueta-nueva">Nota de hoy:</p><div class="grupos-nota">' + grupos.map(function (x) {
            var hoy = Almacen.nota(x.id, Almacen.hoy());
            return '<a class="boton ' + (hoy ? 'boton-secundario ' : '') + 'boton-chico" href="#/mi-nota/' + esc(x.id) + '">' + (hoy ? '✓ ' : '+ ') + esc(x.nombre) + '</a>';
          }).join('') + '</div>';
      return '' +
        '<section class="tarjeta">' + nueva + '</section>' +
        (grupos.length > 1
          ? '<nav class="filtro-grupos" aria-label="Filtrar por grupo">' +
            '<a class="chip' + (!g ? ' chip-activo' : '') + '" href="#/mi-diario"' + (!g ? ' aria-current="page"' : '') + '>Todos</a>' +
            grupos.map(function (x) { return '<a class="chip' + (g && g.id === x.id ? ' chip-activo' : '') + '" href="#/mi-diario/' + esc(x.id) + '"' + (g && g.id === x.id ? ' aria-current="page"' : '') + '>' + esc(x.nombre) + '</a>'; }).join('') +
            '</nav>'
          : '') +
        '<label class="buscador">' +
        '  <span class="solo-lector">Buscar en el diario</span>' +
        '  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>' +
        '  <input type="search" id="buscar-diario" placeholder="Buscar: tema, incidencia, alumno…" autocomplete="off" value="' + esc(filtros.texto) + '">' +
        '</label>' +
        '<label class="interruptor-linea"><input type="checkbox" id="solo-pendientes"' + (filtros.soloPendientes ? ' checked' : '') + '><span>Solo pendientes sin hacer</span></label>' +
        '<div id="lista-diario">' + renderLista(g ? g.id : null) + '</div>';
    },
    alMostrar: function (contenedor, p) {
      var caja = contenedor.querySelector('#lista-diario');
      if (!caja) return;
      var gid = p[0] && Almacen.grupo(p[0]) ? p[0] : null;
      var redibujar = function () { caja.innerHTML = renderLista(gid); };
      contenedor.querySelector('#buscar-diario').addEventListener('input', function (e) { filtros.texto = e.target.value; redibujar(); });
      contenedor.querySelector('#solo-pendientes').addEventListener('change', function (e) { filtros.soloPendientes = e.target.checked; redibujar(); });
      caja.addEventListener('change', function (e) {
        var dato = e.target.getAttribute && e.target.getAttribute('data-hecho');
        if (!dato) return;
        var partes = dato.split('|');
        var r = Almacen.marcarPendiente(partes[0], partes[1], e.target.checked);
        Cuaderno.misGrupos.avisarGuardado(r, e.target.checked ? 'Pendiente marcado como hecho.' : 'Pendiente sin hacer.');
        redibujar();
      });
    }
  });

  // ---------- Escribir o editar una nota ----------

  Cuaderno.registrar('mi-nota', {
    titulo: function (p) {
      var g = Almacen.grupo(p[0]);
      return g ? 'Nota ' + g.nombre : 'Nota de clase';
    },
    seccion: 'planear',
    regresar: function (p) { return 'mi-diario/' + p[0]; },
    datosReales: true,
    render: function (p) {
      var g = Almacen.grupo(p[0]);
      if (!g) return Cuaderno.misGrupos.noEncontrado('No encontramos ese grupo');
      var hoy = Almacen.hoy();
      var fecha = p[1] || hoy;
      if (!Almacen.esFecha(fecha) || fecha > hoy) {
        return '<section class="tarjeta tarjeta-vacia"><h2>Elige hoy o un día anterior</h2>' +
          '<a class="boton" href="#/mi-nota/' + esc(g.id) + '">Nota de hoy</a></section>';
      }
      var n = Almacen.nota(g.id, fecha) || { tema: '', incidencias: '', pendientes: '' };
      // Pendiente de la clase anterior (si no está hecho)
      var anterior = Almacen.notas(g.id).filter(function (x) { return x.fecha < fecha && x.pendientes; })[0];
      var bloqueAnterior = anterior && !anterior.hecho
        ? '<section class="aviso aviso-pendiente pendiente-anterior">' +
          '  <div class="aviso-encabezado"><span class="aviso-icono" aria-hidden="true">' + I.toque + '</span><h3>Pendiente del ' + esc(Cuaderno.miLista.fechaLarga(anterior.fecha)) + '</h3></div>' +
          '  <p class="texto-pendiente">' + esc(anterior.pendientes) + '</p>' +
          '  <button type="button" class="boton boton-secundario boton-chico" id="pendiente-hecho" data-fecha="' + anterior.fecha + '">✓ Ya lo hice</button>' +
          '</section>'
        : '';
      return '' +
        '<section class="cabecera-lista">' +
        '  <div class="fecha-lista">' +
        '    <p class="saludo-fecha"><strong>' + esc(Cuaderno.miLista.textoDia(fecha)) + '</strong></p>' +
        '    <label class="cambiar-fecha"><span>Cambiar día</span><input type="date" id="fecha-nota" value="' + fecha + '" max="' + hoy + '"></label>' +
        '  </div>' +
        '</section>' +
        bloqueAnterior +
        '<form class="tarjeta" id="form-nota" novalidate>' +
        CAMPOS.map(function (c) {
          return '<label class="campo"><span>' + c.titulo + '</span>' +
            '<textarea id="nota-' + c.k + '" data-campo="' + c.k + '" rows="3" maxlength="' + Almacen.LIMITE_NOTA + '" placeholder="' + esc(c.ayuda) + '">' + esc(n[c.k]) + '</textarea></label>';
        }).join('') +
        '  <p class="estado-guardado" id="estado-nota" aria-live="polite">' + (Almacen.nota(g.id, fecha) ? '✓ Nota guardada. Lo que cambies se guarda solo.' : 'Escribe y se guarda sola en este dispositivo.') + '</p>' +
        '  <button type="submit" class="boton boton-bloque">Listo</button>' +
        '</form>' +
        (Almacen.nota(g.id, fecha)
          ? '<section class="tarjeta zona-borrar"><h2>Borrar nota</h2><p>No se puede deshacer.</p>' +
            '<button type="button" class="boton boton-peligro-borde boton-bloque" id="borrar-nota">Borrar la nota del ' + esc(Cuaderno.miLista.fechaLarga(fecha)) + '</button></section>'
          : '');
    },
    alMostrar: function (contenedor, p) {
      var g = Almacen.grupo(p[0]);
      var form = contenedor.querySelector('#form-nota');
      if (!g || !form) return;
      var fecha = p[1] || Almacen.hoy();
      var estado = contenedor.querySelector('#estado-nota');
      var temporizador = null;

      function guardar() {
        clearTimeout(temporizador);
        temporizador = null;
        var campos = {};
        form.querySelectorAll('textarea').forEach(function (t) { campos[t.getAttribute('data-campo')] = t.value; });
        var previa = Almacen.nota(g.id, fecha);
        campos.hecho = previa ? previa.hecho : false;
        var r = Almacen.guardarNota(g.id, fecha, campos);
        if (!r.ok) { estado.textContent = r.error; estado.className = 'estado-guardado estado-error'; return r; }
        estado.textContent = !r.guardado ? 'No se pudo guardar en este dispositivo.' : (r.nota ? '✓ Guardada en este dispositivo.' : 'Nota vacía: no se guarda.');
        estado.className = 'estado-guardado ' + (r.guardado ? 'estado-ok' : 'estado-error');
        return r;
      }
      form.addEventListener('input', function () {
        clearTimeout(temporizador);
        temporizador = setTimeout(guardar, 500);
      });
      form.addEventListener('focusout', function () { if (temporizador) guardar(); });
      window.addEventListener('hashchange', function salir() { window.removeEventListener('hashchange', salir); if (temporizador) guardar(); });
      form.addEventListener('submit', function (e) {
        e.preventDefault();
        var r = guardar();
        if (!r.ok) return;
        if (r.nota) Cuaderno.misGrupos.avisarGuardado(r, 'Nota de ' + g.nombre + ' guardada.');
        Cuaderno.ir('mi-diario/' + g.id);
      });
      contenedor.querySelector('#fecha-nota').addEventListener('change', function (e) {
        if (temporizador) guardar();
        var nueva = e.target.value;
        if (Almacen.esFecha(nueva) && nueva <= Almacen.hoy()) Cuaderno.ir('mi-nota/' + g.id + '/' + nueva);
      });
      var hecho = contenedor.querySelector('#pendiente-hecho');
      if (hecho) {
        hecho.addEventListener('click', function () {
          var r = Almacen.marcarPendiente(g.id, hecho.getAttribute('data-fecha'), true);
          Cuaderno.misGrupos.avisarGuardado(r, 'Pendiente marcado como hecho.');
          contenedor.querySelector('.pendiente-anterior').remove();
        });
      }
      var borrar = contenedor.querySelector('#borrar-nota');
      if (borrar) {
        borrar.addEventListener('click', function () {
          Cuaderno.misGrupos.confirmarEnLinea(borrar, {
            pregunta: '¿Borrar la nota de ' + g.nombre + ' del ' + Cuaderno.miLista.fechaLarga(fecha) + '?',
            textoSi: 'Sí, borrar',
            alSi: function () {
              clearTimeout(temporizador);
              temporizador = null;
              var r = Almacen.borrarNota(g.id, fecha);
              if (!r.ok) { Cuaderno.aviso(r.error); return; }
              Cuaderno.misGrupos.avisarGuardado(r, 'Nota borrada.');
              Cuaderno.ir('mi-diario/' + g.id);
            }
          });
        });
      }
    }
  });

  window.CuadernoDiario = { resaltar: resaltar };
})();
