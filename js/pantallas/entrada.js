/*
 * Pantalla de entrada y presentación (P2 + P24): lo primero que ve un maestro que llega por el enlace.
 * Qué problema resuelve, 3 beneficios con capturas reales de la demostración, precio de prueba
 * y el botón "Probar la demostración" (sin contraseña; los datos son inventados).
 * Las capturas están en imagenes/pantallas/ y se vuelven a generar con
 * herramientas/generar-capturas-presentacion.js.
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;

  var DOLORES = [
    'Pasas lista en papel y en la tarde la vuelves a capturar.',
    'Al cierre del trimestre sacas promedios con calculadora, alumno por alumno.',
    'Te enteras tarde de que un alumno ya lleva varias faltas o debe trabajos.'
  ];

  var BENEFICIOS = [
    {
      icono: I.lista,
      titulo: 'Pasa lista en un minuto',
      texto: 'Un toque por alumno: asistencia, falta, retardo o justificada. Si en el salón no hay señal, la lista se guarda en tu celular.',
      imagen: 'pase-de-lista', alt: 'Pantalla del pase de lista con un alumno marcado con falta'
    },
    {
      icono: I.tabla,
      titulo: 'El promedio del trimestre sale solo',
      texto: 'Pones tus criterios (por ejemplo, prácticas 40 % y proyecto 30 %) y la app calcula la calificación para la boleta. La descargas en Excel.',
      imagen: 'trimestre', alt: 'Pantalla de la calificación del trimestre con el promedio del grupo y el botón Descargar en Excel'
    },
    {
      icono: I.apoyo,
      titulo: 'Avisa a las familias a tiempo',
      texto: 'Mi día te marca quién lleva 3 faltas seguidas o debe trabajos, y el reporte para papás arma el mensaje de WhatsApp o el PDF para la junta.',
      imagen: 'reporte', alt: 'Pantalla del reporte para la familia con asistencia, calificación parcial y trabajos sin entregar'
    }
  ];

  function captura(nombre, alt, cargarYa) {
    return '<figure class="captura-telefono"><img src="imagenes/pantallas/' + nombre + '.webp" alt="' + esc(alt) + '" width="585" height="1170"' +
      (cargarYa ? '' : ' loading="lazy"') + ' decoding="async"></figure>';
  }

  Cuaderno.registrar('entrada', {
    titulo: 'Bienvenida',
    seccion: null,
    sinNavegacion: true,
    render: function () {
      return '' +
        '<div class="presentacion">' +
        '<header class="presentacion-cabecera">' +
        '  <img class="presentacion-logo" src="iconos/icono.svg" alt="" width="44" height="44">' +
        '  <span>Proyecto Cuaderno</span>' +
        '</header>' +

        '<section class="presentacion-hero">' +
        '  <div class="hero-texto">' +
        '    <p class="hero-ceja">Para docentes de secundaria</p>' +
        '    <h2 class="hero-titulo">Pasa lista, saca promedios y planea tu clase desde el celular</h2>' +
        '    <p class="hero-sub">Proyecto Cuaderno junta en una app lo que hoy llevas en la libreta, la calculadora y la computadora. Funciona en el salón aunque no haya internet.</p>' +
        '    <a class="boton boton-grande" href="#/hoy" id="probar-demo">Probar la demostración</a>' +
        '    <p class="nota hero-nota">Gratis, sin cuenta ni contraseña. Los alumnos de la demostración son inventados.</p>' +
        '  </div>' +
        '  <div class="hero-imagen">' + captura('mi-dia', 'Pantalla Mi día con las clases de hoy y los días que faltan para cerrar el trimestre', true) + '</div>' +
        '</section>' +

        '<section class="presentacion-seccion">' +
        '  <h2>¿Te suena?</h2>' +
        '  <ul class="lista-dolores">' + DOLORES.map(function (d) { return '<li>' + esc(d) + '</li>'; }).join('') + '</ul>' +
        '  <p>Estas cosas se comen las tardes de muchos maestros. La app hace las cuentas y te avisa a tiempo para que tú te ocupes de enseñar.</p>' +
        '</section>' +

        '<section class="presentacion-seccion" aria-labelledby="titulo-beneficios">' +
        '  <h2 id="titulo-beneficios">Lo que hace por ti</h2>' +
        '  <ol class="beneficios-presentacion">' + BENEFICIOS.map(function (b, i) {
          return '<li class="beneficio' + (i % 2 ? ' beneficio-invertido' : '') + '">' +
            '<div class="beneficio-texto"><span class="opcion-icono" aria-hidden="true">' + b.icono + '</span>' +
            '<h3>' + esc(b.titulo) + '</h3><p>' + esc(b.texto) + '</p></div>' +
            captura(b.imagen, b.alt, false) + '</li>';
        }).join('') + '</ol>' +
        '  <p class="presentacion-extra">También incluye planeaciones con Inicio, Desarrollo y Cierre para descargar en Word, exámenes listos para imprimir y un diario de clase.</p>' +
        '</section>' +

        '<section class="presentacion-seccion presentacion-privacidad">' +
        '  <span class="opcion-icono" aria-hidden="true"><svg viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="10" rx="2"/><path d="M8 10.5V8a4 4 0 018 0v2.5"/></svg></span>' +
        '  <div><h2>Tus alumnos se quedan en tu celular</h2>' +
        '  <p>Si pruebas con tus grupos reales, la lista se guarda solo en tu teléfono. Puedes descargar un respaldo para pasarla a otro.</p></div>' +
        '</section>' +

        '<section class="presentacion-seccion presentacion-precio">' +
        '  <p class="plan-etiqueta">Precio de prueba</p>' +
        '  <p class="precio-linea"><strong>$99</strong> MXN al mes</p>' +
        '  <p>Es lo que costaría la app terminada. Hoy es una maqueta y no se cobra nada: queremos saber si te sería útil antes de construirla.</p>' +
        '  <a class="enlace-boton" href="#/precios">Ver qué incluye y dar mi opinión</a>' +
        '</section>' +

        '<section class="presentacion-final">' +
        '  <h2>Pruébala 5 minutos</h2>' +
        '  <p>Pasa lista a un grupo de ejemplo y mira cómo se calcula el trimestre.</p>' +
        '  <a class="boton boton-grande" href="#/hoy" id="probar-demo-2">Probar la demostración</a>' +
        '  <p class="entrada-provisional">"Proyecto Cuaderno" es un nombre provisional. Escuela, alumnos y calificaciones de la demostración son ficticios.</p>' +
        '</section>' +
        '</div>';
    },
    alMostrar: function (contenedor) {
      // La primera vez, al entrar sale el recorrido de bienvenida (P23).
      if (!Cuaderno.bienvenida) return;
      ['#probar-demo', '#probar-demo-2'].forEach(function (sel) {
        var boton = contenedor.querySelector(sel);
        if (boton) boton.addEventListener('click', Cuaderno.bienvenida.alEntrar);
      });
    }
  });
})();
