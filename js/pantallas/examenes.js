/*
 * Generador de exámenes (#/examenes) y su vista previa (#/examenes/vista).
 *
 * Es una SIMULACIÓN: no hay IA real. El formulario viene lleno con los temas del ejemplo; al tocar
 * "Generar examen" se muestra una espera corta y luego el examen de ejemplo (js/examen-ejemplo.js).
 * "Mostrar respuestas" marca la respuesta correcta, su explicación y la rúbrica.
 * "Descargar PDF" baja ejemplos/examen-ejemplo.pdf (examen, hoja de respuestas y clave), generado
 * con herramientas/generar-examen.js a partir del mismo contenido.
 * Si el docente cambia los datos, la vista previa lo avisa con honestidad.
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;
  var E = window.ExamenEjemplo;

  var ASIGNATURAS = ['Tecnología', 'Matemáticas', 'Español', 'Ciencias (Biología, Física o Química)', 'Historia', 'Geografía',
    'Formación Cívica y Ética', 'Inglés', 'Artes', 'Educación Física', 'Tutoría'];
  var GRADOS = ['1°', '2°', '3°'];
  var TIPOS = [
    { id: 'opcion', nombre: 'Opción múltiple' },
    { id: 'relacion', nombre: 'Relacionar columnas' },
    { id: 'problemas', nombre: 'Problemas para resolver' }
  ];

  var EJEMPLO = { asignatura: 'Tecnología', grado: '2°', temas: E.temas.join('\n'), tipos: ['opcion', 'relacion', 'problemas'] };
  var formulario = { asignatura: EJEMPLO.asignatura, grado: EJEMPLO.grado, temas: EJEMPLO.temas, tipos: EJEMPLO.tipos.slice() };
  var generado = false;
  var mostrarRespuestas = false;

  function seccion(id) { return E.secciones.filter(function (s) { return s.id === id; })[0]; }

  /** Temas escritos por el docente: uno por renglón, sin renglones vacíos. */
  function listaTemas(texto) {
    return String(texto).split('\n').map(function (t) { return t.trim().replace(/\s+/g, ' '); }).filter(Boolean);
  }

  function enLista(lista) { return lista.join(', ').replace(/, ([^,]*)$/, ' y $1'); }

  /** Lo que el docente cambió respecto al ejemplo (para avisarlo en la vista previa). */
  function cambios() {
    var r = [];
    if (formulario.asignatura !== EJEMPLO.asignatura) r.push('la asignatura');
    if (formulario.grado !== EJEMPLO.grado) r.push('el grado');
    var a = listaTemas(formulario.temas).join('|').toLowerCase(), b = listaTemas(EJEMPLO.temas).join('|').toLowerCase();
    if (a !== b) r.push('los temas');
    if (formulario.tipos.slice().sort().join() !== EJEMPLO.tipos.slice().sort().join()) r.push('los tipos de pregunta');
    return r;
  }

  function opciones(lista, elegido) {
    return lista.map(function (v) { return '<option' + (v === elegido ? ' selected' : '') + '>' + esc(v) + '</option>'; }).join('');
  }

  // ---------- Formulario ----------

  function renderFormulario() {
    var f = formulario;
    return '' +
      '<p class="intro">Escribe los temas que viste y la app arma un examen <strong>listo para imprimir</strong>, con hoja de respuestas para tus alumnos y la clave para ti.</p>' +
      '<p class="aviso-sin-internet aviso-demo">' + I.info + '<span><strong>Demostración:</strong> los temas ya vienen llenos con un ejemplo de Tecnología 2°. Puedes cambiarlos, pero aquí siempre verás el mismo examen.</span></p>' +
      '<form class="tarjeta" id="form-examen" novalidate>' +
      '  <div class="campos-dos">' +
      '    <label class="campo"><span>Asignatura</span><select id="ex-asignatura">' + opciones(ASIGNATURAS, f.asignatura) + '</select></label>' +
      '    <label class="campo"><span>Grado</span><select id="ex-grado">' + opciones(GRADOS, f.grado) + '</select></label>' +
      '  </div>' +
      '  <label class="campo"><span>Temas del examen</span><textarea id="ex-temas" rows="7" maxlength="800">' + esc(f.temas) + '</textarea>' +
      '    <small class="ayuda-campo">Uno por renglón. Puedes copiarlos de tu planeación.</small></label>' +
      '  <fieldset class="campo grupo-tipos"><legend>Tipos de pregunta</legend>' +
      TIPOS.map(function (t) {
        var marcado = f.tipos.indexOf(t.id) >= 0;
        return '<label class="tipo-pregunta"><input type="checkbox" value="' + t.id + '"' + (marcado ? ' checked' : '') + '>' +
          '<span class="tipo-marca" aria-hidden="true"></span><span>' + esc(t.nombre) + '</span></label>';
      }).join('') +
      '  </fieldset>' +
      '  <p class="error-campo" id="ex-error" aria-live="polite"></p>' +
      '  <button type="submit" class="boton boton-bloque" id="ex-generar">' + I.examen + 'Generar examen</button>' +
      '</form>' +
      '<div class="generando" id="generando" hidden aria-live="polite">' +
      '  <div class="generando-circulo" aria-hidden="true"></div>' +
      '  <p class="generando-texto" id="generando-texto">Leyendo tus temas…</p>' +
      '</div>' +
      (generado ? '<p class="nota centrado"><a href="#/examenes/vista">Ver el último examen generado</a></p>' : '');
  }

  function alMostrarFormulario(contenedor) {
    var form = contenedor.querySelector('#form-examen');
    var error = contenedor.querySelector('#ex-error');

    function leer() {
      formulario.asignatura = contenedor.querySelector('#ex-asignatura').value;
      formulario.grado = contenedor.querySelector('#ex-grado').value;
      formulario.temas = contenedor.querySelector('#ex-temas').value;
      formulario.tipos = Array.prototype.slice.call(contenedor.querySelectorAll('.tipo-pregunta input:checked'))
        .map(function (c) { return c.value; });
    }

    form.addEventListener('input', function () { leer(); error.textContent = ''; });
    form.addEventListener('change', function () { leer(); error.textContent = ''; });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      leer();
      var faltan = [];
      if (!listaTemas(formulario.temas).length) faltan.push('Escribe al menos un tema.');
      if (!formulario.tipos.length) faltan.push('Elige al menos un tipo de pregunta.');
      if (faltan.length) { error.textContent = faltan.join(' '); return; }

      // "Generación" simulada: tres pasos cortos para mostrar cómo se sentiría.
      var pasos = ['Leyendo tus temas…', 'Escribiendo preguntas y respuestas…', 'Preparando la hoja de respuestas y la clave…'];
      var espera = contenedor.querySelector('#generando');
      var textoEspera = contenedor.querySelector('#generando-texto');
      form.hidden = true;
      espera.hidden = false;
      window.scrollTo(0, 0);
      var i = 0;
      var reloj = setInterval(function () {
        i++;
        if (i < pasos.length) { textoEspera.textContent = pasos[i]; return; }
        clearInterval(reloj);
        generado = true;
        if (location.hash === '#/examenes') Cuaderno.ir('examenes/vista');
      }, 650);
    });
  }

  // ---------- Vista previa ----------

  /** Texto que solo se ve con "Mostrar respuestas". */
  function respuesta(html, etiqueta) {
    return '<' + (etiqueta || 'p') + ' class="respuesta-docente">' + html + '</' + (etiqueta || 'p') + '>';
  }

  function encabezadoSeccion(s) {
    return '<h3 class="titulo-seccion-examen">' + esc(s.titulo) + '<span>' + s.puntos + ' puntos</span></h3>' +
      '<p class="indicacion-examen">' + esc(s.instrucciones) + '</p>';
  }

  function htmlOpcionMultiple(s) {
    return encabezadoSeccion(s) + '<ol class="preguntas-examen">' + s.preguntas.map(function (p) {
      return '<li value="' + p.n + '"><p class="pregunta-texto">' + esc(p.texto) + '</p>' +
        (p.figura ? '<div class="figura-examen">' + E.figuras[p.figura] + '</div>' : '') +
        '<ul class="opciones-examen">' + p.opciones.map(function (o, i) {
          var es = i === p.correcta;
          return '<li' + (es ? ' class="opcion-correcta"' : '') + '><b>' + E.letra(i) + ')</b> ' + esc(o) +
            (es ? respuesta(' (respuesta correcta)', 'span') : '') + '</li>';
        }).join('') + '</ul>' +
        respuesta('<strong>Por qué:</strong> ' + esc(p.explicacion)) +
        '</li>';
    }).join('') + '</ol>';
  }

  function htmlRelacion(s) {
    return encabezadoSeccion(s) +
      '<div class="relacion-examen">' +
      '  <ol class="conceptos-examen">' + s.conceptos.map(function (c) {
        return '<li value="' + c.n + '">' + esc(c.texto) + respuesta(' → ' + c.correcta, 'span') + '</li>';
      }).join('') + '</ol>' +
      '  <ul class="descripciones-examen">' + s.descripciones.map(function (d) {
        return '<li><b>' + d.letra + ')</b> ' + esc(d.texto) + '</li>';
      }).join('') + '</ul>' +
      '</div>' +
      respuesta('<strong>Sobra la descripción</strong> ' + esc(s.sobra));
  }

  function htmlProblemas(s) {
    return encabezadoSeccion(s) + '<ol class="preguntas-examen">' + s.problemas.map(function (p) {
      return '<li value="' + p.n + '"><p class="pregunta-texto">' + esc(p.texto) + ' <span class="puntos-examen">(' + p.puntos + ' puntos)</span></p>' +
        (p.figura ? '<div class="figura-examen">' + E.figuras[p.figura] + '</div>' : '') +
        '<ul class="incisos-examen">' + p.incisos.map(function (x) {
          return '<li><b>' + x.letra + ')</b> ' + esc(x.texto) + ' <span class="puntos-examen">(' + x.puntos + ' pt)</span>' +
            respuesta('<strong>Respuesta:</strong> ' + esc(x.respuesta)) + '</li>';
        }).join('') + '</ul>' +
        respuesta('<strong>Rúbrica:</strong> ' + esc(p.rubrica)) +
        '</li>';
    }).join('') + '</ol>';
  }

  function htmlTemas() {
    var porTema = E.reactivosPorTema();
    return '<div class="respuesta-docente temas-examen">' +
      '<h3>Temas evaluados</h3>' +
      '<p class="nota">Si muchos alumnos fallan los reactivos de un tema, conviene repasarlo.</p>' +
      '<ul class="lista-simple">' + E.temas.map(function (t, i) {
        return '<li>' + esc(t) + ': <strong>' + porTema[i].join(', ') + '</strong></li>';
      }).join('') + '</ul>' +
      '<p><strong>Calificación:</strong> ' + esc(E.reglaCalificacion) + '</p>' +
      '</div>';
  }

  function contarReactivos() {
    return E.secciones.reduce(function (n, s) { return n + (s.preguntas || s.conceptos || s.problemas).length; }, 0);
  }

  function renderVista() {
    var cambiados = cambios();
    var aviso = cambiados.length
      ? '<p class="aviso-sin-internet aviso-demo aviso-cambios">' + I.info + '<span>Cambiaste ' + esc(enLista(cambiados)) +
        '. En la versión real el examen se armaría con tus datos; en esta demostración siempre ves el ejemplo de Tecnología 2°.</span></p>'
      : '';
    return '' +
      '<p class="resultado-ok">' + '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16.5 9.5"/></svg>' +
      '<span><strong>¡Tu examen está listo!</strong> ' + contarReactivos() + ' preguntas, ' + E.puntosTotales + ' puntos. Revísalo y descárgalo en PDF para imprimir.</span></p>' +
      aviso +
      '<div class="control-respuestas">' +
      '  <span id="etiqueta-respuestas">Mostrar respuestas<small>Para revisar el examen antes de imprimir</small></span>' +
      '  <button type="button" class="interruptor" id="mostrar-respuestas" role="switch" aria-checked="' + mostrarRespuestas + '" aria-labelledby="etiqueta-respuestas"><span></span></button>' +
      '</div>' +
      '<article class="hoja-plan hoja-examen' + (mostrarRespuestas ? ' con-respuestas' : '') + '" id="hoja-examen" aria-label="Vista previa del examen">' +
      '  <header class="hoja-plan-titulo">' +
      '    <p>' + esc(E.asignatura) + '</p>' +
      '    <h2>' + esc(E.titulo) + '</h2>' +
      '    <small>' + esc(E.escuela) + ' · 2° B · Datos ficticios</small>' +
      '  </header>' +
      '  <dl class="datos-plan">' + E.datos.map(function (d) {
        return '<div><dt>' + esc(d[0]) + '</dt><dd>' + esc(d[1]) + '</dd></div>';
      }).join('') + '</dl>' +
      '  <div class="renglon-alumno"><span>Nombre:</span><span>No. lista:</span></div>' +
      '  <div class="instrucciones-examen"><strong>Instrucciones</strong><ol class="lista-simple">' +
      E.instrucciones.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol></div>' +
      htmlOpcionMultiple(seccion('opcion')) +
      htmlRelacion(seccion('relacion')) +
      htmlProblemas(seccion('problemas')) +
      htmlTemas() +
      '</article>' +
      '<h3 class="titulo-seccion">Qué trae el PDF</h3>' +
      '<ol class="partes-pdf">' +
      '  <li><strong>Examen</strong><span>3 hojas, con renglones para las operaciones</span></li>' +
      '  <li><strong>Hoja de respuestas</strong><span>1 hoja para el alumno: círculos y casillas</span></li>' +
      '  <li><strong>Clave de respuestas</strong><span>1 hoja solo para ti: respuestas, rúbrica y temas</span></li>' +
      '</ol>' +
      '<div class="barra-guardar">' +
      '  <a class="boton boton-secundario" href="#/examenes">Editar temas</a>' +
      '  <a class="boton" id="descargar-pdf" href="' + E.archivo + '" download="examen-ejemplo.pdf">' + I.descarga + 'Descargar PDF</a>' +
      '</div>' +
      '<p class="nota centrado">Tamaño carta. Para tus alumnos imprime las hojas 1 a 4; la hoja 5 (clave) es solo para ti.</p>';
  }

  function alMostrarVista(contenedor) {
    var boton = contenedor.querySelector('#mostrar-respuestas');
    var hoja = contenedor.querySelector('#hoja-examen');
    boton.addEventListener('click', function () {
      mostrarRespuestas = !mostrarRespuestas;
      boton.setAttribute('aria-checked', String(mostrarRespuestas));
      hoja.classList.toggle('con-respuestas', mostrarRespuestas);
      Cuaderno.aviso(mostrarRespuestas ? 'Respuestas visibles' : 'Respuestas ocultas');
    });
    contenedor.querySelector('#descargar-pdf').addEventListener('click', function () {
      Cuaderno.aviso('Descargando el examen en PDF…');
    });
  }

  Cuaderno.registrar('examenes', {
    titulo: function (params) { return params[0] === 'vista' ? 'Tu examen' : 'Generador de exámenes'; },
    seccion: 'planear',
    regresar: function (params) { return params[0] === 'vista' ? 'examenes' : 'planear'; },
    render: function (params) { return params[0] === 'vista' ? renderVista() : renderFormulario(); },
    alMostrar: function (contenedor, params) {
      if (params[0] === 'vista') alMostrarVista(contenedor);
      else alMostrarFormulario(contenedor);
    }
  });
})();
