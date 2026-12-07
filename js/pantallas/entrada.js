/* Pantalla de entrada (versión base; el pendiente P2 la termina). */
Cuaderno.registrar('entrada', {
  titulo: 'Bienvenida',
  seccion: null,
  sinNavegacion: true,
  render: function () {
    return '' +
      '<section class="entrada">' +
      '  <img class="entrada-logo" src="iconos/icono.svg" alt="" width="120" height="120">' +
      '  <h2 class="entrada-nombre">Proyecto Cuaderno</h2>' +
      '  <p class="entrada-lema">Tu lista, tus calificaciones y tus planeaciones en un solo lugar.</p>' +
      '  <a class="boton boton-grande" href="#/hoy">Probar la demostración</a>' +
      '  <p class="nota">Maqueta con datos inventados. No necesitas cuenta ni contraseña.</p>' +
      '</section>';
  }
});
