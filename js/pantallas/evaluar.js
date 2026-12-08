/* Menú de la sección Evaluar. Cada opción abre su propia pantalla (P6 a P9). */
Cuaderno.registrar('evaluar', {
  titulo: 'Evaluar',
  seccion: 'evaluar',
  render: function () {
    var I = Cuaderno.iconos;
    return '' +
      '<p class="intro">Define cómo evalúas, captura calificaciones con un toque y ve quién necesita apoyo.</p>' +
      Cuaderno.menu([
        { ruta: 'criterios', icono: I.balanza, titulo: 'Mis criterios de evaluación', detalle: 'Prácticas, proyecto, participación… y sus porcentajes' },
        { ruta: 'captura', icono: I.toque, titulo: 'Captura rápida', detalle: 'Califica una actividad con un toque por alumno' },
        { ruta: 'trimestre', icono: I.tabla, titulo: 'Calificación del trimestre', detalle: 'Cálculo automático y descarga en Excel' },
        { ruta: 'apoyo', icono: I.apoyo, titulo: 'Alumnos que necesitan apoyo', detalle: 'Por niveles: apoyo, esperado y avanzado' },
        { ruta: 'reportes', icono: I.libreta, titulo: 'Reportes para papás', detalle: 'Resumen por alumno en PDF y mensaje para WhatsApp' }
      ]);
  }
});
