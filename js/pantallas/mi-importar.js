/*
 * Importar una lista real desde Excel (.xlsx, .xls, .ods) o CSV (fase 2).
 *
 * Rutas:
 *   #/mi-importar              elegir archivo y luego el grupo (nuevo o existente)
 *   #/mi-importar/<grupoId>    importar directo a ese grupo
 *
 * El archivo se lee en el propio celular (FileReader / arrayBuffer): NO se sube a ningún lado.
 * - CSV: se lee aquí mismo (Listas.leerCSV), funciona sin internet. Acepta UTF-8 y el
 *   "CSV (delimitado por comas)" de Excel en Windows (Windows-1252), con coma o punto y coma.
 * - Excel/ODS: usa SheetJS 0.18.5 (el mismo cargador de la pantalla del trimestre). La primera
 *   vez necesita internet; después el service worker guarda la copia.
 * Las columnas se adivinan (Listas.detectarColumnas) y el maestro las puede ajustar.
 * Solo se guardan número de lista y nombre: CURP, sexo, fechas, etc. se ignoran.
 */
(function () {
  var esc = Cuaderno.esc;
  var I = Cuaderno.iconos;
  var LIMITE_BYTES = 5 * 1024 * 1024;
  var EXT_TEXTO = { csv: 1, txt: 1, tsv: 1 };
  var EXT_HOJA = { xlsx: 1, xlsm: 1, xls: 1, ods: 1 };
  var PLANTILLA = 'ejemplos/plantilla-lista-alumnos.xlsx';

  function plural(n, uno, varios) { return n + ' ' + (n === 1 ? uno : varios); }

  // ---------- Leer el archivo ----------

  function leerBytes(archivo) {
    if (archivo.arrayBuffer) return archivo.arrayBuffer();
    return new Promise(function (resolver, rechazar) {
      var lector = new FileReader();
      lector.onload = function () { resolver(lector.result); };
      lector.onerror = function () { rechazar(lector.error); };
      lector.readAsArrayBuffer(archivo);
    });
  }

  function errorAmable(codigo) {
    var e = new Error(codigo);
    e.amable = true;
    return e;
  }

  function cargarSheetJS() {
    if (window.XLSX) return Promise.resolve(window.XLSX);
    if (window.CuadernoTrimestre && window.CuadernoTrimestre.cargarSheetJS) return window.CuadernoTrimestre.cargarSheetJS();
    return Promise.reject(new Error('Sin cargador de SheetJS'));
  }

  /** Devuelve { nombreArchivo, hojas:[{ nombre, matriz }] }. */
  function leerArchivo(archivo) {
    var nombre = archivo.name || 'archivo';
    var ext = (nombre.split('.').pop() || '').toLowerCase();
    if (!EXT_TEXTO[ext] && !EXT_HOJA[ext]) return Promise.reject(errorAmable('formato'));
    if (archivo.size > LIMITE_BYTES) return Promise.reject(errorAmable('grande'));
    if (!archivo.size) return Promise.reject(errorAmable('vacio'));
    return leerBytes(archivo).then(function (buffer) {
      if (EXT_TEXTO[ext]) {
        return { nombreArchivo: nombre, hojas: [{ nombre: nombre.replace(/\.[^.]+$/, ''), matriz: Listas.leerCSV(Listas.decodificar(buffer)) }] };
      }
      // .xlsx y .ods son archivos ZIP (empiezan con "PK"). Los .xls pueden ser binarios, XML o
      // incluso una tabla HTML (así exportan algunos sistemas escolares): SheetJS lee los tres.
      var inicio = new Uint8Array(buffer, 0, Math.min(4, buffer.byteLength));
      if (ext !== 'xls' && !(inicio[0] === 0x50 && inicio[1] === 0x4B)) return Promise.reject(errorAmable('danado'));
      return cargarSheetJS().catch(function () { throw errorAmable('sin-internet'); }).then(function (XLSX) {
        var libro;
        try {
          libro = XLSX.read(new Uint8Array(buffer), { type: 'array', cellDates: true, dense: false });
        } catch (e) {
          throw errorAmable(/password|encrypt/i.test(String(e && e.message)) ? 'contrasena' : 'danado');
        }
        var hojas = libro.SheetNames.map(function (n) {
          var filas = XLSX.utils.sheet_to_json(libro.Sheets[n], { header: 1, raw: false, defval: '', blankrows: true });
          return { nombre: n, matriz: filas.map(function (f) { return f.map(function (c) { return Listas.limpiar(c); }); }) };
        });
        return { nombreArchivo: nombre, hojas: hojas };
      });
    });
  }

  var MENSAJES = {
    formato: 'Ese tipo de archivo no se puede leer. Usa una lista de Excel (.xlsx o .xls) o un archivo .csv.',
    grande: 'El archivo pesa más de 5 MB. ¿Es la lista correcta? Guarda solo la hoja de alumnos e inténtalo de nuevo.',
    vacio: 'El archivo está vacío.',
    'sin-internet': 'Para leer archivos de Excel la primera vez se necesita internet. Conéctate e inténtalo de nuevo, o guarda tu lista como .csv (se lee sin internet), o copia y pega las columnas en "Agregar alumnos".',
    contrasena: 'El archivo tiene contraseña. Ábrelo en Excel, quítale la contraseña y vuelve a intentarlo.',
    danado: 'No pudimos leer el archivo. Puede estar dañado o no ser de Excel. Ábrelo en Excel y guárdalo de nuevo como .xlsx.',
    'sin-alumnos': 'No encontramos nombres de alumnos en el archivo. Revisa que sea la lista correcta.'
  };

  /** "lista_2B.xlsx", hoja "2° B" o un renglón "GRUPO: 2 B" → "2° B". */
  function adivinarGrupo(lectura, hoja) {
    var textos = [hoja.nombre, lectura.nombreArchivo.replace(/\.[^.]+$/, '')];
    hoja.matriz.slice(0, 10).forEach(function (f) { textos.push(f.join(' ')); });
    for (var i = 0; i < textos.length; i++) {
      var m = /(?:^|[^\dA-Za-z])([123])\s*(?:°|º|o\.?|er|do|ro)?\s*(?:grado)?\s*[-_ ]?\s*(?:grupo\s*)?["“]?([A-H])["”]?(?![A-Za-z])/i.exec(textos[i].replace(/_/g, ' '));
      if (m) return m[1] + '° ' + m[2].toUpperCase();
    }
    return '';
  }

  // ---------- Estado de la importación (vive mientras la pantalla está abierta) ----------

  var estado = null;

  function calcular() {
    var hoja = estado.lectura.hojas[estado.hoja];
    var r = Listas.extraerAlumnos(hoja.matriz, estado.mapa);
    var mayusculas = Listas.casiTodoMayusculas(r.alumnos.map(function (a) { return a.nombre; }));
    estado.mayusculas = mayusculas;
    estado.alumnos = r.alumnos.map(function (a) {
      return { nombre: mayusculas && estado.convertir ? Listas.nombrePropio(a.nombre) : a.nombre, numero: a.numero };
    });
    estado.ignorados = r.ignorados;
  }

  function elegirHoja(indice) {
    estado.hoja = indice;
    estado.mapa = Listas.detectarColumnas(estado.lectura.hojas[indice].matriz);
    calcular();
  }

  /** Primera hoja con alumnos (las listas a veces traen portada o instrucciones). */
  function mejorHoja() {
    var mejor = 0, mas = -1;
    estado.lectura.hojas.forEach(function (h, i) {
      var n = Listas.extraerAlumnos(h.matriz, Listas.detectarColumnas(h.matriz)).alumnos.length;
      if (n > mas) { mas = n; mejor = i; }
    });
    return mejor;
  }

  // ---------- Vistas ----------

  function vistaElegir(grupo) {
    return '' +
      '<section class="tarjeta">' +
      '  <h2>Elige tu lista</h2>' +
      '  <p>Sirve la lista en Excel que te da control escolar (.xlsx o .xls) o un archivo .csv. La app busca sola las columnas de número, apellidos y nombre.</p>' +
      '  <label class="boton boton-bloque boton-archivo">' + I.subir + '<span>Elegir archivo</span>' +
      '    <input type="file" id="archivo-lista" accept=".xlsx,.xls,.xlsm,.ods,.csv,.txt,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-excel,text/csv">' +
      '  </label>' +
      '  <p class="cargando" id="leyendo" hidden role="status">Leyendo el archivo…</p>' +
      '  <p class="error-campo" id="error-archivo" role="alert"></p>' +
      '  <p class="nota nota-candado">El archivo se lee aquí, en tu dispositivo. <strong>No se sube a internet.</strong> Solo se guardan el número de lista y el nombre; la CURP y otros datos se ignoran.</p>' +
      '</section>' +
      '<section class="tarjeta tarjeta-plantilla">' +
      '  <h2>¿No tienes la lista en Excel?</h2>' +
      '  <p>Descarga la plantilla, escribe a tus alumnos y súbela aquí.' +
      (grupo ? ' O, si la tienes en otro lado, <a href="#/mi-agregar/' + esc(grupo.id) + '">cópiala y pégala</a>.' : '') + '</p>' +
      '  <a class="boton boton-secundario boton-bloque" href="' + PLANTILLA + '" download>' + I.descarga + 'Descargar plantilla</a>' +
      '</section>';
  }

  function opcionesColumna(hoja, actual) {
    var anchos = 0;
    hoja.matriz.forEach(function (f) { if (f.length > anchos) anchos = f.length; });
    var html = '<option value="-1"' + (actual === -1 ? ' selected' : '') + '>— Ninguna —</option>';
    for (var c = 0; c < anchos; c++) {
      var ejemplo = '';
      for (var f = estado.mapa.filaInicio; f < hoja.matriz.length && !ejemplo; f++) ejemplo = hoja.matriz[f][c] || '';
      html += '<option value="' + c + '"' + (actual === c ? ' selected' : '') + '>Columna ' + Listas.letraColumna(c) +
        (ejemplo ? ' · ' + esc(ejemplo.length > 22 ? ejemplo.slice(0, 22) + '…' : ejemplo) : '') + '</option>';
    }
    return html;
  }

  function vistaRevisar(grupoFijo) {
    var hoja = estado.lectura.hojas[estado.hoja];
    var n = estado.alumnos.length;
    var muestra = estado.alumnos.slice(0, 8);
    var grupos = Almacen.grupos();
    var destino = grupoFijo || (estado.destino !== 'nuevo' ? Almacen.grupo(estado.destino) : null);
    var actuales = destino ? Almacen.cuantosAlumnos(destino.id) : 0;
    var exceso = (estado.modoLista === 'agregar' ? actuales : 0) + n > Almacen.LIMITE_ALUMNOS;

    var resumen = n
      ? '<p class="resultado-ok">' + I.lista + '<span>Encontramos <strong>' + plural(n, 'alumno', 'alumnos') + '</strong> en <em>' + esc(estado.lectura.nombreArchivo) + '</em>' +
        (estado.lectura.hojas.length > 1 ? ' (hoja «' + esc(hoja.nombre) + '»)' : '') + '.</span></p>'
      : '<p class="aviso-chico aviso-chico-ambar">' + esc(MENSAJES['sin-alumnos']) + ' Prueba con otra hoja o ajusta las columnas.</p>';

    var tabla = n
      ? '<div class="tabla-desplazable"><table class="tabla tabla-previa">' +
        '<thead><tr><th>N.°</th><th>Nombre</th></tr></thead><tbody>' +
        muestra.map(function (a) { return '<tr><td>' + (a.numero || '—') + '</td><td>' + esc(a.nombre) + '</td></tr>'; }).join('') +
        (n > 8 ? '<tr class="fila-mas"><td colspan="2">… y ' + (n - 8) + ' más</td></tr>' : '') +
        '</tbody></table></div>'
      : '';

    var ignorados = estado.ignorados.length
      ? '<details class="ignorados"><summary>Se saltaron ' + plural(estado.ignorados.length, 'renglón', 'renglones') + ' que no parecen alumnos</summary><ul>' +
        estado.ignorados.slice(0, 12).map(function (x) { return '<li>Renglón ' + x.renglon + ': ' + esc(x.texto.length > 50 ? x.texto.slice(0, 50) + '…' : x.texto) + '</li>'; }).join('') +
        (estado.ignorados.length > 12 ? '<li>…</li>' : '') + '</ul></details>'
      : '';

    var selectorHoja = estado.lectura.hojas.length > 1
      ? '<label class="campo"><span>Hoja del archivo</span><select id="imp-hoja">' +
        estado.lectura.hojas.map(function (h, i) { return '<option value="' + i + '"' + (i === estado.hoja ? ' selected' : '') + '>' + esc(h.nombre) + '</option>'; }).join('') +
        '</select></label>'
      : '';

    var m = estado.mapa;
    var ajustes = '' +
      '<details class="ajustar-columnas"' + (n ? '' : ' open') + '><summary>¿Algo no se ve bien? Ajustar columnas</summary>' +
      '  <p class="nota">Si el nombre completo está en una sola columna, elígela en "Nombre completo". Si está separado, usa las otras tres.</p>' +
      '  <label class="campo"><span>Nombre completo (una sola columna)</span><select data-columna="completo">' + opcionesColumna(hoja, m.completo) + '</select></label>' +
      '  <label class="campo"><span>Apellido paterno (o "Apellidos")</span><select data-columna="paterno">' + opcionesColumna(hoja, m.paterno) + '</select></label>' +
      '  <label class="campo"><span>Apellido materno</span><select data-columna="materno">' + opcionesColumna(hoja, m.materno) + '</select></label>' +
      '  <label class="campo"><span>Nombre(s)</span><select data-columna="nombres">' + opcionesColumna(hoja, m.nombres) + '</select></label>' +
      '  <label class="campo"><span>Número de lista</span><select data-columna="numero">' + opcionesColumna(hoja, m.numero) + '</select></label>' +
      '  <label class="campo"><span>Los alumnos empiezan en el renglón</span><input type="number" id="imp-fila" inputmode="numeric" min="1" max="' + Math.max(1, hoja.matriz.length) + '" value="' + (m.filaInicio + 1) + '"></label>' +
      '</details>';

    var casilla = estado.mayusculas
      ? '<label class="interruptor-linea"><input type="checkbox" id="imp-mayusculas"' + (estado.convertir ? ' checked' : '') + '>' +
        '<span>Cambiar MAYÚSCULAS a nombre propio <small>(GARCÍA LÓPEZ → García López)</small></span></label>'
      : '';

    var bloqueDestino;
    if (grupoFijo) {
      bloqueDestino = '<p>Se agregarán a <strong>' + esc(grupoFijo.nombre) + '</strong>.</p>';
    } else {
      bloqueDestino = '' +
        '<label class="campo"><span>¿A qué grupo?</span><select id="imp-destino">' +
        '<option value="nuevo"' + (estado.destino === 'nuevo' ? ' selected' : '') + '>Un grupo nuevo</option>' +
        grupos.map(function (g) { return '<option value="' + esc(g.id) + '"' + (estado.destino === g.id ? ' selected' : '') + '>' + esc(g.nombre) + '</option>'; }).join('') +
        '</select></label>' +
        (estado.destino === 'nuevo'
          ? '<label class="campo"><span>Nombre del grupo nuevo</span><input type="text" id="imp-nombre-grupo" maxlength="' + Almacen.LIMITE_NOMBRE_GRUPO + '" autocomplete="off" placeholder="Ejemplo: 2° B" value="' + esc(estado.nombreGrupo) + '"></label>'
          : '');
    }
    if (destino && actuales) {
      bloqueDestino += '' +
        '<fieldset class="campo opciones-reemplazo"><legend>' + esc(destino.nombre) + ' ya tiene ' + plural(actuales, 'alumno', 'alumnos') + '</legend>' +
        '<label class="interruptor-linea"><input type="radio" name="imp-modo" value="agregar"' + (estado.modoLista === 'agregar' ? ' checked' : '') + '><span>Agregar al final de la lista</span></label>' +
        '<label class="interruptor-linea"><input type="radio" name="imp-modo" value="reemplazar"' + (estado.modoLista === 'reemplazar' ? ' checked' : '') + '><span>Reemplazar la lista <small>(se quitan los ' + plural(actuales, 'alumno actual', 'alumnos actuales') + (Almacen.fechasDeLista(destino.id).length ? ' y su asistencia' : '') + ')</small></span></label>' +
        '</fieldset>';
    }

    return '' +
      '<section class="tarjeta">' +
      '  <h2>Revisa que esté bien</h2>' +
      resumen + selectorHoja + tabla + ignorados + casilla + ajustes +
      '</section>' +
      '<section class="tarjeta">' +
      '  <h2>Guardar en</h2>' +
      bloqueDestino +
      (exceso ? '<p class="aviso-chico aviso-chico-ambar">Un grupo puede tener hasta ' + Almacen.LIMITE_ALUMNOS + ' alumnos. Revisa la hoja o las columnas elegidas.</p>' : '') +
      '  <p class="error-campo" id="error-importar" role="alert"></p>' +
      '  <div class="dialogo-acciones">' +
      '    <button type="button" class="boton" id="imp-guardar"' + (n && !exceso ? '' : ' disabled') + '>' + (n ? 'Importar ' + plural(n, 'alumno', 'alumnos') : 'Importar') + '</button>' +
      '    <button type="button" class="boton boton-secundario" id="imp-otro">Elegir otro archivo</button>' +
      '  </div>' +
      '</section>';
  }

  // ---------- Pantalla ----------

  Cuaderno.registrar('mi-importar', {
    titulo: 'Importar lista',
    seccion: 'grupos',
    regresar: function (p) { return p[0] ? 'mi-grupo/' + p[0] : 'mis-grupos'; },
    datosReales: true,
    render: function (p) {
      estado = null;
      var grupo = p[0] ? Almacen.grupo(p[0]) : null;
      if (p[0] && !grupo) return Cuaderno.misGrupos.noEncontrado('No encontramos ese grupo');
      return '' +
        '<ol class="pasos-progreso pasos-dos" aria-label="Pasos"><li class="activo">Elegir archivo</li><li>Revisar y guardar</li></ol>' +
        (grupo ? '<p class="intro">Lista para <strong>' + esc(grupo.nombre) + '</strong></p>' : '') +
        '<div id="paso-importar">' + vistaElegir(grupo) + '</div>';
    },
    alMostrar: function (contenedor, p) {
      var grupoFijo = p[0] ? Almacen.grupo(p[0]) : null;
      if (p[0] && !grupoFijo) return;
      var caja = contenedor.querySelector('#paso-importar');
      var marcas = contenedor.querySelectorAll('.pasos-progreso li');

      function marcarPaso(n) {
        marcas.forEach(function (li, i) {
          li.classList.toggle('activo', i === n - 1);
          li.classList.toggle('hecho', i < n - 1);
        });
      }

      function pintarRevisar(enfocar) {
        var activo = document.activeElement && document.activeElement.id;
        var abierto = caja.querySelector('.ajustar-columnas');
        abierto = abierto ? abierto.open : null;
        caja.innerHTML = vistaRevisar(grupoFijo);
        if (abierto !== null && caja.querySelector('.ajustar-columnas')) caja.querySelector('.ajustar-columnas').open = abierto;
        if (enfocar) {
          var h = caja.querySelector('h2');
          h.setAttribute('tabindex', '-1');
          h.focus();
          window.scrollTo(0, 0);
        } else if (activo && caja.querySelector('#' + activo)) {
          caja.querySelector('#' + activo).focus();
        }
      }

      function pintarElegir() {
        estado = null;
        caja.innerHTML = vistaElegir(grupoFijo);
        marcarPaso(1);
        conectarArchivo();
      }

      function conectarArchivo() {
        var input = caja.querySelector('#archivo-lista');
        var leyendo = caja.querySelector('#leyendo');
        var error = caja.querySelector('#error-archivo');
        input.addEventListener('change', function () {
          var archivo = input.files && input.files[0];
          if (!archivo) return;
          error.textContent = '';
          leyendo.hidden = false;
          leerArchivo(archivo).then(function (lectura) {
            estado = {
              lectura: lectura, hoja: 0, mapa: null, alumnos: [], ignorados: [], mayusculas: false, convertir: true,
              destino: grupoFijo ? grupoFijo.id : 'nuevo', nombreGrupo: '', modoLista: 'agregar'
            };
            elegirHoja(mejorHoja());
            if (!estado.alumnos.length && lectura.hojas.every(function (h) { return !h.matriz.some(function (f) { return f.some(Boolean); }); })) {
              throw errorAmable('sin-alumnos');
            }
            var sugerido = adivinarGrupo(lectura, lectura.hojas[estado.hoja]);
            estado.nombreGrupo = sugerido;
            if (!grupoFijo && sugerido) {
              // Si ya existe un grupo con ese nombre, se propone ese.
              var existe = Almacen.grupos().filter(function (g) { return Almacen.comparar(g.nombre, sugerido) === 0; })[0];
              if (existe) estado.destino = existe.id;
            }
            marcarPaso(2);
            pintarRevisar(true);
          }).catch(function (e) {
            estado = null;
            leyendo.hidden = true;
            input.value = '';
            if (!(e && e.amable)) console.warn('No se pudo leer el archivo:', e);
            error.textContent = MENSAJES[e && e.amable ? e.message : 'danado'] || MENSAJES.danado;
          });
        });
      }

      // Cambios en la revisión (delegados: la vista se vuelve a dibujar).
      caja.addEventListener('change', function (e) {
        if (!estado) return;
        var t = e.target;
        if (t.id === 'imp-hoja') { elegirHoja(Number(t.value)); pintarRevisar(); return; }
        if (t.id === 'imp-mayusculas') { estado.convertir = t.checked; calcular(); pintarRevisar(); return; }
        if (t.id === 'imp-destino') { estado.destino = t.value; pintarRevisar(); return; }
        if (t.name === 'imp-modo') { estado.modoLista = t.value; pintarRevisar(); return; }
        if (t.id === 'imp-fila') {
          var f = Math.round(Number(t.value));
          if (isFinite(f) && f >= 1) { estado.mapa.filaInicio = f - 1; calcular(); pintarRevisar(); }
          return;
        }
        var col = t.getAttribute && t.getAttribute('data-columna');
        if (col) {
          estado.mapa[col] = Number(t.value);
          // Nombre completo y columnas separadas se excluyen entre sí.
          if (col === 'completo' && estado.mapa.completo !== -1) { estado.mapa.paterno = estado.mapa.materno = estado.mapa.nombres = -1; }
          if (col !== 'completo' && col !== 'numero' && estado.mapa[col] !== -1) estado.mapa.completo = -1;
          calcular();
          pintarRevisar();
        }
      });
      caja.addEventListener('input', function (e) {
        if (estado && e.target.id === 'imp-nombre-grupo') {
          estado.nombreGrupo = e.target.value;
          caja.querySelector('#error-importar').textContent = '';
        }
      });

      caja.addEventListener('click', function (e) {
        if (!estado) return;
        if (e.target.closest('#imp-otro')) { pintarElegir(); return; }
        if (!e.target.closest('#imp-guardar')) return;
        var error = caja.querySelector('#error-importar');
        var grupo = grupoFijo || (estado.destino !== 'nuevo' ? Almacen.grupo(estado.destino) : null);
        var creado = null;
        if (!grupo) {
          var rg = Almacen.crearGrupo({ nombre: estado.nombreGrupo });
          if (!rg.ok) {
            error.textContent = rg.error;
            var campo = caja.querySelector('#imp-nombre-grupo');
            if (campo) campo.focus();
            return;
          }
          grupo = creado = rg.grupo;
        }
        var reemplazar = estado.modoLista === 'reemplazar' && Almacen.cuantosAlumnos(grupo.id) > 0;
        var r = reemplazar ? Almacen.reemplazarAlumnos(grupo.id, estado.alumnos) : Almacen.agregarAlumnos(grupo.id, estado.alumnos);
        if (!r.ok) {
          if (creado) Almacen.borrarGrupo(creado.id);
          error.textContent = r.error;
          return;
        }
        Cuaderno.misGrupos.avisarGuardado(r, (reemplazar ? 'Lista reemplazada: ' : 'Listo: ') + plural(r.agregados, 'alumno', 'alumnos') + ' en ' + grupo.nombre + '.');
        estado = null;
        Cuaderno.ir('mi-grupo/' + grupo.id);
      });

      conectarArchivo();
    }
  });

  // Para pruebas.
  window.CuadernoImportar = { leerArchivo: leerArchivo, adivinarGrupo: adivinarGrupo };
})();
