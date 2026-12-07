/*
 * Mis criterios de evaluación (#/criterios).
 * El docente define criterios y porcentajes; solo se puede guardar si suman 100 %.
 * Se guardan en Datos.criterios (en memoria) y aplican a todos los grupos.
 * Las actividades guardan el id del criterio: si un criterio se quita, sus actividades dejan de contar.
 */
(function () {
  var esc = Cuaderno.esc;
  var MAXIMO = 8;
  var COLORES = ['#1F4E79', '#2E7D32', '#C77800', '#7B3FA0', '#00838F', '#B3261E', '#5D6B7A', '#8D6E63'];
  var EJEMPLO = [
    { id: 'practicas', nombre: 'Prácticas', porcentaje: 40 },
    { id: 'proyecto', nombre: 'Proyecto', porcentaje: 30 },
    { id: 'participacion', nombre: 'Participación', porcentaje: 15 },
    { id: 'cuaderno', nombre: 'Cuaderno', porcentaje: 15 }
  ];
  var SUGERENCIAS = ['Examen', 'Tareas', 'Exposición', 'Trabajo en equipo', 'Portafolio', 'Bitácora'];

  var borrador = [];
  var contadorNuevos = 0;

  function copiar(lista) {
    return lista.map(function (c) { return { id: c.id, nombre: c.nombre, porcentaje: c.porcentaje }; });
  }

  function actividadesCon(criterioId) {
    return Datos.actividades.filter(function (a) { return a.criterioId === criterioId; }).length;
  }

  function normal(texto) {
    return texto.trim().toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
  }

  /** Revisa el borrador. Devuelve { total, errores: [texto], valido }. */
  function validar() {
    var total = 0;
    var errores = [];
    var vistos = {};
    borrador.forEach(function (c) {
      total += c.porcentaje;
      var n = normal(c.nombre);
      if (!n) errores.push('Escribe el nombre de cada criterio.');
      else if (vistos[n]) errores.push('El criterio "' + c.nombre.trim() + '" está repetido.');
      vistos[n] = true;
      if (c.porcentaje <= 0) errores.push('"' + (c.nombre.trim() || 'Sin nombre') + '" necesita un porcentaje mayor que 0.');
    });
    if (!borrador.length) errores.push('Agrega al menos un criterio.');
    // Quita mensajes repetidos.
    errores = errores.filter(function (e, i) { return errores.indexOf(e) === i; });
    return { total: total, errores: errores, valido: total === 100 && !errores.length };
  }

  function htmlFila(c, i) {
    var acts = actividadesCon(c.id);
    return '' +
      '<li class="fila-criterio" data-indice="' + i + '">' +
      '  <span class="muestra-color" style="background:' + COLORES[i % COLORES.length] + '" aria-hidden="true"></span>' +
      '  <div class="fila-criterio-campos">' +
      '    <label class="solo-lector" for="crit-nombre-' + i + '">Nombre del criterio ' + (i + 1) + '</label>' +
      '    <input class="criterio-nombre" id="crit-nombre-' + i + '" type="text" maxlength="30" value="' + esc(c.nombre) + '" placeholder="Ej. Examen" autocomplete="off">' +
      '    <div class="control-porcentaje">' +
      '      <button type="button" class="boton-redondo" data-accion="menos" aria-label="Bajar 5 % a ' + esc(c.nombre || 'este criterio') + '">−</button>' +
      '      <label class="solo-lector" for="crit-pct-' + i + '">Porcentaje</label>' +
      '      <input class="criterio-porcentaje" id="crit-pct-' + i + '" type="number" inputmode="numeric" min="0" max="100" step="5" value="' + c.porcentaje + '">' +
      '      <span class="signo" aria-hidden="true">%</span>' +
      '      <button type="button" class="boton-redondo" data-accion="mas" aria-label="Subir 5 % a ' + esc(c.nombre || 'este criterio') + '">+</button>' +
      '    </div>' +
      (acts ? '<small class="nota">' + acts + ' actividades en tus grupos usan este criterio.</small>' : '') +
      '  </div>' +
      '  <button type="button" class="boton-quitar" data-accion="quitar" aria-label="Quitar ' + esc(c.nombre || 'criterio') + '">' +
      '    <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>' +
      '  </button>' +
      '</li>';
  }

  Cuaderno.registrar('criterios', {
    titulo: 'Mis criterios',
    seccion: 'evaluar',
    regresar: 'evaluar',
    render: function () {
      borrador = copiar(Datos.criterios);
      return '' +
        '<p class="intro">¿Cómo evalúas? Escribe tus criterios y cuánto vale cada uno. Deben sumar <strong>100&nbsp;%</strong>. Se aplican a tus ' + Datos.grupos.length + ' grupos.</p>' +
        '<section class="tarjeta">' +
        '  <div class="barra-reparto" id="barra-reparto" aria-hidden="true"></div>' +
        '  <p class="estado-total" id="estado-total" aria-live="polite"></p>' +
        '  <ul class="lista-criterios" id="lista-criterios"></ul>' +
        '  <button type="button" class="boton boton-secundario boton-bloque" id="agregar-criterio">+ Agregar criterio</button>' +
        '  <ul class="errores-criterios" id="errores-criterios" aria-live="polite"></ul>' +
        '</section>' +
        '<div class="barra-guardar">' +
        '  <button type="button" class="boton boton-secundario" id="restaurar-ejemplo">Restaurar ejemplo</button>' +
        '  <button type="button" class="boton" id="guardar-criterios">Guardar</button>' +
        '</div>';
    },
    alMostrar: function (contenedor) {
      var lista = contenedor.querySelector('#lista-criterios');
      var barra = contenedor.querySelector('#barra-reparto');
      var estado = contenedor.querySelector('#estado-total');
      var errores = contenedor.querySelector('#errores-criterios');
      var guardarBtn = contenedor.querySelector('#guardar-criterios');
      var agregarBtn = contenedor.querySelector('#agregar-criterio');

      function dibujarFilas(enfocar) {
        lista.innerHTML = borrador.map(htmlFila).join('');
        agregarBtn.hidden = borrador.length >= MAXIMO;
        if (enfocar !== undefined) {
          var campo = lista.querySelector('#crit-nombre-' + enfocar);
          if (campo) campo.focus();
        }
        actualizarResumen();
      }

      function actualizarResumen() {
        var r = validar();
        barra.innerHTML = borrador.map(function (c, i) {
          var ancho = r.total > 0 ? (100 * c.porcentaje / Math.max(100, r.total)) : 0;
          return ancho > 0 ? '<span style="width:' + ancho + '%;background:' + COLORES[i % COLORES.length] + '" title="' + esc(c.nombre) + '"></span>' : '';
        }).join('');
        var clase, texto;
        if (r.total === 100) { clase = 'ok'; texto = '✓ Total: 100 %. ¡Cuadra!'; }
        else if (r.total < 100) { clase = 'falta'; texto = 'Total: ' + r.total + ' %. Te falta ' + (100 - r.total) + ' %.'; }
        else { clase = 'sobra'; texto = 'Total: ' + r.total + ' %. Te pasaste por ' + (r.total - 100) + ' %.'; }
        estado.className = 'estado-total estado-' + clase;
        estado.textContent = texto.replace(/ %/g, ' %');
        errores.innerHTML = r.errores.map(function (e) { return '<li>' + esc(e) + '</li>'; }).join('');
        guardarBtn.disabled = !r.valido;
        guardarBtn.setAttribute('aria-disabled', String(!r.valido));
      }

      function indiceDe(elemento) {
        var fila = elemento.closest('.fila-criterio');
        return fila ? Number(fila.getAttribute('data-indice')) : -1;
      }

      lista.addEventListener('input', function (e) {
        var i = indiceDe(e.target);
        if (i < 0) return;
        if (e.target.classList.contains('criterio-nombre')) {
          borrador[i].nombre = e.target.value;
        } else if (e.target.classList.contains('criterio-porcentaje')) {
          var v = parseInt(e.target.value, 10);
          borrador[i].porcentaje = isNaN(v) ? 0 : Math.max(0, Math.min(100, v));
        }
        actualizarResumen();
      });

      // Al salir del campo de porcentaje, deja el número limpio (sin decimales ni fuera de rango).
      lista.addEventListener('change', function (e) {
        if (!e.target.classList.contains('criterio-porcentaje')) return;
        var i = indiceDe(e.target);
        if (i >= 0) e.target.value = borrador[i].porcentaje;
      });

      lista.addEventListener('click', function (e) {
        var boton = e.target.closest('[data-accion]');
        if (!boton) return;
        var i = indiceDe(boton);
        var accion = boton.getAttribute('data-accion');
        if (accion === 'quitar') {
          var quitado = borrador[i];
          var acts = actividadesCon(quitado.id);
          borrador.splice(i, 1);
          dibujarFilas();
          Cuaderno.aviso('Quitaste "' + (quitado.nombre || 'criterio') + '".' +
            (acts ? ' Sus ' + acts + ' actividades ya no contarán.' : ''), 4500);
          return;
        }
        var cambio = accion === 'mas' ? 5 : -5;
        // Redondea al múltiplo de 5 más cercano en la dirección del botón.
        var actual = borrador[i].porcentaje;
        var nuevo = cambio > 0 ? Math.floor(actual / 5) * 5 + 5 : Math.ceil(actual / 5) * 5 - 5;
        borrador[i].porcentaje = Math.max(0, Math.min(100, nuevo));
        boton.parentNode.querySelector('.criterio-porcentaje').value = borrador[i].porcentaje;
        actualizarResumen();
      });

      agregarBtn.addEventListener('click', function () {
        if (borrador.length >= MAXIMO) return;
        var usados = borrador.map(function (c) { return normal(c.nombre); });
        var sugerido = SUGERENCIAS.filter(function (s) { return usados.indexOf(normal(s)) === -1; })[0] || '';
        contadorNuevos++;
        borrador.push({ id: 'nuevo-' + Date.now() + '-' + contadorNuevos, nombre: sugerido, porcentaje: 0 });
        dibujarFilas(borrador.length - 1);
      });

      contenedor.querySelector('#restaurar-ejemplo').addEventListener('click', function () {
        borrador = copiar(EJEMPLO);
        dibujarFilas();
        Cuaderno.aviso('Volvimos al ejemplo: 40, 30, 15 y 15 %.');
      });

      guardarBtn.addEventListener('click', function () {
        var r = validar();
        if (!r.valido) return;
        Datos.criterios = borrador.map(function (c) {
          return { id: c.id, nombre: c.nombre.trim(), porcentaje: c.porcentaje };
        });
        Cuaderno.aviso('Criterios guardados. Tus calificaciones se calcularán con ellos.');
        Cuaderno.ir('evaluar');
      });

      dibujarFilas();
    }
  });
})();
