/* Menú de la sección Planear (P10 a P12). */
Cuaderno.registrar('planear', {
  titulo: 'Planear',
  seccion: 'planear',
  render: function () {
    var I = Cuaderno.iconos;
    return '' +
      '<p class="intro">Prepara tus clases y tus exámenes en minutos, con el formato de tu escuela.</p>' +
      Cuaderno.menu([
        { ruta: 'planeacion', icono: I.libreta, titulo: 'Planeación con IA', detalle: 'Llena unos datos y descarga tu planeación en Word' },
        { ruta: 'examenes', icono: I.examen, titulo: 'Generador de exámenes', detalle: 'Escribe los temas y obtén un examen listo para imprimir' },
        { ruta: 'mi-diario', icono: I.lista, titulo: 'Diario de clase', detalle: 'Qué se vio, incidencias y pendientes de cada clase, con buscador' }
      ]);
  }
});
