/* Sección Más: precios, instalación y datos de la maqueta. */
Cuaderno.registrar('mas', {
  titulo: 'Más',
  seccion: 'mas',
  render: function () {
    var I = Cuaderno.iconos;
    var opciones = [
      { ruta: 'precios', icono: I.etiqueta, titulo: 'Planes y precios', detalle: 'Cuánto costaría y qué incluye' },
      { ruta: 'calendario', icono: '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="2.5"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h2M14 14h2M8 17h2"/></svg>', titulo: 'Calendario escolar', detalle: 'Periodos, Consejo Técnico, vacaciones y cuántos días faltan' },
      { ruta: 'mi-respaldo', icono: I.descarga, titulo: 'Respaldo de mis datos', detalle: 'Pasa tus grupos reales a otro teléfono o descarga la asistencia en Excel' }
    ];
    if (!Cuaderno.estaInstalada()) {
      opciones.push({ id: 'opcion-instalar', icono: I.celular, titulo: 'Instalar en mi celular', detalle: 'Ábrela como una app, desde tu pantalla de inicio' });
    }
    opciones.push({ id: 'ver-recorrido', icono: I.toque, titulo: 'Ver recorrido de bienvenida', detalle: '5 pasos cortos que explican la app' });
    opciones.push({ ruta: 'acerca', icono: I.info, titulo: 'Acerca de esta demostración', detalle: 'Qué es y qué no es esta maqueta' });
    return '<p class="intro">Opciones generales de la demostración.</p>' + Cuaderno.menu(opciones);
  },
  alMostrar: function (contenedor) {
    var recorrido = contenedor.querySelector('#ver-recorrido');
    if (recorrido && Cuaderno.bienvenida) recorrido.addEventListener('click', Cuaderno.bienvenida.mostrar);
    var boton = contenedor.querySelector('#opcion-instalar');
    if (!boton) return;
    boton.addEventListener('click', function () {
      if (Cuaderno.puedeInstalar()) {
        Cuaderno.instalar();
      } else {
        Cuaderno.ir('instalar');
      }
    });
  }
});

/* Instrucciones para instalar a mano (iPhone o navegadores sin botón automático). */
Cuaderno.registrar('instalar', {
  titulo: 'Instalar en el celular',
  seccion: 'mas',
  regresar: 'mas',
  render: function () {
    return '' +
      '<section class="tarjeta">' +
      '  <h2>En Android (Chrome)</h2>' +
      '  <ol class="pasos">' +
      '    <li>Toca el menú <strong>⋮</strong> (arriba a la derecha).</li>' +
      '    <li>Elige <strong>Agregar a la pantalla principal</strong> o <strong>Instalar app</strong>.</li>' +
      '    <li>Confirma. Aparecerá el ícono de Proyecto Cuaderno.</li>' +
      '  </ol>' +
      '</section>' +
      '<section class="tarjeta">' +
      '  <h2>En iPhone (Safari)</h2>' +
      '  <ol class="pasos">' +
      '    <li>Toca el botón <strong>Compartir</strong> (el cuadro con una flecha hacia arriba).</li>' +
      '    <li>Elige <strong>Agregar a inicio</strong>.</li>' +
      '    <li>Toca <strong>Agregar</strong>.</li>' +
      '  </ol>' +
      '</section>';
  }
});

Cuaderno.registrar('acerca', {
  titulo: 'Acerca de',
  seccion: 'mas',
  regresar: 'mas',
  render: function () {
    return '' +
      '<section class="tarjeta">' +
      '  <h2>¿Qué es esto?</h2>' +
      '  <p>Proyecto Cuaderno (nombre provisional) es una <strong>maqueta</strong>: sirve para que veas cómo sería una app hecha para docentes de secundaria y nos digas si te sería útil.</p>' +
      '  <ul class="lista-simple">' +
      '    <li>Todos los alumnos, grupos y calificaciones son <strong>inventados</strong>.</li>' +
      '    <li>La escuela "Secundaria Técnica Ejemplo" no existe.</li>' +
      '    <li>No pide cuenta ni contraseña.</li>' +
      '    <li>Lo que cambies en la demostración se borra al recargar la página.</li>' +
      '    <li>Si usas <strong>Mis grupos reales</strong>, esos datos se guardan solo en este dispositivo: no se envían a internet.</li>' +
      '  </ul>' +
      '</section>' +
      '<section class="tarjeta">' +
      '  <h2>Tu opinión cuenta</h2>' +
      '  <p>Si al probarla piensas "esto sí lo usaría" o "a esto le falta…", cuéntanos. Con esas respuestas decidiremos qué construir.</p>' +
      '  <a class="boton" href="#/precios">Ver planes y dar mi opinión</a>' +
      '</section>';
  }
});
