/*
 * Pantalla de entrada: logotipo provisional y botón "Probar la demostración".
 * No pide contraseña: es una maqueta con datos inventados.
 */
(function () {
  var I = Cuaderno.iconos;

  var beneficios = [
    { icono: I.lista, titulo: 'Pasa lista en segundos', texto: 'Un toque por alumno, aunque no haya internet.' },
    { icono: I.tabla, titulo: 'Calificaciones automáticas', texto: 'Tú pones tus criterios; la app hace las cuentas.' },
    { icono: I.libreta, titulo: 'Planeaciones en Word', texto: 'Con el formato de tu escuela, listas para entregar.' }
  ];

  Cuaderno.registrar('entrada', {
    titulo: 'Bienvenida',
    seccion: null,
    sinNavegacion: true,
    render: function () {
      return '' +
        '<section class="entrada">' +
        '  <img class="entrada-logo" src="iconos/icono.svg" alt="Logotipo de Proyecto Cuaderno" width="120" height="120">' +
        '  <h2 class="entrada-nombre">Proyecto Cuaderno</h2>' +
        '  <p class="entrada-lema">Tu lista, tus calificaciones y tus planeaciones en un solo lugar. Hecha para docentes de secundaria.</p>' +
        '  <ul class="entrada-beneficios">' +
        beneficios.map(function (b) {
          return '<li><span class="opcion-icono" aria-hidden="true">' + b.icono + '</span>' +
            '<span><strong>' + Cuaderno.esc(b.titulo) + '</strong><small>' + Cuaderno.esc(b.texto) + '</small></span></li>';
        }).join('') +
        '  </ul>' +
        '  <a class="boton boton-grande" href="#/hoy" id="probar-demo">Probar la demostración</a>' +
        '  <p class="nota">Sin cuenta ni contraseña. Es una maqueta: los alumnos y las calificaciones son inventados.</p>' +
        '  <p class="entrada-provisional">"Proyecto Cuaderno" es un nombre provisional.</p>' +
        '</section>';
    },
    alMostrar: function (contenedor) {
      var boton = contenedor.querySelector('#probar-demo');
      // La primera vez, al entrar sale el recorrido de bienvenida (P23).
      if (boton && Cuaderno.bienvenida) boton.addEventListener('click', Cuaderno.bienvenida.alEntrar);
    }
  });
})();
