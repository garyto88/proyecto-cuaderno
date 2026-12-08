/*
 * Recorrido de bienvenida (P23): 5 pasos cortos que explican la app.
 *
 * - Sale solo la PRIMERA vez que el maestro toca "Probar la demostración" en la pantalla de entrada
 *   (se recuerda en localStorage: 'cuaderno.bienvenida-vista'). Así no estorba a quien llega por un
 *   enlace directo ni a las pruebas automáticas.
 * - Se puede saltar (botón "Saltar" o tecla Esc) y volver a ver desde Más → "Ver recorrido de bienvenida".
 * - Ventana modal accesible (<dialog>): foco en el título de cada paso, flechas del teclado y
 *   deslizar el dedo para cambiar de paso.
 */
(function () {
  var esc = Cuaderno.esc;
  var CLAVE = 'cuaderno.bienvenida-vista';

  function icono(trazos) {
    return '<svg viewBox="0 0 64 64" aria-hidden="true">' + trazos + '</svg>';
  }

  var PASOS = [
    {
      titulo: 'Bienvenido a Proyecto Cuaderno',
      texto: 'Es una maqueta para que veas cómo sería una app hecha para docentes de secundaria. En la demostración, los alumnos y las calificaciones son inventados.',
      dibujo: icono('<rect x="12" y="8" width="40" height="48" rx="6"/><path d="M22 22h20M22 30h20M22 38h12"/><circle cx="46" cy="46" r="9" class="acento"/><path d="M42 46l3 3 6-6" class="trazo-acento"/>')
    },
    {
      titulo: 'Tu día de un vistazo',
      texto: 'En "Mi día" ves tus clases en orden, los avisos importantes (por ejemplo, alumnos con 3 faltas seguidas) y cuántos días faltan para cerrar el trimestre.',
      dibujo: icono('<rect x="8" y="12" width="48" height="44" rx="6"/><path d="M8 24h48M20 6v12M44 6v12"/><circle cx="32" cy="40" r="6" class="acento"/>')
    },
    {
      titulo: 'Pasa lista y califica con un toque',
      texto: 'Un toque por alumno: asistencia, falta, retardo o justificada. Tú pones tus criterios y la calificación del trimestre se calcula sola.',
      dibujo: icono('<path d="M26 20h28M26 34h28M26 48h20"/><path d="M8 20l4 4 7-8M8 34l4 4 7-8" class="trazo-acento"/><circle cx="13" cy="48" r="4"/>')
    },
    {
      titulo: 'Prueba con tus grupos reales',
      texto: 'En Grupos → "Usar mis grupos reales" importas tu lista de Excel y pasas lista aunque no haya internet. Tus datos se guardan solo en tu celular.',
      dibujo: icono('<rect x="18" y="6" width="28" height="52" rx="5"/><path d="M28 50h8"/><rect x="24" y="22" width="16" height="13" rx="2" class="acento"/><path d="M27 22v-3a5 5 0 0110 0v3"/>')
    },
    {
      titulo: 'Planea y comunícate',
      texto: 'Descarga planeaciones en Word y exámenes listos para imprimir, y manda a las familias un reporte por WhatsApp o en PDF. Todo desde la barra de abajo.',
      dibujo: icono('<path d="M10 10h30l10 10v34H10z"/><path d="M40 10v10h10M18 30h24M18 38h24M18 46h14"/><circle cx="48" cy="48" r="9" class="acento"/><path d="M44 48h8M48 44v8" class="trazo-acento"/>')
    }
  ];

  function visto() { try { return localStorage.getItem(CLAVE) === '1'; } catch (e) { return false; } }
  function marcarVisto() { try { localStorage.setItem(CLAVE, '1'); } catch (e) { /* sin almacenamiento: se vuelve a mostrar la próxima vez */ } }

  var dialogo = null;
  var actual = 0;

  function crear() {
    dialogo = document.createElement('dialog');
    dialogo.className = 'dialogo dialogo-bienvenida';
    dialogo.setAttribute('aria-labelledby', 'bienvenida-titulo');
    dialogo.setAttribute('aria-describedby', 'bienvenida-texto');
    dialogo.innerHTML = '' +
      '<button type="button" class="bienvenida-saltar" data-accion="saltar">Saltar</button>' +
      '<div class="bienvenida-paso" id="bienvenida-paso" aria-live="polite"></div>' +
      '<div class="bienvenida-puntos" role="group" aria-label="Pasos del recorrido">' +
      PASOS.map(function (p, i) { return '<button type="button" class="bienvenida-punto" data-ir="' + i + '" aria-label="Paso ' + (i + 1) + ' de ' + PASOS.length + '"></button>'; }).join('') +
      '</div>' +
      '<div class="bienvenida-acciones">' +
      '  <button type="button" class="boton boton-secundario" data-accion="anterior">Anterior</button>' +
      '  <button type="button" class="boton" data-accion="siguiente">Siguiente</button>' +
      '</div>';
    document.body.appendChild(dialogo);

    dialogo.addEventListener('click', function (e) {
      var b = e.target.closest('button');
      if (!b) return;
      var accion = b.getAttribute('data-accion');
      if (accion === 'saltar') cerrar();
      else if (accion === 'anterior') ir(actual - 1);
      else if (accion === 'siguiente') { if (actual === PASOS.length - 1) cerrar(); else ir(actual + 1); }
      else if (b.hasAttribute('data-ir')) ir(Number(b.getAttribute('data-ir')));
    });
    // Esc cierra (evento "cancel" del <dialog>): cuenta como "Saltar".
    dialogo.addEventListener('cancel', function (e) { e.preventDefault(); cerrar(); });
    dialogo.addEventListener('keydown', function (e) {
      if (e.key === 'ArrowRight') ir(actual + 1);
      else if (e.key === 'ArrowLeft') ir(actual - 1);
    });
    // Deslizar el dedo a los lados cambia de paso.
    var inicioX = null, inicioY = null;
    dialogo.addEventListener('touchstart', function (e) { inicioX = e.touches[0].clientX; inicioY = e.touches[0].clientY; }, { passive: true });
    dialogo.addEventListener('touchend', function (e) {
      if (inicioX === null) return;
      var dx = e.changedTouches[0].clientX - inicioX, dy = e.changedTouches[0].clientY - inicioY;
      inicioX = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) ir(actual + (dx < 0 ? 1 : -1));
    }, { passive: true });
  }

  function ir(n) {
    if (n < 0 || n >= PASOS.length) return;
    var hacia = n > actual ? 'adelante' : 'atras';
    actual = n;
    var p = PASOS[n];
    var caja = dialogo.querySelector('#bienvenida-paso');
    caja.className = 'bienvenida-paso entra-' + hacia;
    caja.innerHTML = '' +
      '<div class="bienvenida-dibujo">' + p.dibujo + '</div>' +
      '<p class="bienvenida-contador">Paso ' + (n + 1) + ' de ' + PASOS.length + '</p>' +
      '<h2 id="bienvenida-titulo" tabindex="-1">' + esc(p.titulo) + '</h2>' +
      '<p id="bienvenida-texto">' + esc(p.texto) + '</p>';
    // Reinicia la animación de entrada.
    void caja.offsetWidth;
    caja.classList.add('activo');
    dialogo.querySelectorAll('.bienvenida-punto').forEach(function (b, i) {
      b.classList.toggle('activo', i === n);
      if (i === n) b.setAttribute('aria-current', 'step'); else b.removeAttribute('aria-current');
    });
    var anterior = dialogo.querySelector('[data-accion="anterior"]');
    anterior.disabled = n === 0;
    dialogo.querySelector('[data-accion="siguiente"]').textContent = n === PASOS.length - 1 ? '¡Empezar!' : 'Siguiente';
    dialogo.querySelector('[data-accion="saltar"]').hidden = n === PASOS.length - 1;
    var titulo = caja.querySelector('h2');
    try { titulo.focus({ preventScroll: true }); } catch (e) { titulo.focus(); }
  }

  function mostrar() {
    if (!dialogo) crear();
    if (dialogo.open) return;
    actual = 0;
    if (typeof dialogo.showModal === 'function') dialogo.showModal();
    else dialogo.setAttribute('open', '');
    ir(0);
  }

  function cerrar() {
    marcarVisto();
    if (!dialogo) return;
    if (typeof dialogo.close === 'function' && dialogo.open) dialogo.close();
    else dialogo.removeAttribute('open');
    var titulo = document.getElementById('titulo-pantalla');
    if (titulo) titulo.focus();
  }

  /** La pantalla de entrada lo llama al tocar "Probar la demostración". */
  function alEntrar() {
    if (visto()) return;
    setTimeout(mostrar, 350);
  }

  // Si se cambia de pantalla (por ejemplo, con el botón Atrás del celular), el recorrido se cierra.
  window.addEventListener('hashchange', function () { if (dialogo && dialogo.open) cerrar(); });

  Cuaderno.bienvenida = { mostrar: mostrar, cerrar: cerrar, alEntrar: alEntrar, visto: visto, PASOS: PASOS };
})();
