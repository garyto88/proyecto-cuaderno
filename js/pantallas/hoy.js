/* Mi día (versión base; el pendiente P3 la termina). */
Cuaderno.registrar('hoy', {
  titulo: 'Mi día',
  seccion: 'hoy',
  render: function () {
    return Cuaderno.proximamente('Aquí verás los grupos que te tocan hoy, en orden de horario, y los avisos importantes.');
  }
});
