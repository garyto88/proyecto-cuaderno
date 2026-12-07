/*
 * Planeación con IA (#/planeacion) y su vista previa (#/planeacion/vista).
 *
 * Es una SIMULACIÓN: no hay IA real. El formulario viene lleno con los datos del ejemplo; al tocar
 * "Generar planeación" se muestra una espera corta y luego la planeación de ejemplo
 * (js/planeacion-ejemplo.js). "Descargar en Word" baja ejemplos/planeacion-tecnologia-2.docx,
 * generado con herramientas/generar-planeacion.js a partir del mismo contenido.
 * Si el docente cambia los datos, la vista previa lo avisa con honestidad.
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;
  var P = window.PlaneacionEjemplo;
  var ARCHIVO_WORD = 'ejemplos/planeacion-tecnologia-2.docx';

  var ASIGNATURAS = ['Tecnología', 'Matemáticas', 'Español', 'Ciencias (Biología, Física o Química)', 'Historia', 'Geografía',
    'Formación Cívica y Ética', 'Inglés', 'Artes', 'Educación Física', 'Tutoría'];
  var CAMPOS = ['Lenguajes', 'Saberes y Pensamiento Científico', 'Ética, Naturaleza y Sociedades', 'De lo Humano y lo Comunitario'];
  var GRADOS = ['1°', '2°', '3°'];

  var EJEMPLO = {
    asignatura: 'Tecnología',
    grado: '2°',
    campo: 'De lo Humano y lo Comunitario',
    contenido: P.contenido,
    pda: P.pda,
    semana: 'Del 11 al 15 de enero de 2027',
    sesiones: P.sesiones.length
  };
  var formulario = copiar(EJEMPLO);
  var generada = false;

  function copiar(o) { var r = {}; Object.keys(o).forEach(function (k) { r[k] = o[k]; }); return r; }

  function limpio(t) { return String(t).trim().replace(/\s+/g, ' ').toLowerCase(); }

  /** Campos que el docente cambió respecto al ejemplo (para avisarlo en la vista previa). */
  function cambios() {
    var nombres = { asignatura: 'asignatura', grado: 'grado', campo: 'campo formativo', contenido: 'contenido', pda: 'PDA', semana: 'semana', sesiones: 'número de sesiones' };
    return Object.keys(EJEMPLO).filter(function (k) { return limpio(formulario[k]) !== limpio(EJEMPLO[k]); })
      .map(function (k) { return nombres[k]; });
  }

  function opciones(lista, elegido) {
    return lista.map(function (v) {
      return '<option' + (v === elegido ? ' selected' : '') + '>' + esc(v) + '</option>';
    }).join('');
  }

  // ---------- Formulario ----------

  function renderFormulario() {
    var f = formulario;
    return '' +
      '<p class="intro">Llena estos datos y la app arma tu planeación con <strong>Inicio, Desarrollo y Cierre</strong>, evaluación y ajustes, lista para descargar en Word.</p>' +
      '<p class="aviso-sin-internet aviso-demo">' + I.info + '<span><strong>Demostración:</strong> los datos ya vienen llenos con un ejemplo de Tecnología 2°. Puedes cambiarlos, pero aquí siempre verás el mismo ejemplo.</span></p>' +
      '<form class="tarjeta" id="form-planeacion" novalidate>' +
      '  <div class="campos-dos">' +
      '    <label class="campo"><span>Asignatura</span><select id="pl-asignatura">' + opciones(ASIGNATURAS, f.asignatura) + '</select></label>' +
      '    <label class="campo"><span>Grado</span><select id="pl-grado">' + opciones(GRADOS, f.grado) + '</select></label>' +
      '  </div>' +
      '  <label class="campo"><span>Campo formativo</span><select id="pl-campo">' + opciones(CAMPOS, f.campo) + '</select></label>' +
      '  <label class="campo"><span>Contenido</span><textarea id="pl-contenido" rows="2" maxlength="300">' + esc(f.contenido) + '</textarea></label>' +
      '  <label class="campo"><span>PDA (Proceso de Desarrollo de Aprendizaje)</span><textarea id="pl-pda" rows="4" maxlength="600">' + esc(f.pda) + '</textarea>' +
      '    <small class="ayuda-campo">Cópialo de tu programa analítico.</small></label>' +
      '  <label class="campo"><span>Semana</span><input type="text" id="pl-semana" maxlength="60" value="' + esc(f.semana) + '" autocomplete="off"></label>' +
      '  <div class="campo"><span id="pl-sesiones-etiqueta">Número de sesiones</span>' +
      '    <div class="control-porcentaje" role="group" aria-labelledby="pl-sesiones-etiqueta">' +
      '      <button type="button" class="boton-redondo" data-sesiones="-1" aria-label="Una sesión menos">−</button>' +
      '      <output id="pl-sesiones" class="numero-sesiones" aria-live="polite">' + f.sesiones + '</output>' +
      '      <button type="button" class="boton-redondo" data-sesiones="1" aria-label="Una sesión más">+</button>' +
      '    </div></div>' +
      '  <p class="error-campo" id="pl-error" aria-live="polite"></p>' +
      '  <button type="submit" class="boton boton-bloque" id="pl-generar">' + I.libreta + 'Generar planeación</button>' +
      '</form>' +
      '<div class="generando" id="generando" hidden aria-live="polite">' +
      '  <div class="generando-circulo" aria-hidden="true"></div>' +
      '  <p class="generando-texto" id="generando-texto">Leyendo tu contenido y tu PDA…</p>' +
      '</div>' +
      (generada ? '<p class="nota centrado"><a href="#/planeacion/vista">Ver la última planeación generada</a></p>' : '');
  }

  function alMostrarFormulario(contenedor) {
    var form = contenedor.querySelector('#form-planeacion');
    var salidaSesiones = contenedor.querySelector('#pl-sesiones');
    var error = contenedor.querySelector('#pl-error');

    function leer() {
      formulario.asignatura = contenedor.querySelector('#pl-asignatura').value;
      formulario.grado = contenedor.querySelector('#pl-grado').value;
      formulario.campo = contenedor.querySelector('#pl-campo').value;
      formulario.contenido = contenedor.querySelector('#pl-contenido').value;
      formulario.pda = contenedor.querySelector('#pl-pda').value;
      formulario.semana = contenedor.querySelector('#pl-semana').value;
    }

    form.addEventListener('input', function () { leer(); error.textContent = ''; });
    form.addEventListener('change', leer);

    contenedor.querySelectorAll('[data-sesiones]').forEach(function (b) {
      b.addEventListener('click', function () {
        formulario.sesiones = Math.max(1, Math.min(10, formulario.sesiones + Number(b.getAttribute('data-sesiones'))));
        salidaSesiones.textContent = formulario.sesiones;
      });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      leer();
      var faltan = [];
      if (!formulario.contenido.trim()) faltan.push('el contenido');
      if (!formulario.pda.trim()) faltan.push('el PDA');
      if (!formulario.semana.trim()) faltan.push('la semana');
      if (faltan.length) {
        error.textContent = 'Falta escribir ' + faltan.join(', ').replace(/, ([^,]*)$/, ' y $1') + '.';
        return;
      }
      // "Generación" simulada: tres pasos cortos para mostrar cómo se sentiría.
      var pasos = ['Leyendo tu contenido y tu PDA…', 'Armando Inicio, Desarrollo y Cierre…', 'Agregando evaluación y ajustes razonables…'];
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
        generada = true;
        if (location.hash === '#/planeacion') Cuaderno.ir('planeacion/vista');
      }, 650);
    });
  }

  // ---------- Vista previa ----------

  function lista(items) {
    return '<ul class="lista-simple">' + items.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ul>';
  }

  function htmlSesion(s, abierta) {
    return '<details class="sesion-plan"' + (abierta ? ' open' : '') + '>' +
      '<summary><span class="sesion-numero">Sesión ' + s.numero + '</span><span class="sesion-titulo">' + esc(s.titulo) + '</span>' +
      '<span class="sesion-duracion">' + esc(s.duracion) + '</span></summary>' +
      s.momentos.map(function (m) {
        return '<div class="momento momento-' + esc(m.momento.toLowerCase()) + '">' +
          '<div class="momento-etiqueta"><strong>' + esc(m.momento) + '</strong><span>' + m.minutos + ' min</span></div>' +
          '<div class="momento-cuerpo">' + lista(m.actividades) + '</div></div>';
      }).join('') +
      '<p class="evidencia"><strong>Evidencia:</strong> ' + esc(s.evidencia) + '</p>' +
      '</details>';
  }

  /** Actividades por niveles (P11): pestañas Apoyo / Esperado / Avanzado. */
  function htmlNiveles(elegido) {
    var N = P.niveles;
    var activo = N.versiones.some(function (v) { return v.id === elegido; }) ? elegido : 'esperado';
    return '' +
      '<section class="niveles-plan" id="niveles-plan" aria-labelledby="titulo-niveles">' +
      '  <h3 id="titulo-niveles">Actividades por niveles</h3>' +
      '  <p><strong>' + esc(N.actividad) + '</strong></p>' +
      '  <p class="nota">' + esc(N.meta) + '</p>' +
      '  <div class="pestanas-niveles" role="tablist" aria-label="Versión de la actividad">' +
      N.versiones.map(function (v) {
        var es = v.id === activo;
        return '<button type="button" role="tab" class="pestana pestana-' + v.id + '" id="pestana-' + v.id + '" aria-controls="panel-' + v.id + '"' +
          ' aria-selected="' + es + '" tabindex="' + (es ? '0' : '-1') + '">' + esc(v.nombre) + '</button>';
      }).join('') +
      '  </div>' +
      N.versiones.map(function (v) {
        return '<div class="panel-nivel panel-' + v.id + '" role="tabpanel" id="panel-' + v.id + '" aria-labelledby="pestana-' + v.id + '"' +
          (v.id === activo ? '' : ' hidden') + ' tabindex="0">' +
          '<p class="panel-para">' + esc(v.titulo) + ' · <span>' + esc(v.para) + '</span></p>' +
          '<ol class="lista-simple">' + v.pasos.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' +
          '<p class="panel-producto"><strong>Producto:</strong> ' + esc(v.producto) + '</p>' +
          '</div>';
      }).join('') +
      '</section>';
  }

  function activarNiveles(contenedor) {
    var pestanas = Array.prototype.slice.call(contenedor.querySelectorAll('.pestana'));
    function elegir(b, enfocar) {
      pestanas.forEach(function (x) {
        var es = x === b;
        x.setAttribute('aria-selected', String(es));
        x.tabIndex = es ? 0 : -1;
        contenedor.querySelector('#' + x.getAttribute('aria-controls')).hidden = !es;
      });
      if (enfocar) b.focus();
    }
    pestanas.forEach(function (b, i) {
      b.addEventListener('click', function () { elegir(b, false); });
      b.addEventListener('keydown', function (e) {
        var j = null;
        if (e.key === 'ArrowRight') j = (i + 1) % pestanas.length;
        else if (e.key === 'ArrowLeft') j = (i - 1 + pestanas.length) % pestanas.length;
        else if (e.key === 'Home') j = 0;
        else if (e.key === 'End') j = pestanas.length - 1;
        if (j === null) return;
        e.preventDefault();
        elegir(pestanas[j], true);
      });
    });
  }

  function renderVista(params) {
    var cambiados = cambios();
    var aviso = cambiados.length
      ? '<p class="aviso-sin-internet aviso-demo aviso-cambios">' + I.info + '<span>Cambiaste ' + esc(cambiados.join(', ').replace(/, ([^,]*)$/, ' y $1')) +
        '. En la versión real la planeación se armaría con tus datos; en esta demostración siempre ves el ejemplo de Tecnología 2°.</span></p>'
      : '';
    return '' +
      '<p class="resultado-ok">' + '<svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M8 12.5l2.7 2.7L16.5 9.5"/></svg>' +
      '<span><strong>¡Tu planeación está lista!</strong> Revísala y descárgala en Word para ajustarla.</span></p>' +
      aviso +
      '<article class="hoja-plan" aria-label="Vista previa de la planeación">' +
      '  <header class="hoja-plan-titulo">' +
      '    <p>Planeación didáctica</p>' +
      '    <h2>' + esc(P.proyecto) + '</h2>' +
      '    <small>' + esc(P.escuela) + ' · Datos ficticios</small>' +
      '  </header>' +
      '  <dl class="datos-plan">' + P.datos.map(function (d) {
        return '<div><dt>' + esc(d[0]) + '</dt><dd>' + esc(d[1]) + '</dd></div>';
      }).join('') + '</dl>' +
      '  <h3>Elementos curriculares</h3>' +
      '  <dl class="curricular-plan">' +
      '    <div><dt>Contenido</dt><dd><strong>' + esc(P.contenido) + '</strong></dd></div>' +
      '    <div><dt>PDA</dt><dd>' + esc(P.pda) + '<small class="nota-pda">' + esc(P.notaPda) + '</small></dd></div>' +
      '    <div><dt>Ejes articuladores</dt><dd>' + esc(P.ejes.join(' · ')) + '</dd></div>' +
      '    <div><dt>Propósito</dt><dd>' + esc(P.proposito) + '</dd></div>' +
      '    <div><dt>Producto final</dt><dd>' + esc(P.producto) + '</dd></div>' +
      '  </dl>' +
      '  <h3>Materiales</h3>' + lista(P.materiales) +
      '  <div class="seguridad-plan"><strong>Medidas de seguridad</strong>' + lista(P.seguridad) + '</div>' +
      '  <h3>Secuencia didáctica</h3>' +
      '  <p class="nota">Toca cada sesión para abrirla o cerrarla.</p>' +
      P.sesiones.map(function (s, i) { return htmlSesion(s, i === 0); }).join('') +
      htmlNiveles(params[2]) +
      '  <h3>Evaluación</h3>' +
      '  <p>' + esc(P.evaluacion.descripcion) + '</p>' +
      '  <p class="subtitulo-plan">Lista de cotejo de la práctica</p>' +
      '  <ol class="lista-simple">' + P.evaluacion.indicadores.map(function (t) { return '<li>' + esc(t) + '</li>'; }).join('') + '</ol>' +
      '  <p class="subtitulo-plan">Instrumentos y criterios</p>' + lista(P.evaluacion.instrumentos) +
      '  <h3>Ajustes razonables</h3>' + lista(P.ajustes) +
      '</article>' +
      '<div class="barra-guardar">' +
      '  <a class="boton boton-secundario" href="#/planeacion">Editar datos</a>' +
      '  <a class="boton" id="descargar-word" href="' + ARCHIVO_WORD + '" download="planeacion-tecnologia-2.docx">' + I.descarga + 'Descargar en Word</a>' +
      '</div>' +
      '<p class="nota centrado">El Word tiene el formato de la escuela: encabezado, colores por momento, lista de cotejo y espacio para firmas.</p>';
  }

  Cuaderno.registrar('planeacion', {
    titulo: function (params) { return params[0] === 'vista' ? 'Tu planeación' : 'Planeación con IA'; },
    seccion: 'planear',
    regresar: function (params) {
      // Desde "Alumnos que necesitan apoyo" se llega a #/planeacion/vista/niveles/<nivel>: Regresar vuelve allá.
      if (params[0] === 'vista' && params[1] === 'niveles') return 'atras';
      return params[0] === 'vista' ? 'planeacion' : 'planear';
    },
    render: function (params) {
      return params[0] === 'vista' ? renderVista(params) : renderFormulario();
    },
    alMostrar: function (contenedor, params) {
      if (params[0] === 'vista') {
        activarNiveles(contenedor);
        // #/planeacion/vista/niveles/<nivel> lleva directo a las actividades por niveles.
        if (params[1] === 'niveles') {
          var seccion = contenedor.querySelector('#niveles-plan');
          setTimeout(function () { seccion.scrollIntoView({ block: 'start' }); }, 0);
        }
        contenedor.querySelector('#descargar-word').addEventListener('click', function () {
          Cuaderno.aviso('Descargando la planeación en Word…');
        });
      } else {
        alMostrarFormulario(contenedor);
      }
    }
  });
})();
