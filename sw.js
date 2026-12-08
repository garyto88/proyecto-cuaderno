/*
 * Service worker de Proyecto Cuaderno.
 *
 * Estrategia "primero la red": si hay internet se baja la versión más nueva
 * (así los cambios publicados se ven de inmediato) y se guarda una copia;
 * si no hay internet, se usa la copia guardada.
 *
 * Al agregar un archivo nuevo (por ejemplo js/pantallas/lista.js), súmalo a
 * ARCHIVOS y cambia VERSION para que quede disponible sin conexión desde el inicio.
 * (Aunque no lo agregues, se guarda la primera vez que se abre con internet.)
 */
var VERSION = 'cuaderno-v21';

var ARCHIVOS = [
  './',
  './index.html',
  './manifest.webmanifest',
  './css/estilos.css',
  './js/config.js',
  './js/datos.js',
  './js/app.js',
  './js/calculos.js',
  './js/almacen.js',
  './js/listas.js',
  './js/reporte.js',
  './js/pantallas/bienvenida.js',
  './js/pantallas/entrada.js',
  './js/pantallas/hoy.js',
  './js/pantallas/grupos.js',
  './js/pantallas/mis-grupos.js',
  './js/pantallas/mi-importar.js',
  './js/pantallas/mi-lista.js',
  './js/pantallas/mi-respaldo.js',
  './js/pantallas/reporte.js',
  './js/pantallas/mi-diario.js',
  './js/pantallas/calendario.js',
  './ejemplos/plantilla-lista-alumnos.xlsx',
  './js/pantallas/lista.js',
  './js/pantallas/evaluar.js',
  './js/pantallas/criterios.js',
  './js/pantallas/captura.js',
  './js/pantallas/trimestre.js',
  './js/pantallas/apoyo.js',
  './js/planeacion-ejemplo.js',
  './js/pantallas/planeacion.js',
  './ejemplos/planeacion-tecnologia-2.docx',
  './js/examen-ejemplo.js',
  './js/pantallas/examenes.js',
  './ejemplos/examen-ejemplo.pdf',
  './js/pantallas/planear.js',
  './js/pantallas/precios.js',
  './js/pantallas/mas.js',
  './imagenes/pantallas/mi-dia.webp',
  './imagenes/pantallas/pase-de-lista.webp',
  './imagenes/pantallas/trimestre.webp',
  './imagenes/pantallas/reporte.webp',
  './iconos/icono.svg',
  './iconos/icono-192.png',
  './iconos/icono-512.png',
  './iconos/icono-maskable-512.png',
  './iconos/apple-touch-icon.png'
];

self.addEventListener('install', function (evento) {
  evento.waitUntil(
    caches.open(VERSION)
      .then(function (cache) { return cache.addAll(ARCHIVOS); })
      .then(function () { return self.skipWaiting(); })
  );
});

self.addEventListener('activate', function (evento) {
  evento.waitUntil(
    caches.keys().then(function (nombres) {
      return Promise.all(nombres
        .filter(function (n) { return n !== VERSION; })
        .map(function (n) { return caches.delete(n); }));
    }).then(function () { return self.clients.claim(); })
  );
});

self.addEventListener('fetch', function (evento) {
  var peticion = evento.request;
  if (peticion.method !== 'GET') return;
  var url = new URL(peticion.url);
  // Solo archivos de la propia página y de la CDN de librerías (cdn.jsdelivr.net).
  var esPropia = url.origin === self.location.origin;
  var esCdn = url.hostname === 'cdn.jsdelivr.net';
  if (!esPropia && !esCdn) return;

  evento.respondWith(
    fetch(peticion).then(function (respuesta) {
      if (respuesta && (respuesta.ok || respuesta.type === 'opaque')) {
        var copia = respuesta.clone();
        caches.open(VERSION).then(function (cache) { cache.put(peticion, copia); });
      }
      return respuesta;
    }).catch(function () {
      return caches.match(peticion, { ignoreSearch: esPropia }).then(function (guardada) {
        if (guardada) return guardada;
        // Sin internet y sin copia: para navegaciones, entrega la página principal.
        if (peticion.mode === 'navigate') return caches.match('./index.html');
        return new Response('', { status: 503, statusText: 'Sin conexión' });
      });
    })
  );
});
