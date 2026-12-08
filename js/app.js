/*
 * Proyecto Cuaderno — núcleo de la maqueta.
 *
 * Cómo funciona:
 * - Es una sola página. La pantalla visible depende de la dirección después de "#/".
 *   Ejemplo: index.html#/hoy  ·  index.html#/lista/2B
 * - Cada pantalla vive en su propio archivo dentro de js/pantallas/ y se registra así:
 *
 *     Cuaderno.registrar('hoy', {
 *       titulo: 'Mi día',          // texto de la barra superior (puede ser función de params)
 *       seccion: 'hoy',            // botón de la barra inferior que se marca
 *       regresar: 'evaluar',       // (opcional) ruta del botón "Regresar"; 'atras' = pantalla anterior
 *       sinNavegacion: false,      // (opcional) true oculta barras (pantalla de entrada)
 *       datosReales: false,        // (opcional) true = usa los datos del maestro (js/almacen.js):
 *                                  //   la etiqueta de arriba dice "Mis datos" en lugar de "Demo"
 *       render(params) { return '<p>HTML</p>'; },        // devuelve el HTML
 *       alMostrar(contenedor, params) { ... }            // (opcional) eventos y ajustes
 *     });
 *
 * - Para enlazar a otra pantalla basta con <a href="#/ruta">.
 * - Todo texto que venga de datos debe pasar por Cuaderno.esc() antes de ponerlo en HTML.
 */
