/*
 * Planes y precios (#/precios): precio de prueba de $99 MXN al mes, qué incluye
 * y botón "Me interesa" que abre la encuesta (URL_ENCUESTA en js/config.js).
 * No se cobra nada: la página sirve para preguntar a los docentes si pagarían.
 */
(function () {
  var esc = Cuaderno.esc;
  var PRECIO = 99;

  var INCLUYE = [
    'Pase de lista con un toque por alumno, también sin internet.',
    'Tus criterios y porcentajes: la app saca la calificación del trimestre y te la da en Excel.',
    'La lista de alumnos que necesitan apoyo, con un mensaje listo para la familia.',
    'Planeaciones con Inicio, Desarrollo y Cierre, para descargar en Word.',
    'Exámenes listos para imprimir, con hoja de respuestas y clave.'
  ];

  var SEMANA = [
    ['Pasas lista en papel y después la capturas.', 'La marcas una vez, en el salón.'],
    ['Sacas promedios con calculadora al cierre del trimestre.', 'El promedio se actualiza con cada calificación que capturas.'],
    ['Armas la planeación desde cero.', 'Partes de un borrador y lo ajustas a tu grupo.'],
    ['Pasas el examen a limpio y haces la clave a mano.', 'Lo imprimes con hoja de respuestas y clave.']
  ];

  /** Enlace de la encuesta, o '' si Edgar todavía no lo pone en js/config.js. */
  function urlEncuesta() {
    var u = (typeof URL_ENCUESTA === 'string' ? URL_ENCUESTA : '').trim();
    if (!u) return '';
    return /^https?:\/\//i.test(u) ? u : 'https://' + u;
  }

  var palomita = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>';

  Cuaderno.registrar('precios', {
    titulo: 'Planes y precios',
    seccion: 'mas',
    regresar: 'atras',
    render: function () {
      var url = urlEncuesta();
      var boton = url
        ? '<a class="boton boton-bloque boton-grande" id="me-interesa" href="' + esc(url) + '" target="_blank" rel="noopener">Me interesa</a>'
        : '<button type="button" class="boton boton-bloque boton-grande" id="me-interesa">Me interesa</button>';
      return '' +
        '<p class="intro">Así costaría la app cuando esté terminada. Hoy es una demostración y no se cobra nada.</p>' +
        '<section class="plan-precio" aria-labelledby="nombre-plan">' +
        '  <p class="plan-etiqueta">Precio de prueba</p>' +
        '  <h2 id="nombre-plan">Plan Docente</h2>' +
        '  <p class="plan-cifra"><span class="plan-moneda">$</span>' + PRECIO + '<span class="plan-periodo">MXN<br>al mes</span></p>' +
        '  <p class="plan-dia">Unos $' + (PRECIO / 30).toFixed(2) + ' al día.</p>' +
        '  <h3>Incluye</h3>' +
        '  <ul class="plan-incluye">' + INCLUYE.map(function (t) { return '<li>' + palomita + '<span>' + esc(t) + '</span></li>'; }).join('') + '</ul>' +
        '</section>' +
        '<h3 class="titulo-seccion">Lo que cambia en tu semana</h3>' +
        '<div class="comparacion-semana">' +
        '  <div class="comparacion-encabezado" aria-hidden="true"><span>Hoy</span><span>Con la app</span></div>' +
        SEMANA.map(function (f) {
          return '<div class="comparacion-fila"><p><span class="solo-lector">Hoy: </span>' + esc(f[0]) + '</p>' +
            '<p><span class="solo-lector">Con la app: </span>' + esc(f[1]) + '</p></div>';
        }).join('') +
        '</div>' +
        '<section class="tarjeta opinion-precio" aria-labelledby="titulo-opinion">' +
        '  <h2 id="titulo-opinion">¿Pagarías $' + PRECIO + ' al mes por esto?</h2>' +
        '  <p>Contesta 5 preguntas, unos 2 minutos. Con tus respuestas decidimos qué se construye primero y si este precio se queda.</p>' +
        boton +
        '  <p class="mensaje-encuesta" id="mensaje-encuesta" role="status" aria-live="polite" hidden></p>' +
        '  <p class="nota centrado">No se cobra nada ni se piden datos de tarjeta.</p>' +
        '</section>' +
        '<p class="nota centrado">Es un precio de prueba: puede cambiar según lo que nos digan los maestros.</p>';
    },
    alMostrar: function (contenedor) {
      var boton = contenedor.querySelector('#me-interesa');
      var mensaje = contenedor.querySelector('#mensaje-encuesta');
      boton.addEventListener('click', function () {
        if (urlEncuesta()) { Cuaderno.aviso('Abriendo la encuesta…'); return; }
        mensaje.innerHTML = '<strong>¡Gracias por tu interés!</strong> La encuesta todavía no está lista. ' +
          'Avísale a quien te compartió esta demostración y te mandará el enlace.';
        mensaje.hidden = false;
      });
    }
  });
})();
