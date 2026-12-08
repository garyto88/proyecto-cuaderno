/*
 * Mis grupos reales (fase 2): los grupos y alumnos del maestro, guardados SOLO en este dispositivo.
 *
 * Rutas:
 *   #/mis-grupos                         lista de grupos reales y aviso de privacidad
 *   #/mi-grupo-nuevo                     crear grupo
 *   #/mi-grupo-editar/<grupoId>          cambiar nombre, asignatura y color; borrar grupo
 *   #/mi-grupo/<grupoId>                 alumnos del grupo
 *   #/mi-agregar/<grupoId>               agregar alumnos escribiendo o pegando la lista
 *   #/mi-alumno/<grupoId>/<alumnoId>     editar o borrar un alumno
 *
 * Usa window.Almacen (js/almacen.js) y window.Listas (js/listas.js).
 * Estas pantallas llevan datosReales: true → la etiqueta de arriba dice "Mis datos" en lugar de "Demo".
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  var ICONO_CANDADO = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/><circle cx="12" cy="15.5" r="1.3"/></svg>';
  var ICONO_MAS = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 5v14M5 12h14"/></svg>';
  var ICONO_LAPIZ = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>';
  var ICONO_BOTE = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4.5 7h15M9.5 7V4.5h5V7M6.5 7l1 13h9l1-13M10 11v6M14 11v6"/></svg>';

  /** Aviso fijo de privacidad, con detalles plegables. */
  function avisoPrivacidad(abierto) {
    var bloqueado = !Almacen.disponible();
    return '' +
      '<details class="aviso-privado' + (bloqueado ? ' aviso-privado-error' : '') + '"' + (abierto || bloqueado ? ' open' : '') + '>' +
      '  <summary>' + (bloqueado ? I.alerta : ICONO_CANDADO) +
      '    <span>' + (bloqueado
        ? '<strong>Este navegador no deja guardar.</strong> Lo que captures se borrará al cerrar la página.'
        : '<strong>Tus datos se guardan solo en este dispositivo.</strong> No se envían a internet.') + '</span>' +
      '  </summary>' +
      '  <ul class="lista-simple">' +
      (bloqueado
        ? '<li>Suele pasar en el modo privado o incógnito. Abre la página en una ventana normal o instálala en tu celular.</li>'
        : '') +
      '    <li>Nadie más los ve: no hay cuentas ni servidor. Tampoco el autor de la app.</li>' +
      '    <li>Si borras los datos del navegador o desinstalas la app, <strong>se pierden</strong>. ' +
      (Cuaderno.existe('mi-respaldo') ? 'Descarga un <a href="#/mi-respaldo">respaldo</a> de vez en cuando.' : 'Conserva tu lista original de control escolar.') + '</li>' +
      '    <li>En iPhone, la app instalada en la pantalla de inicio y Safari guardan por separado: captura tus grupos desde donde la vayas a usar.</li>' +
      '    <li>Son datos de tus alumnos: usa un teléfono con bloqueo de pantalla.</li>' +
      '  </ul>' +
      '</details>';
  }

  /** Avisa si el último cambio no se pudo guardar. */
  function avisarGuardado(r, mensajeOk) {
    if (r.ok && r.guardado) Cuaderno.aviso(mensajeOk);
    else if (r.ok) Cuaderno.aviso('Hecho, pero NO se pudo guardar en este dispositivo: se perderá al cerrar.', 6000);
  }

  function noEncontrado(texto) {
    return '<section class="tarjeta tarjeta-vacia"><h2>' + esc(texto) + '</h2>' +
      '<p>Puede que lo hayas borrado o que el enlace esté incompleto.</p>' +
      '<a class="boton" href="#/mis-grupos">Ver mis grupos</a></section>';
  }

  /**
   * Confirmación dentro de la página (sin ventanas del sistema):
   * el botón se cambia por una pregunta con "Sí" y "Cancelar".
   */
  function confirmarEnLinea(boton, opciones) {
    var caja = document.createElement('div');
    caja.className = 'confirmar-linea';
    caja.setAttribute('role', 'group');
    caja.innerHTML = '<p><strong>' + esc(opciones.pregunta) + '</strong>' +
      (opciones.detalle ? '<br><span>' + esc(opciones.detalle) + '</span>' : '') + '</p>' +
      '<div class="clase-acciones">' +
      '  <button type="button" class="boton boton-peligro" data-si>' + esc(opciones.textoSi) + '</button>' +
      '  <button type="button" class="boton boton-secundario" data-no>Cancelar</button>' +
      '</div>';
    boton.hidden = true;
    boton.parentNode.insertBefore(caja, boton.nextSibling);
    caja.querySelector('[data-no]').focus();
    caja.querySelector('[data-no]').addEventListener('click', function () {
      caja.remove();
      boton.hidden = false;
      boton.focus();
    });
    caja.querySelector('[data-si]').addEventListener('click', opciones.alSi);
  }

  // ---------- Lista de grupos reales ----------

  Cuaderno.registrar('mis-grupos', {
    titulo: 'Mis grupos reales',
    seccion: 'grupos',
    datosReales: true,
    render: function () {
      var grupos = Almacen.grupos();
      var hayImportar = Cuaderno.existe('mi-importar');
      var tarjetas = grupos.map(function (g) {
        var n = Almacen.cuantosAlumnos(g.id);
        return '' +
          '<li><a class="tarjeta tarjeta-mi-grupo" href="#/mi-grupo/' + esc(g.id) + '">' +
          '  <span class="grupo-insignia" style="--color-grupo:' + esc(g.color) + '">' + esc(iniciales(g.nombre)) + '</span>' +
          '  <span class="mi-grupo-texto"><strong>' + esc(g.nombre) + '</strong>' +
          '    <small>' + (g.asignatura ? esc(g.asignatura) + ' · ' : '') + plural(n, 'alumno', 'alumnos') + '</small>' +
          (Almacen.lista(g.id, Almacen.hoy()) ? '<span class="marcas"><span class="marca marca-verde">✓ Lista de hoy</span></span>' : '') + '</span>' +
          '  <svg class="opcion-flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>' +
          '</a></li>';
      }).join('');

      var cuerpo = grupos.length
        ? '<ul class="lista-mis-grupos">' + tarjetas + '</ul>' +
          '<div class="clase-acciones acciones-mis-grupos">' +
          '  <a class="boton" href="#/mi-grupo-nuevo">' + ICONO_MAS + 'Nuevo grupo</a>' +
          (hayImportar ? '  <a class="boton boton-secundario" href="#/mi-importar">' + I.subir + 'Importar desde Excel</a>' : '') +
          '</div>'
        : '<section class="tarjeta tarjeta-vacia">' +
          '  <svg class="ilustracion" viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="12" width="44" height="40" rx="6"/><path d="M20 26h24M20 34h24M20 42h12"/><circle cx="48" cy="48" r="10" class="acento"/><path d="M48 43v10M43 48h10" class="acento-trazo"/></svg>' +
          '  <h2>Todavía no tienes grupos</h2>' +
          '  <p>Crea tu primer grupo y agrega a tus alumnos' + (hayImportar ? ' a mano o desde la lista en Excel de control escolar.' : ' escribiendo o pegando su lista.') + '</p>' +
          '  <div class="acciones-vacia">' +
          '    <a class="boton boton-bloque" href="#/mi-grupo-nuevo">' + ICONO_MAS + 'Crear mi primer grupo</a>' +
          (hayImportar ? '    <a class="boton boton-secundario boton-bloque" href="#/mi-importar">' + I.subir + 'Importar desde Excel</a>' : '') +
          '  </div>' +
          '</section>';

      return '' +
        avisoPrivacidad(grupos.length === 0) +
        recordatorioRespaldo(grupos.length) +
        cuerpo +
        (grupos.length && Cuaderno.existe('mi-respaldo')
          ? Cuaderno.menu([{ ruta: 'mi-respaldo', icono: I.descarga, titulo: 'Respaldo y Excel', detalle: 'Pasa tus datos a otro teléfono o descarga la asistencia' }])
          : '') +
        '<section class="tarjeta tarjeta-volver-demo">' +
        '  <h2>¿Quieres ver la demostración?</h2>' +
        '  <p>La demostración usa alumnos inventados. Tus grupos se quedan guardados aquí y puedes volver cuando quieras.</p>' +
        '  <button type="button" class="boton boton-secundario boton-bloque" id="volver-demo">Volver a la demostración</button>' +
        '</section>';
    },
    alMostrar: function (contenedor) {
      // Entrar aquí deja la app en modo "real": la pestaña Grupos abre esta pantalla.
      if (Almacen.modo() !== 'real') Almacen.ponerModo('real');
      contenedor.querySelector('#volver-demo').addEventListener('click', function () {
        Almacen.ponerModo('demo');
        Cuaderno.ir('grupos');
        Cuaderno.aviso('Estás en la demostración. Tus grupos siguen guardados.');
      });
    }
  });

  /** Aviso si hay listas guardadas y no hay respaldo reciente (más de 7 días). */
  function recordatorioRespaldo(hayGrupos) {
    if (!hayGrupos || !Cuaderno.existe('mi-respaldo') || !Almacen.disponible()) return '';
    var c = Almacen.cuenta();
    if (c.listas < 3) return '';
    var ultimo = Almacen.ultimoRespaldo();
    var dias = ultimo ? Math.floor((Date.now() - new Date(ultimo).getTime()) / 86400000) : null;
    if (dias !== null && dias < 7) return '';
    return '<p class="aviso-chico aviso-chico-ambar aviso-respaldo">' +
      (ultimo ? 'Tu último respaldo tiene ' + dias + ' días.' : 'Todavía no tienes un respaldo de tus listas.') +
      ' <a href="#/mi-respaldo">Descargar respaldo</a></p>';
  }

  /** Texto corto para la insignia: "1° A" → "1°A", "Electrónica 2B" → "E2B" (máx. 4 letras). */
  function iniciales(nombre) {
    var limpio = String(nombre).replace(/\s+/g, '');
    if (limpio.length <= 4) return limpio;
    var m = /(\d\s*°?\s*[A-Za-zÑñ])\b/.exec(nombre);
    if (m) return m[1].replace(/\s+/g, '');
    var palabras = String(nombre).split(/\s+/).filter(function (w) { return w && !/^(de|del|la|las|los|y|el)$/i.test(w); });
    return palabras.slice(0, 2).map(function (w) { return w.charAt(0).toLocaleUpperCase('es-MX'); }).join('');
  }

  // ---------- Crear y editar grupo ----------

  function formularioGrupo(g) {
    var color = g ? g.color : Almacen.COLORES[Almacen.grupos().length % Almacen.COLORES.length];
    return '' +
      '<form class="tarjeta" id="form-grupo" novalidate>' +
      '  <label class="campo"><span>Nombre del grupo</span>' +
      '    <input id="grupo-nombre" type="text" maxlength="' + Almacen.LIMITE_NOMBRE_GRUPO + '" autocomplete="off" placeholder="Ejemplo: 1° A" value="' + esc(g ? g.nombre : '') + '" required>' +
      '    <small class="ayuda-campo">Como lo llamas tú: "2° B", "3° A vespertino"…</small>' +
      '  </label>' +
      '  <div class="atajos-grupo" aria-label="Atajos para el nombre">' +
      '<span class="atajos-fila">' + ['1°', '2°', '3°'].map(function (gr) { return '<button type="button" class="chip" data-grado="' + gr + '" aria-label="Grado ' + gr + '">' + gr + '</button>'; }).join('') + '</span>' +
      '<span class="atajos-fila">' + ['A', 'B', 'C', 'D', 'E', 'F'].map(function (l) { return '<button type="button" class="chip" data-letra="' + l + '" aria-label="Grupo ' + l + '">' + l + '</button>'; }).join('') + '</span>' +
      '  </div>' +
      '  <label class="campo"><span>Asignatura <small class="opcional">(opcional)</small></span>' +
      '    <input id="grupo-asignatura" type="text" maxlength="40" autocomplete="off" placeholder="Ejemplo: Tecnología" value="' + esc(g ? g.asignatura : '') + '">' +
      '  </label>' +
      '  <fieldset class="campo campo-colores"><legend>Color</legend>' +
      '    <div class="colores">' +
      Almacen.COLORES.map(function (c, i) {
        return '<label class="color-opcion"><input type="radio" name="grupo-color" value="' + c + '"' + (c === color ? ' checked' : '') + '>' +
          '<span style="--color-grupo:' + c + '"><span class="solo-lector">Color ' + (i + 1) + '</span></span></label>';
      }).join('') +
      '    </div>' +
      '  </fieldset>' +
      '  <p class="error-campo" id="error-grupo" role="alert"></p>' +
      '  <button type="submit" class="boton boton-bloque">' + (g ? 'Guardar cambios' : 'Crear grupo') + '</button>' +
      '</form>';
  }

  function eventosFormularioGrupo(contenedor, alGuardar) {
    var form = contenedor.querySelector('#form-grupo');
    var nombre = contenedor.querySelector('#grupo-nombre');
    // Atajos: tocar "2°" y luego "B" escribe "2° B".
    contenedor.querySelector('.atajos-grupo').addEventListener('click', function (e) {
      var b = e.target.closest('.chip');
      if (!b) return;
      var m = /^([123]°)?\s*([A-Za-zÑñ])?$/.exec(Almacen.limpiar(nombre.value)) || [];
      var grado = b.getAttribute('data-grado') || m[1] || '';
      var letra = b.getAttribute('data-letra') || (m[2] ? m[2].toUpperCase() : '');
      nombre.value = [grado, letra].filter(Boolean).join(' ');
      contenedor.querySelector('#error-grupo').textContent = '';
    });
    nombre.addEventListener('input', function () { contenedor.querySelector('#error-grupo').textContent = ''; });
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var elegido = form.querySelector('input[name="grupo-color"]:checked');
      var r = alGuardar({
        nombre: nombre.value,
        asignatura: contenedor.querySelector('#grupo-asignatura').value,
        color: elegido ? elegido.value : undefined
      });
      if (!r.ok) {
        contenedor.querySelector('#error-grupo').textContent = r.error;
        nombre.focus();
      }
    });
  }

  Cuaderno.registrar('mi-grupo-nuevo', {
    titulo: 'Nuevo grupo',
    seccion: 'grupos',
    regresar: 'mis-grupos',
    datosReales: true,
    render: function () {
      return '<p class="intro">Después de crearlo podrás agregar a tus alumnos.</p>' + formularioGrupo(null);
    },
    alMostrar: function (contenedor) {
      eventosFormularioGrupo(contenedor, function (datos) {
        var r = Almacen.crearGrupo(datos);
        if (r.ok) {
          avisarGuardado(r, 'Grupo ' + r.grupo.nombre + ' creado.');
          Cuaderno.ir('mi-grupo/' + r.grupo.id);
        }
        return r;
      });
    }
  });

  Cuaderno.registrar('mi-grupo-editar', {
    titulo: 'Editar grupo',
    seccion: 'grupos',
    regresar: function (p) { return 'mi-grupo/' + p[0]; },
    datosReales: true,
    render: function (p) {
      var g = Almacen.grupo(p[0]);
      if (!g) return noEncontrado('No encontramos ese grupo');
      var n = Almacen.cuantosAlumnos(g.id);
      return formularioGrupo(g) +
        '<section class="tarjeta zona-borrar">' +
        '  <h2>Borrar grupo</h2>' +
        '  <p>Se borran el grupo, ' + (n ? 'sus ' + plural(n, 'alumno', 'alumnos') : 'su lista') + ' y su asistencia de este dispositivo. No se puede deshacer.</p>' +
        '  <button type="button" class="boton boton-peligro-borde boton-bloque" id="borrar-grupo">' + ICONO_BOTE + 'Borrar grupo ' + esc(g.nombre) + '</button>' +
        '</section>';
    },
    alMostrar: function (contenedor, p) {
      var g = Almacen.grupo(p[0]);
      if (!g) return;
      eventosFormularioGrupo(contenedor, function (datos) {
        var r = Almacen.editarGrupo(g.id, datos);
        if (r.ok) {
          avisarGuardado(r, 'Cambios guardados.');
          Cuaderno.ir('mi-grupo/' + g.id);
        }
        return r;
      });
      var boton = contenedor.querySelector('#borrar-grupo');
      boton.addEventListener('click', function () {
        var n = Almacen.cuantosAlumnos(g.id);
        confirmarEnLinea(boton, {
          pregunta: '¿Borrar ' + g.nombre + (n ? ' y sus ' + plural(n, 'alumno', 'alumnos') : '') + '?',
          detalle: 'No se puede deshacer.',
          textoSi: 'Sí, borrar',
          alSi: function () {
            var r = Almacen.borrarGrupo(g.id);
            if (!r.ok) { Cuaderno.aviso(r.error); return; }
            avisarGuardado(r, 'Se borró el grupo ' + g.nombre + '.');
            Cuaderno.ir('mis-grupos');
          }
        });
      });
    }
  });

  // ---------- Alumnos de un grupo ----------

  Cuaderno.registrar('mi-grupo', {
    titulo: function (p) {
      var g = Almacen.grupo(p[0]);
      return g ? g.nombre : 'Grupo';
    },
    seccion: 'grupos',
    regresar: 'mis-grupos',
    datosReales: true,
    render: function (p) {
      var g = Almacen.grupo(p[0]);
      if (!g) return noEncontrado('No encontramos ese grupo');
      var alumnos = Almacen.alumnosDe(g.id);
      var hayImportar = Cuaderno.existe('mi-importar');

      var cabecera = '' +
        '<section class="tarjeta">' +
        '  <div class="grupo-cabecera">' +
        '    <span class="grupo-insignia" style="--color-grupo:' + esc(g.color) + '">' + esc(iniciales(g.nombre)) + '</span>' +
        '    <div><h2>' + esc(g.nombre) + '</h2>' +
        '      <p class="nota">' + (g.asignatura ? esc(g.asignatura) + ' · ' : '') + plural(alumnos.length, 'alumno', 'alumnos') + '</p></div>' +
        '  </div>' +
        '  <div class="clase-acciones">' +
        (Cuaderno.existe('mi-lista') && alumnos.length
          ? '    <a class="boton boton-chico" href="#/mi-lista/' + esc(g.id) + '">' + I.lista + 'Pasar lista</a>' : '') +
        '    <a class="boton boton-chico' + (Cuaderno.existe('mi-lista') && alumnos.length ? ' boton-secundario' : '') + '" href="#/mi-agregar/' + esc(g.id) + '">' + ICONO_MAS + 'Agregar alumnos</a>' +
        (Cuaderno.existe('mi-historial') && alumnos.length && Almacen.fechasDeLista(g.id).length
          ? '    <a class="boton boton-secundario boton-chico" href="#/mi-historial/' + esc(g.id) + '">' + I.tabla + 'Asistencia</a>' : '') +
        (Cuaderno.existe('mi-diario')
          ? '    <a class="boton boton-secundario boton-chico" href="#/mi-diario/' + esc(g.id) + '">' + I.libreta + 'Diario de clase</a>' : '') +
        (Cuaderno.existe('mi-reportes') && alumnos.length
          ? '    <a class="boton boton-secundario boton-chico" href="#/mi-reportes/' + esc(g.id) + '">' + I.libreta + 'Reportes para papás</a>' : '') +
        '    <a class="boton boton-secundario boton-chico" href="#/mi-grupo-editar/' + esc(g.id) + '">' + ICONO_LAPIZ + 'Editar grupo</a>' +
        '  </div>' +
        (Almacen.lista(g.id, Almacen.hoy()) ? '  <p class="nota nota-lista-hoy">✓ Ya pasaste lista hoy.</p>' : '') +
        '</section>';

      if (!alumnos.length) {
        return cabecera +
          '<section class="tarjeta tarjeta-vacia">' +
          '  <h2>Agrega a tus alumnos</h2>' +
          '  <p>Escríbelos o pega la lista que ya tienes' + (hayImportar ? ', o súbela desde Excel.' : '.') + '</p>' +
          '  <div class="acciones-vacia">' +
          '    <a class="boton boton-bloque" href="#/mi-agregar/' + esc(g.id) + '">' + ICONO_MAS + 'Escribir o pegar la lista</a>' +
          (hayImportar ? '    <a class="boton boton-secundario boton-bloque" href="#/mi-importar/' + esc(g.id) + '">' + I.subir + 'Importar desde Excel</a>' : '') +
          '  </div>' +
          '</section>';
      }

      var filas = alumnos.map(function (a) {
        return '' +
          '<li class="fila-alumno fila-mi-alumno" data-buscar="' + esc(a.nombre.toLowerCase()) + '">' +
          '  <a href="#/mi-alumno/' + esc(g.id) + '/' + esc(a.id) + '" aria-label="Editar a ' + esc(a.nombre) + '">' +
          '    <span class="numero-lista">' + a.numero + '</span>' +
          '    <span class="fila-alumno-texto"><strong>' + esc(a.nombre) + '</strong></span>' +
          '    <svg class="icono-editar" viewBox="0 0 24 24" aria-hidden="true"><path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/></svg>' +
          '  </a>' +
          '</li>';
      }).join('');

      return cabecera +
        (alumnos.length > 8
          ? '<label class="buscador">' +
            '  <span class="solo-lector">Buscar alumno</span>' +
            '  <svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg>' +
            '  <input type="search" id="buscar-alumno" placeholder="Buscar alumno" autocomplete="off">' +
            '</label>'
          : '') +
        '<p class="nota">Toca un nombre para corregirlo, cambiar su número o darlo de baja.</p>' +
        '<ul class="lista-alumnos" id="lista-alumnos">' + filas + '</ul>' +
        '<p class="nota" id="sin-resultados" hidden>No hay alumnos con ese nombre.</p>' +
        '<details class="tarjeta mas-opciones">' +
        '  <summary>Ordenar la lista</summary>' +
        '  <p>Útil si agregaste alumnos al final o diste de baja a alguno.</p>' +
        '  <div class="dialogo-acciones">' +
        '    <button type="button" class="boton boton-secundario" id="ordenar-alfabetico">Ordenar por apellido y renumerar</button>' +
        '    <button type="button" class="boton boton-secundario" id="renumerar">Renumerar sin cambiar el orden</button>' +
        '  </div>' +
        '</details>';
    },
    alMostrar: function (contenedor, p) {
      var g = Almacen.grupo(p[0]);
      if (!g) return;
      var campo = contenedor.querySelector('#buscar-alumno');
      if (campo) {
        var sinAcentos = function (t) { return t.normalize('NFD').replace(/[̀-ͯ]/g, ''); };
        campo.addEventListener('input', function () {
          var texto = sinAcentos(campo.value.trim().toLowerCase());
          var visibles = 0;
          contenedor.querySelectorAll('.fila-alumno').forEach(function (fila) {
            var coincide = sinAcentos(fila.getAttribute('data-buscar')).indexOf(texto) !== -1;
            fila.hidden = !coincide;
            if (coincide) visibles++;
          });
          contenedor.querySelector('#sin-resultados').hidden = visibles > 0;
        });
      }
      [['#ordenar-alfabetico', 'ordenarYRenumerar', 'Lista ordenada por apellido y renumerada.', '¿Ordenar por apellido y cambiar los números de lista?'],
        ['#renumerar', 'renumerar', 'Lista renumerada del 1 en adelante.', '¿Cambiar los números para que queden 1, 2, 3… sin huecos?']]
        .forEach(function (op) {
          var boton = contenedor.querySelector(op[0]);
          if (!boton) return;
          boton.addEventListener('click', function () {
            confirmarEnLinea(boton, {
              pregunta: op[3],
              detalle: 'Hazlo solo si tus números no tienen que coincidir con los de control escolar.',
              textoSi: 'Sí, cambiar',
              alSi: function () {
                var r = Almacen[op[1]](g.id);
                if (!r.ok) { Cuaderno.aviso(r.error); return; }
                avisarGuardado(r, op[2]);
                Cuaderno.ir('mi-grupo/' + g.id);
              }
            });
          });
        });
    }
  });

  // ---------- Agregar alumnos escribiendo o pegando ----------

  function vistaPrevia(texto, convertir) {
    var r = Listas.interpretarTexto(texto);
    var nombres = r.alumnos.map(function (a) { return a.nombre; });
    var mayusculas = Listas.casiTodoMayusculas(nombres);
    var alumnos = r.alumnos.map(function (a) {
      return { nombre: convertir && mayusculas ? Listas.nombrePropio(a.nombre) : a.nombre, numero: a.numero };
    });
    return { alumnos: alumnos, ignorados: r.ignorados, mayusculas: mayusculas };
  }

  Cuaderno.registrar('mi-agregar', {
    titulo: 'Agregar alumnos',
    seccion: 'grupos',
    regresar: function (p) { return 'mi-grupo/' + p[0]; },
    datosReales: true,
    render: function (p) {
      var g = Almacen.grupo(p[0]);
      if (!g) return noEncontrado('No encontramos ese grupo');
      var n = Almacen.cuantosAlumnos(g.id);
      return '' +
        '<p class="intro">Grupo <strong>' + esc(g.nombre) + '</strong>' + (n ? ' · ya tiene ' + plural(n, 'alumno', 'alumnos') + '; los nuevos se agregan al final.' : '') + '</p>' +
        (Cuaderno.existe('mi-importar') ? '<p class="nota">¿La tienes en un archivo de Excel o CSV? <a href="#/mi-importar/' + esc(g.id) + '">Importar el archivo</a>.</p>' : '') +
        '<form class="tarjeta" id="form-agregar" novalidate>' +
        '  <label class="campo"><span>Nombres de tus alumnos, uno por renglón</span>' +
        '    <textarea id="texto-alumnos" rows="8" autocomplete="off" autocapitalize="words" spellcheck="false" placeholder="García López Ana Sofía&#10;Hernández Ruiz Diego&#10;…"></textarea>' +
        '    <small class="ayuda-campo">Escribe primero los apellidos, como en la lista oficial. También puedes <strong>copiar las columnas en Excel y pegarlas aquí</strong>: los números de lista se respetan.</small>' +
        '  </label>' +
        '  <label class="interruptor-linea" id="caja-mayusculas" hidden>' +
        '    <input type="checkbox" id="convertir-mayusculas" checked>' +
        '    <span>Cambiar MAYÚSCULAS a nombre propio <small>(GARCÍA LÓPEZ → García López)</small></span>' +
        '  </label>' +
        '  <div id="vista-previa" aria-live="polite"></div>' +
        '  <p class="error-campo" id="error-agregar" role="alert"></p>' +
        '  <button type="submit" class="boton boton-bloque" id="boton-agregar" disabled>Agregar alumnos</button>' +
        '</form>';
    },
    alMostrar: function (contenedor, p) {
      var g = Almacen.grupo(p[0]);
      if (!g) return;
      var area = contenedor.querySelector('#texto-alumnos');
      var casilla = contenedor.querySelector('#convertir-mayusculas');
      var cajaMay = contenedor.querySelector('#caja-mayusculas');
      var previa = contenedor.querySelector('#vista-previa');
      var boton = contenedor.querySelector('#boton-agregar');
      var error = contenedor.querySelector('#error-agregar');
      var actual = null;

      function actualizar() {
        actual = vistaPrevia(area.value, casilla.checked);
        var n = actual.alumnos.length;
        cajaMay.hidden = !actual.mayusculas;
        boton.disabled = n === 0;
        boton.textContent = n ? 'Agregar ' + plural(n, 'alumno', 'alumnos') : 'Agregar alumnos';
        error.textContent = '';
        if (!n && !actual.ignorados.length) { previa.innerHTML = ''; return; }
        var muestra = actual.alumnos.slice(0, 5);
        var existentes = Almacen.alumnosDe(g.id).map(function (a) { return a.nombre.toLowerCase(); });
        var vistos = {};
        var repetidos = actual.alumnos.filter(function (a) {
          var k = a.nombre.toLowerCase();
          var rep = existentes.indexOf(k) !== -1 || vistos[k];
          vistos[k] = true;
          return rep;
        });
        previa.innerHTML = '' +
          (n ? '<p class="resultado-ok">' + I.lista + '<span>Se agregarán <strong>' + plural(n, 'alumno', 'alumnos') + '</strong>.</span></p>' +
            '<ol class="previa-nombres">' + muestra.map(function (a) {
              return '<li>' + (a.numero ? '<span class="previa-numero">' + a.numero + '.</span> ' : '') + esc(a.nombre) + '</li>';
            }).join('') + (n > 5 ? '<li class="previa-mas">… y ' + plural(n - 5, 'más', 'más') + '</li>' : '') + '</ol>' : '') +
          (repetidos.length ? '<p class="aviso-chico aviso-chico-ambar">Ojo: ' + esc(repetidos.slice(0, 3).map(function (a) { return a.nombre; }).join(', ')) +
            (repetidos.length > 3 ? ' y otros' : '') + (repetidos.length === 1 ? ' ya está' : ' ya están') + ' en la lista. Revisa que no lo agregues dos veces.</p>' : '') +
          (actual.ignorados.length ? '<p class="aviso-chico">' + (actual.ignorados.length === 1 ? 'Se saltará ' : 'Se saltarán ') + plural(actual.ignorados.length, 'renglón', 'renglones') + ' (' +
            esc(resumenIgnorados(actual.ignorados)) + ').</p>' : '');
      }

      area.addEventListener('input', actualizar);
      casilla.addEventListener('change', actualizar);
      contenedor.querySelector('#form-agregar').addEventListener('submit', function (e) {
        e.preventDefault();
        actualizar();
        if (!actual.alumnos.length) return;
        var r = Almacen.agregarAlumnos(g.id, actual.alumnos);
        if (!r.ok) { error.textContent = r.error; return; }
        avisarGuardado(r, 'Se agregaron ' + plural(r.agregados, 'alumno', 'alumnos') + ' a ' + g.nombre + '.');
        Cuaderno.ir('mi-grupo/' + g.id);
      });
      area.focus();
    }
  });

  function resumenIgnorados(lista) {
    var motivos = { encabezado: 'encabezados', 'sin letras': 'sin nombre', 'sin nombre': 'sin nombre', 'muy largo': 'muy largos' };
    var vistos = {};
    lista.forEach(function (x) { vistos[motivos[x.motivo] || x.motivo] = true; });
    return Object.keys(vistos).join(', ');
  }

  // ---------- Editar o borrar un alumno ----------

  Cuaderno.registrar('mi-alumno', {
    titulo: 'Alumno',
    seccion: 'grupos',
    regresar: function (p) { return 'mi-grupo/' + p[0]; },
    datosReales: true,
    render: function (p) {
      var g = Almacen.grupo(p[0]);
      var a = Almacen.alumno(p[1]);
      if (!g || !a || a.grupoId !== g.id) return noEncontrado('No encontramos a ese alumno');
      return '' +
        '<p class="intro">Grupo <strong>' + esc(g.nombre) + '</strong></p>' +
        '<form class="tarjeta" id="form-alumno" novalidate>' +
        '  <div class="campos-numero-nombre">' +
        '    <label class="campo"><span>N.° de lista</span>' +
        '      <input id="alumno-numero" type="number" inputmode="numeric" min="1" max="999" step="1" value="' + a.numero + '" required></label>' +
        '    <label class="campo"><span>Nombre completo</span>' +
        '      <input id="alumno-nombre" type="text" maxlength="' + Almacen.LIMITE_NOMBRE_ALUMNO + '" autocomplete="off" autocapitalize="words" spellcheck="false" value="' + esc(a.nombre) + '" required></label>' +
        '  </div>' +
        '  <p class="error-campo" id="error-alumno" role="alert"></p>' +
        '  <button type="submit" class="boton boton-bloque">Guardar cambios</button>' +
        '</form>' +
        '<section class="tarjeta zona-borrar">' +
        '  <h2>Dar de baja</h2>' +
        '  <p>Se quita de la lista de este grupo, con su historial de asistencia. Los demás conservan su número.</p>' +
        '  <button type="button" class="boton boton-peligro-borde boton-bloque" id="borrar-alumno">' + ICONO_BOTE + 'Quitar de la lista</button>' +
        '</section>';
    },
    alMostrar: function (contenedor, p) {
      var g = Almacen.grupo(p[0]);
      var a = Almacen.alumno(p[1]);
      if (!g || !a || a.grupoId !== g.id) return;
      var error = contenedor.querySelector('#error-alumno');
      contenedor.querySelector('#form-alumno').addEventListener('submit', function (e) {
        e.preventDefault();
        var r = Almacen.editarAlumno(a.id, {
          nombre: contenedor.querySelector('#alumno-nombre').value,
          numero: contenedor.querySelector('#alumno-numero').value
        });
        if (!r.ok) { error.textContent = r.error; return; }
        avisarGuardado(r, 'Cambios guardados.');
        Cuaderno.ir('mi-grupo/' + g.id);
      });
      contenedor.querySelectorAll('#form-alumno input').forEach(function (c) {
        c.addEventListener('input', function () { error.textContent = ''; });
      });
      var boton = contenedor.querySelector('#borrar-alumno');
      boton.addEventListener('click', function () {
        confirmarEnLinea(boton, {
          pregunta: '¿Quitar a ' + a.nombre + ' de ' + g.nombre + '?',
          detalle: 'No se puede deshacer.',
          textoSi: 'Sí, quitar',
          alSi: function () {
            var r = Almacen.borrarAlumno(a.id);
            if (!r.ok) { Cuaderno.aviso(r.error); return; }
            avisarGuardado(r, 'Se quitó a ' + a.nombre + ' de la lista.');
            Cuaderno.ir('mi-grupo/' + g.id);
          }
        });
      });
    }
  });

  // Para otras pantallas (P17b, P18…).
  Cuaderno.misGrupos = { avisoPrivacidad: avisoPrivacidad, avisarGuardado: avisarGuardado, confirmarEnLinea: confirmarEnLinea, iniciales: iniciales, noEncontrado: noEncontrado };
})();