(function () {
  'use strict';

  var pantallas = {};
  var RUTA_INICIAL = 'entrada';

  // Pantallas planeadas que todavía no existen: mientras no se registren, muestran
  // "Próximamente" (con este título) en lugar de "No encontrada".
  var RUTAS_PLANEADAS = {
  };
  var eventoInstalacion = null;
  var temporizadorAviso = null;

  var App = {
    /** Registra una pantalla. */
    registrar: function (nombre, definicion) {
      pantallas[nombre] = definicion;
    },

    /** ¿Ya existe esa pantalla? Sirve para marcar "Próximamente" en los menús. */
    existe: function (ruta) {
      var nombre = String(ruta || '').split('/')[0];
      return Object.prototype.hasOwnProperty.call(pantallas, nombre);
    },

    /** Cambia de pantalla. ruta sin "#/": 'hoy', 'lista/2B' */
    ir: function (ruta) {
      var destino = '#/' + ruta;
      if (location.hash === destino) {
        mostrar();
      } else {
        location.hash = destino;
      }
    },

    /** Escapa texto para meterlo en HTML sin riesgos. */
    esc: function (texto) {
      return String(texto == null ? '' : texto)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
    },

    /** Muestra un aviso breve en la parte de abajo (se lee también con lector de pantalla). */
    aviso: function (mensaje, milisegundos) {
      var caja = document.getElementById('aviso-flotante');
      if (!caja) return;
      caja.textContent = mensaje;
      caja.classList.add('visible');
      clearTimeout(temporizadorAviso);
      temporizadorAviso = setTimeout(function () {
        caja.classList.remove('visible');
      }, milisegundos || 3200);
    },

    /** Bloque estándar para funciones que todavía no están en la maqueta. */
    proximamente: function (texto) {
      return '' +
        '<section class="tarjeta tarjeta-vacia">' +
        '  <svg class="ilustracion" viewBox="0 0 64 64" aria-hidden="true">' +
        '    <rect x="12" y="8" width="40" height="48" rx="5"/>' +
        '    <path d="M20 20h24M20 28h24M20 36h14"/>' +
        '    <circle cx="46" cy="46" r="9" class="acento"/><path d="M46 41v5l3 2" class="acento-trazo"/>' +
        '  </svg>' +
        '  <h2>Próximamente</h2>' +
        '  <p>' + App.esc(texto || 'Esta parte de la demostración todavía se está preparando.') + '</p>' +
        '</section>';
    },

    /**
     * Lista de accesos (se usa en los menús de Evaluar, Planear y Más).
     * Cada opción: { titulo, detalle, icono (SVG), ruta } o, para acciones sin pantalla,
     * { titulo, detalle, icono, id } (se dibuja como botón y la pantalla le pone el evento).
     */
    menu: function (opciones) {
      return '<ul class="lista-menu">' + opciones.map(function (op) {
        var interior = '' +
          '<span class="opcion-icono" aria-hidden="true">' + (op.icono || '') + '</span>' +
          '<span class="opcion-texto"><strong>' + App.esc(op.titulo) + '</strong>' +
          (op.detalle ? '<small>' + App.esc(op.detalle) + '</small>' : '') +
          (op.ruta && !App.existe(op.ruta) ? '<span class="insignia">Próximamente</span>' : '') + '</span>' +
          '<svg class="opcion-flecha" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 5l7 7-7 7"/></svg>';
        if (op.ruta) {
          return '<li><a class="opcion-menu" href="#/' + App.esc(op.ruta) + '">' + interior + '</a></li>';
        }
        return '<li><button type="button" class="opcion-menu"' +
          (op.id ? ' id="' + App.esc(op.id) + '"' : '') + '>' + interior + '</button></li>';
      }).join('') + '</ul>';
    },

    /** Instalación en el celular (Android/Chrome). En iPhone se explica a mano. */
    puedeInstalar: function () { return !!eventoInstalacion; },
    estaInstalada: function () {
      return window.matchMedia('(display-mode: standalone)').matches || window.navigator.standalone === true;
    },
    instalar: function () {
      if (!eventoInstalacion) return Promise.resolve(false);
      eventoInstalacion.prompt();
      return eventoInstalacion.userChoice.then(function (r) {
        eventoInstalacion = null;
        return r && r.outcome === 'accepted';
      });
    }
  };

  /** Íconos de línea (24×24) para menús y tarjetas. Toman el color del texto. */
  function icono(trazos) {
    return '<svg viewBox="0 0 24 24" aria-hidden="true">' + trazos + '</svg>';
  }
  App.iconos = {
    balanza: icono('<path d="M12 4v16M7 20h10M5 7h14"/><path d="M5 7l-2.5 6a2.5 2.5 0 005 0zM19 7l-2.5 6a2.5 2.5 0 005 0z"/>'),
    toque: icono('<path d="M9.5 11V5.5a1.5 1.5 0 013 0V11"/><path d="M12.5 10.5V9a1.5 1.5 0 013 0v2M15.5 10.5a1.5 1.5 0 013 0V15a6 6 0 01-6 6h-1a5 5 0 01-4-2l-3-4a1.5 1.5 0 012.3-1.9L9.5 15"/>'),
    tabla: icono('<rect x="3.5" y="4.5" width="17" height="15" rx="2"/><path d="M3.5 9.5h17M3.5 14.5h17M9.5 4.5v15"/>'),
    apoyo: icono('<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>'),
    libreta: icono('<rect x="5" y="3.5" width="14" height="17" rx="2"/><path d="M9 8h6M9 12h6M9 16h3.5M3.5 7.5H6M3.5 12H6M3.5 16.5H6"/>'),
    examen: icono('<path d="M6 3.5h8.5L19 8v12.5H6z"/><path d="M14.5 3.5V8H19M9 12l1.5 1.5L13 11M9 17h6.5"/>'),
    etiqueta: icono('<path d="M3.5 12.5V5a1.5 1.5 0 011.5-1.5h7.5l8 8-9 9z"/><circle cx="8" cy="8" r="1.5"/>'),
    celular: icono('<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M10.5 18.5h3"/>'),
    info: icono('<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.6v.2"/>'),
    grupo: icono('<circle cx="9" cy="8.5" r="3.2"/><path d="M3 19.5c0-3.3 2.7-5.5 6-5.5s6 2.2 6 5.5"/><circle cx="17" cy="9.5" r="2.5"/><path d="M16.5 14.2c2.6.2 4.5 2 4.5 4.8"/>'),
    lista: icono('<path d="M9 6.5h11M9 12h11M9 17.5h11"/><path d="M3.5 6.5l1.2 1.2L7 5.4M3.5 12l1.2 1.2L7 10.9M3.5 17.5l1.2 1.2L7 16.4"/>'),
    alerta: icono('<path d="M12 3.5l9 16H3z"/><path d="M12 10v4.5M12 17.3v.2"/>'),
    descarga: icono('<path d="M12 4v11M7.5 10.5L12 15l4.5-4.5M5 19.5h14"/>'),
    subir: icono('<path d="M12 15V4M7.5 8.5L12 4l4.5 4.5M5 19.5h14"/>')
  };

  window.Cuaderno = App;

  // ---------- Enrutador ----------

  function leerRuta() {
    var h = location.hash.replace(/^#\/?/, '');
    var partes = h.split('/').filter(Boolean).map(function (p) {
      try { return decodeURIComponent(p); } catch (e) { return p; }
    });
    return { nombre: partes[0] || RUTA_INICIAL, params: partes.slice(1) };
  }

  function mostrar() {
    var ruta = leerRuta();
    var def = pantallas[ruta.nombre];
    var contenedor = document.getElementById('contenido');
    var titulo = document.getElementById('titulo-pantalla');
    var regresar = document.getElementById('boton-regresar');

    if (!def && RUTAS_PLANEADAS[ruta.nombre]) {
      def = {
        titulo: RUTAS_PLANEADAS[ruta.nombre],
        seccion: null,
        regresar: 'atras',
        render: function () { return App.proximamente(); }
      };
    }

    if (!def) {
      def = {
        titulo: 'No encontrada',
        seccion: null,
        render: function () {
          return '<section class="tarjeta tarjeta-vacia"><h2>No encontramos esa pantalla</h2>' +
            '<p>Puede que el enlace esté incompleto.</p>' +
            '<a class="boton" href="#/hoy">Ir a Mi día</a></section>';
        }
      };
    }

    var textoTitulo = typeof def.titulo === 'function' ? def.titulo(ruta.params) : def.titulo;
    titulo.textContent = textoTitulo || 'Proyecto Cuaderno';
    document.title = (textoTitulo ? textoTitulo + ' · ' : '') + 'Proyecto Cuaderno';

    document.body.classList.toggle('sin-navegacion', !!def.sinNavegacion);
    actualizarModo(!!(typeof def.datosReales === 'function' ? def.datosReales(ruta.params) : def.datosReales));

    var destinoRegresar = typeof def.regresar === 'function' ? def.regresar(ruta.params) : def.regresar;
    if (destinoRegresar) {
      regresar.hidden = false;
      regresar.onclick = function () {
        // 'atras' = pantalla anterior (si se llegó desde la app); si no, Mi día.
        if (destinoRegresar === 'atras') {
          if (cambiosInternos > 0) history.back();
          else App.ir('hoy');
        } else {
          App.ir(destinoRegresar);
        }
      };
    } else {
      regresar.hidden = true;
      regresar.onclick = null;
    }

    var enlaces = document.querySelectorAll('#navegacion a');
    for (var i = 0; i < enlaces.length; i++) {
      var activa = enlaces[i].getAttribute('data-seccion') === def.seccion;
      enlaces[i].classList.toggle('activa', activa);
      if (activa) enlaces[i].setAttribute('aria-current', 'page');
      else enlaces[i].removeAttribute('aria-current');
    }

    // Contenedor nuevo en cada cambio de pantalla: así los eventos que una pantalla agrega
    // con contenedor.addEventListener(...) no se acumulan ni se disparan en la siguiente.
    var limpio = contenedor.cloneNode(false);
    contenedor.parentNode.replaceChild(limpio, contenedor);
    contenedor = limpio;

    try {
      contenedor.innerHTML = def.render(ruta.params) || '';
      if (typeof def.alMostrar === 'function') def.alMostrar(contenedor, ruta.params);
    } catch (error) {
      console.error('Error al mostrar la pantalla "' + ruta.nombre + '":', error);
      contenedor.innerHTML = '<section class="tarjeta tarjeta-vacia"><h2>Algo salió mal</h2>' +
        '<p>Esta pantalla tuvo un problema. Intenta de nuevo o vuelve al inicio.</p>' +
        '<a class="boton" href="#/hoy">Ir a Mi día</a></section>';
    }

    window.scrollTo(0, 0);
    // Mueve el foco al título para que el lector de pantalla anuncie el cambio,
    // sin hacerlo en la primera carga (no interesa robar el foco al abrir).
    if (mostrar.yaMostro) {
      try { titulo.focus({ preventScroll: true }); } catch (e) { titulo.focus(); }
    }
    mostrar.yaMostro = true;
  }

  /**
   * Etiqueta de arriba ("Demo" o "Mis datos") y destino de la pestaña Grupos:
   * en modo real abre "Mis grupos reales"; en la demostración, los grupos inventados.
   */
  function actualizarModo(datosReales) {
    var etiqueta = document.getElementById('etiqueta-modo');
    if (etiqueta) {
      etiqueta.textContent = datosReales ? 'Mis datos' : 'Demo';
      etiqueta.title = datosReales ? 'Tus datos, guardados solo en este dispositivo' : 'Maqueta con datos inventados';
      etiqueta.classList.toggle('etiqueta-real', datosReales);
    }
    var enlaceGrupos = document.querySelector('#navegacion a[data-seccion="grupos"]');
    if (enlaceGrupos && window.Almacen) {
      enlaceGrupos.setAttribute('href', window.Almacen.modo() === 'real' ? '#/mis-grupos' : '#/grupos');
    }
  }
  document.addEventListener('cuaderno:modo', function () { actualizarModo(document.getElementById('etiqueta-modo').classList.contains('etiqueta-real')); });

  var cambiosInternos = 0;
  window.addEventListener('hashchange', function () { cambiosInternos++; mostrar(); });
  document.addEventListener('DOMContentLoaded', mostrar);

  // ---------- Instalación (PWA) ----------

  window.addEventListener('beforeinstallprompt', function (e) {
    e.preventDefault();
    eventoInstalacion = e;
    document.dispatchEvent(new CustomEvent('cuaderno:instalable'));
  });

  window.addEventListener('appinstalled', function () {
    eventoInstalacion = null;
    App.aviso('¡Listo! Proyecto Cuaderno quedó instalado.');
  });

  if ('serviceWorker' in navigator && location.protocol !== 'file:') {
    window.addEventListener('load', function () {
      navigator.serviceWorker.register('sw.js').catch(function (err) {
        console.warn('No se pudo activar el modo sin conexión:', err);
      });
    });
  }
})();
