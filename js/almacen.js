/*
 * Proyecto Cuaderno — datos REALES del maestro (fase 2).
 *
 * Todo se guarda SOLO en este navegador (localStorage). Nada sale del teléfono:
 * no hay servidor ni cuentas. Los datos de la demostración (js/datos.js) no se tocan.
 *
 * Qué guarda (window.Almacen):
 *   grupos  → [{ id:'g-…', nombre:'1° A', asignatura:'Tecnología', color:'#1F4E79', creado:'AAAA-MM-DD' }]
 *   alumnos → [{ id:'a-…', grupoId:'g-…', numero:1, nombre:'García López Ana Sofía' }]
 *   asistencias → { [grupoId]: { 'AAAA-MM-DD': { [alumnoId]: 'A'|'F'|'R'|'J' } } }   (P18)
 *   observaciones → { [alumnoId]: 'texto para la familia' }                          (P20)
 *   ajustes → { docente: 'Nombre para firmar', escuela: 'Nombre de la escuela' }       (P20)
 *   diario → { [grupoId]: { 'AAAA-MM-DD': { tema, incidencias, pendientes, hecho, editado } } }   (P21)
 *   calendario → null (se usa el de ejemplo) o [{ id, tipo, nombre, inicio, fin }] si el maestro lo cambió   (P22)
 *   (Versiones posteriores pueden agregar más colecciones dentro del mismo objeto.)
 *
 * Reglas:
 * - Toda lectura y escritura de localStorage va dentro de try/catch.
 * - Si el navegador no deja guardar (modo privado, almacenamiento lleno o bloqueado),
 *   la app sigue funcionando con los datos en memoria y avisa con Almacen.disponible() === false
 *   o con { ok:true, guardado:false } en cada cambio.
 * - Si lo guardado está dañado, NO se sobrescribe a ciegas: se copia primero a
 *   CLAVE + '.danado' para poder rescatarlo.
 * - Cada función que cambia algo devuelve { ok, error, guardado, ... }.
 */
(function () {
  'use strict';

  var CLAVE = 'cuaderno.mis-datos.v1';
  var CLAVE_MODO = 'cuaderno.modo';
  var VERSION_DATOS = 1;
  var LIMITE_NOMBRE_GRUPO = 30;
  var LIMITE_NOMBRE_ALUMNO = 80;
  var LIMITE_ALUMNOS = 80;

  var COLORES = ['#1F4E79', '#2E7D32', '#8A5300', '#6A1B9A', '#00695C', '#B3261E', '#37474F', '#AD1457'];

  var memoria = null;
  var disponible = probarAlmacenamiento();
  var persistenciaPedida = false;

  function probarAlmacenamiento() {
    try {
      var k = 'cuaderno.prueba';
      window.localStorage.setItem(k, '1');
      window.localStorage.removeItem(k);
      return true;
    } catch (e) {
      return false;
    }
  }

  function vacio() { return { version: VERSION_DATOS, grupos: [], alumnos: [], asistencias: {}, observaciones: {}, ajustes: { docente: '', escuela: '' }, diario: {}, calendario: null }; }
  var TIPOS_EVENTO = { periodo: 1, cte: 1, vacaciones: 1, suspension: 1, entrega: 1, otro: 1 };
  var LIMITE_NOTA = 1000;
  var CAMPOS_NOTA = ['tema', 'incidencias', 'pendientes'];
  var LIMITE_OBSERVACION = 500;

  var TIPOS = { A: 1, F: 1, R: 1, J: 1 };
  var FECHA = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/;

  function texto(v) { return typeof v === 'string' ? v : (v == null ? '' : String(v)); }

  /** Quita espacios de más (incluidos los "duros" que vienen de Excel). */
  function limpiar(v) {
    return texto(v).replace(/[   \t]/g, ' ').replace(/\s+/g, ' ').trim();
  }

  /** Acepta solo lo que tiene forma correcta; descarta lo demás sin romper la app. */
  function normalizar(d) {
    var r = vacio();
    if (!d || typeof d !== 'object') return r;
    var ids = {};
    (Array.isArray(d.grupos) ? d.grupos : []).forEach(function (g) {
      if (!g || typeof g.id !== 'string' || !limpiar(g.nombre)) return;
      ids[g.id] = true;
      r.grupos.push({
        id: g.id,
        nombre: limpiar(g.nombre).slice(0, LIMITE_NOMBRE_GRUPO),
        asignatura: limpiar(g.asignatura).slice(0, 40),
        color: COLORES.indexOf(g.color) !== -1 ? g.color : COLORES[0],
        creado: texto(g.creado)
      });
    });
    (Array.isArray(d.alumnos) ? d.alumnos : []).forEach(function (a) {
      if (!a || typeof a.id !== 'string' || !ids[a.grupoId] || !limpiar(a.nombre)) return;
      var n = Number(a.numero);
      r.alumnos.push({
        id: a.id,
        grupoId: a.grupoId,
        numero: isFinite(n) && n > 0 ? Math.floor(n) : 0,
        nombre: limpiar(a.nombre).slice(0, LIMITE_NOMBRE_ALUMNO)
      });
    });
    // Asistencia: solo de grupos y alumnos que existen, fechas y valores válidos.
    var deGrupo = {};
    r.alumnos.forEach(function (a) { deGrupo[a.id] = a.grupoId; });
    var asis = d.asistencias && typeof d.asistencias === 'object' ? d.asistencias : {};
    Object.keys(asis).forEach(function (gid) {
      if (!ids[gid] || !asis[gid] || typeof asis[gid] !== 'object') return;
      Object.keys(asis[gid]).forEach(function (fecha) {
        var marcas = asis[gid][fecha];
        if (!FECHA.test(fecha) || !marcas || typeof marcas !== 'object') return;
        var limpias = {}, hay = false;
        Object.keys(marcas).forEach(function (aid) {
          if (deGrupo[aid] === gid && TIPOS[marcas[aid]]) { limpias[aid] = marcas[aid]; hay = true; }
        });
        if (hay) { r.asistencias[gid] = r.asistencias[gid] || {}; r.asistencias[gid][fecha] = limpias; }
      });
    });
    var obs = d.observaciones && typeof d.observaciones === 'object' ? d.observaciones : {};
    Object.keys(obs).forEach(function (aid) {
      if (deGrupo[aid] && typeof obs[aid] === 'string' && obs[aid].trim()) r.observaciones[aid] = obs[aid].trim().slice(0, LIMITE_OBSERVACION);
    });
    var dia = d.diario && typeof d.diario === 'object' ? d.diario : {};
    Object.keys(dia).forEach(function (gid) {
      if (!ids[gid] || !dia[gid] || typeof dia[gid] !== 'object') return;
      Object.keys(dia[gid]).forEach(function (fecha) {
        var n = limpiarNota(dia[gid][fecha]);
        if (FECHA.test(fecha) && n) { r.diario[gid] = r.diario[gid] || {}; r.diario[gid][fecha] = n; }
      });
    });
    if (Array.isArray(d.calendario)) {
      r.calendario = d.calendario.map(limpiarEvento).filter(Boolean);
    }
    var aj = d.ajustes && typeof d.ajustes === 'object' ? d.ajustes : {};
    r.ajustes = { docente: limpiar(aj.docente).slice(0, 60), escuela: limpiar(aj.escuela).slice(0, 80) };
    // Conserva colecciones que agreguen versiones posteriores, sin tocarlas.
    Object.keys(d).forEach(function (k) {
      if (!(k in r)) r[k] = d[k];
    });
    return r;
  }

  /** Evento del calendario con forma correcta, o null. */
  function limpiarEvento(e) {
    if (!e || typeof e !== 'object' || !TIPOS_EVENTO[e.tipo] || !FECHA.test(e.inicio)) return null;
    var fin = FECHA.test(e.fin) && e.fin >= e.inicio ? e.fin : e.inicio;
    var nombre = limpiar(e.nombre).slice(0, 60);
    if (!nombre) return null;
    return { id: typeof e.id === 'string' && e.id ? e.id : nuevoId('e'), tipo: e.tipo, nombre: nombre, inicio: e.inicio, fin: fin };
  }

  /** Nota del diario con forma correcta, o null si está vacía. */
  function limpiarNota(n) {
    if (!n || typeof n !== 'object') return null;
    var r = {}, hay = false;
    CAMPOS_NOTA.forEach(function (k) {
      var t = typeof n[k] === 'string' ? n[k].replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim().slice(0, LIMITE_NOTA) : '';
      r[k] = t;
      if (t) hay = true;
    });
    if (!hay) return null;
    r.hecho = !!n.hecho && !!r.pendientes;
    r.editado = typeof n.editado === 'string' ? n.editado : '';
    return r;
  }

  function leer() {
    if (memoria) return memoria;
    var crudo = null;
    if (disponible) {
      try { crudo = window.localStorage.getItem(CLAVE); } catch (e) { crudo = null; }
    }
    if (!crudo) { memoria = vacio(); return memoria; }
    try {
      memoria = normalizar(JSON.parse(crudo));
    } catch (e) {
      // Datos dañados: se apartan antes de empezar de cero.
      try { window.localStorage.setItem(CLAVE + '.danado', crudo); } catch (e2) { /* sin espacio */ }
      console.warn('Los datos guardados estaban dañados; se apartaron en "' + CLAVE + '.danado".');
      memoria = vacio();
    }
    return memoria;
  }

  /** Pide al navegador que no borre estos datos por falta de espacio (si lo permite). */
  function pedirPersistencia() {
    if (persistenciaPedida) return;
    persistenciaPedida = true;
    try {
      if (navigator.storage && navigator.storage.persist) {
        navigator.storage.persist().catch(function () { /* no pasa nada */ });
      }
    } catch (e) { /* no pasa nada */ }
  }

  function guardar() {
    if (!disponible) return false;
    try {
      window.localStorage.setItem(CLAVE, JSON.stringify(memoria));
      pedirPersistencia();
      return true;
    } catch (e) {
      console.warn('No se pudo guardar en este dispositivo:', e && e.name);
      return false;
    }
  }

  function nuevoId(prefijo) {
    return prefijo + '-' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function hoyISO() {
    var h = new Date();
    return h.getFullYear() + '-' + (h.getMonth() < 9 ? '0' : '') + (h.getMonth() + 1) + '-' + (h.getDate() < 10 ? '0' : '') + h.getDate();
  }

  function comparar(a, b) {
    return a.localeCompare(b, 'es', { numeric: true, sensitivity: 'base' });
  }

  function copia(o) { return o ? JSON.parse(JSON.stringify(o)) : null; }

  function resultado(extra) {
    var r = { ok: true, guardado: guardar() };
    for (var k in extra) r[k] = extra[k];
    return r;
  }

  function fallo(error) { return { ok: false, error: error, guardado: false }; }

  function buscarGrupo(id) {
    var d = leer();
    for (var i = 0; i < d.grupos.length; i++) if (d.grupos[i].id === id) return d.grupos[i];
    return null;
  }

  function buscarAlumno(id) {
    var d = leer();
    for (var i = 0; i < d.alumnos.length; i++) if (d.alumnos[i].id === id) return d.alumnos[i];
    return null;
  }

  function alumnosInternos(grupoId) {
    return leer().alumnos.filter(function (a) { return a.grupoId === grupoId; })
      .sort(function (a, b) { return (a.numero || 9999) - (b.numero || 9999) || comparar(a.nombre, b.nombre); });
  }

  function validarNombreGrupo(nombre, idPropio) {
    var n = limpiar(nombre);
    if (!n) return { error: 'Escribe el nombre del grupo, por ejemplo "1° A".' };
    if (n.length > LIMITE_NOMBRE_GRUPO) return { error: 'El nombre es muy largo (máximo ' + LIMITE_NOMBRE_GRUPO + ' letras).' };
    var repetido = leer().grupos.some(function (g) { return g.id !== idPropio && comparar(g.nombre, n) === 0; });
    if (repetido) return { error: 'Ya tienes un grupo llamado "' + n + '". Usa otro nombre.' };
    return { nombre: n };
  }

  function validarNombreAlumno(nombre) {
    var n = limpiar(nombre);
    if (!n) return { error: 'Escribe el nombre del alumno.' };
    if (n.length > LIMITE_NOMBRE_ALUMNO) return { error: 'El nombre es muy largo (máximo ' + LIMITE_NOMBRE_ALUMNO + ' letras).' };
    if (!/\p{L}/u.test(n)) return { error: 'El nombre debe tener letras.' };
    return { nombre: n };
  }

  var Almacen = {
    COLORES: COLORES,
    LIMITE_ALUMNOS: LIMITE_ALUMNOS,
    LIMITE_NOMBRE_ALUMNO: LIMITE_NOMBRE_ALUMNO,
    LIMITE_NOMBRE_GRUPO: LIMITE_NOMBRE_GRUPO,
    limpiar: limpiar,
    comparar: comparar,

    /** false si el navegador no deja guardar (lo capturado se pierde al cerrar). */
    disponible: function () { return disponible; },

    // ---------- Modo: 'demo' (datos inventados) o 'real' (Mis grupos reales) ----------

    modo: function () {
      try { return window.localStorage.getItem(CLAVE_MODO) === 'real' ? 'real' : 'demo'; } catch (e) { return Almacen._modoMemoria || 'demo'; }
    },
    ponerModo: function (modo) {
      var m = modo === 'real' ? 'real' : 'demo';
      Almacen._modoMemoria = m;
      try { window.localStorage.setItem(CLAVE_MODO, m); } catch (e) { /* queda en memoria */ }
      document.dispatchEvent(new CustomEvent('cuaderno:modo', { detail: m }));
    },

    // ---------- Grupos ----------

    grupos: function () {
      return leer().grupos.slice().sort(function (a, b) { return comparar(a.nombre, b.nombre); }).map(copia);
    },
    grupo: function (id) { return copia(buscarGrupo(id)); },
    cuantosAlumnos: function (grupoId) { return alumnosInternos(grupoId).length; },

    crearGrupo: function (datos) {
      datos = datos || {};
      var v = validarNombreGrupo(datos.nombre, null);
      if (v.error) return fallo(v.error);
      var d = leer();
      var g = {
        id: nuevoId('g'),
        nombre: v.nombre,
        asignatura: limpiar(datos.asignatura).slice(0, 40),
        color: COLORES.indexOf(datos.color) !== -1 ? datos.color : COLORES[d.grupos.length % COLORES.length],
        creado: hoyISO()
      };
      d.grupos.push(g);
      return resultado({ grupo: copia(g) });
    },

    editarGrupo: function (id, cambios) {
      var g = buscarGrupo(id);
      if (!g) return fallo('No encontramos ese grupo.');
      cambios = cambios || {};
      if ('nombre' in cambios) {
        var v = validarNombreGrupo(cambios.nombre, id);
        if (v.error) return fallo(v.error);
        g.nombre = v.nombre;
      }
      if ('asignatura' in cambios) g.asignatura = limpiar(cambios.asignatura).slice(0, 40);
      if ('color' in cambios && COLORES.indexOf(cambios.color) !== -1) g.color = cambios.color;
      return resultado({ grupo: copia(g) });
    },

    /** Borra el grupo y TODOS sus alumnos. */
    borrarGrupo: function (id) {
      var d = leer();
      if (!buscarGrupo(id)) return fallo('No encontramos ese grupo.');
      d.grupos = d.grupos.filter(function (g) { return g.id !== id; });
      d.alumnos.forEach(function (a) { if (a.grupoId === id) delete d.observaciones[a.id]; });
      d.alumnos = d.alumnos.filter(function (a) { return a.grupoId !== id; });
      delete d.asistencias[id];
      delete d.diario[id];
      return resultado({});
    },

    // ---------- Alumnos ----------

    alumnosDe: function (grupoId) { return alumnosInternos(grupoId).map(copia); },
    alumno: function (id) { return copia(buscarAlumno(id)); },

    /**
     * Agrega alumnos al final de la lista.
     * entradas: [{ nombre, numero? }] (o textos). Si un número ya está ocupado o falta,
     * se le da el siguiente libre.
     */
    agregarAlumnos: function (grupoId, entradas) {
      if (!buscarGrupo(grupoId)) return fallo('No encontramos ese grupo.');
      var actuales = alumnosInternos(grupoId);
      var lista = (entradas || []).map(function (e) { return typeof e === 'string' ? { nombre: e } : (e || {}); });
      var validos = [];
      for (var i = 0; i < lista.length; i++) {
        var v = validarNombreAlumno(lista[i].nombre);
        if (v.error) continue;
        validos.push({ nombre: v.nombre, numero: Number(lista[i].numero) });
      }
      if (!validos.length) return fallo('No hay nombres para agregar.');
      if (actuales.length + validos.length > LIMITE_ALUMNOS) {
        return fallo('Un grupo puede tener hasta ' + LIMITE_ALUMNOS + ' alumnos. Este ya tiene ' + actuales.length + '.');
      }
      var usados = {};
      var mayor = 0;
      actuales.forEach(function (a) { usados[a.numero] = true; if (a.numero > mayor) mayor = a.numero; });
      var d = leer();
      var nuevos = validos.map(function (v) {
        var n = v.numero;
        if (!(isFinite(n) && n > 0 && n === Math.floor(n) && n <= 999 && !usados[n])) n = mayor + 1;
        usados[n] = true;
        if (n > mayor) mayor = n;
        var a = { id: nuevoId('a'), grupoId: grupoId, numero: n, nombre: v.nombre };
        d.alumnos.push(a);
        return copia(a);
      });
      return resultado({ agregados: nuevos.length, alumnos: nuevos });
    },

    /** Quita todos los alumnos del grupo y pone la lista nueva (se usa al importar). */
    reemplazarAlumnos: function (grupoId, entradas) {
      if (!buscarGrupo(grupoId)) return fallo('No encontramos ese grupo.');
      var d = leer();
      var respaldo = d.alumnos.slice();
      d.alumnos = d.alumnos.filter(function (a) { return a.grupoId !== grupoId; });
      var respaldoAsis = d.asistencias[grupoId];
      delete d.asistencias[grupoId]; // la lista nueva tiene alumnos nuevos: su historial empieza de cero
      var r = Almacen.agregarAlumnos(grupoId, entradas);
      if (!r.ok) { d.alumnos = respaldo; if (respaldoAsis) d.asistencias[grupoId] = respaldoAsis; return r; }
      respaldo.forEach(function (a) { if (a.grupoId === grupoId) delete d.observaciones[a.id]; });
      guardar();
      return r;
    },

    editarAlumno: function (id, cambios) {
      var a = buscarAlumno(id);
      if (!a) return fallo('No encontramos a ese alumno.');
      cambios = cambios || {};
      var nombre = a.nombre, numero = a.numero;
      if ('nombre' in cambios) {
        var v = validarNombreAlumno(cambios.nombre);
        if (v.error) return fallo(v.error);
        nombre = v.nombre;
      }
      if ('numero' in cambios) {
        var n = Number(cambios.numero);
        if (!(isFinite(n) && n >= 1 && n <= 999 && n === Math.floor(n))) return fallo('El número de lista debe ser un número entero de 1 a 999.');
        var ocupado = alumnosInternos(a.grupoId).filter(function (x) { return x.id !== id && x.numero === n; })[0];
        if (ocupado) return fallo('El número ' + n + ' ya lo tiene ' + ocupado.nombre + '.');
        numero = n;
      }
      a.nombre = nombre;
      a.numero = numero;
      return resultado({ alumno: copia(a) });
    },

    borrarAlumno: function (id) {
      var d = leer();
      if (!buscarAlumno(id)) return fallo('No encontramos a ese alumno.');
      var gid = buscarAlumno(id).grupoId;
      d.alumnos = d.alumnos.filter(function (a) { return a.id !== id; });
      delete d.observaciones[id];
      var asis = d.asistencias[gid] || {};
      Object.keys(asis).forEach(function (f) {
        delete asis[f][id];
        if (!Object.keys(asis[f]).length) delete asis[f];
      });
      return resultado({});
    },

    /** Ordena por nombre (como viene: apellidos primero) y renumera 1, 2, 3… */
    ordenarYRenumerar: function (grupoId) {
      if (!buscarGrupo(grupoId)) return fallo('No encontramos ese grupo.');
      var lista = alumnosInternos(grupoId).slice().sort(function (a, b) { return comparar(a.nombre, b.nombre); });
      lista.forEach(function (a, i) { a.numero = i + 1; });
      return resultado({});
    },

    /** Renumera 1, 2, 3… respetando el orden actual (sirve para cerrar huecos tras una baja). */
    renumerar: function (grupoId) {
      if (!buscarGrupo(grupoId)) return fallo('No encontramos ese grupo.');
      alumnosInternos(grupoId).forEach(function (a, i) { a.numero = i + 1; });
      return resultado({});
    },

    // ---------- Asistencia (P18) ----------

    hoy: hoyISO,
    /** ¿Es una fecha real 'AAAA-MM-DD'? (rechaza 2026-02-30) */
    esFecha: function (f) {
      if (!FECHA.test(String(f))) return false;
      var p = f.split('-').map(Number);
      var d = new Date(p[0], p[1] - 1, p[2]);
      return d.getFullYear() === p[0] && d.getMonth() === p[1] - 1 && d.getDate() === p[2];
    },

    /** Marcas de un día: { alumnoId: 'A'|'F'|'R'|'J' } o null si no se ha pasado lista. */
    lista: function (grupoId, fecha) {
      var asis = leer().asistencias[grupoId];
      return asis && asis[fecha] ? copia(asis[fecha]) : null;
    },

    /** Fechas con lista, de la más reciente a la más antigua. */
    fechasDeLista: function (grupoId) {
      return Object.keys(leer().asistencias[grupoId] || {}).sort().reverse();
    },

    /** Guarda (o corrige) la lista de un día. Solo se guardan alumnos del grupo y valores A, F, R, J. */
    guardarLista: function (grupoId, fecha, marcas) {
      if (!buscarGrupo(grupoId)) return fallo('No encontramos ese grupo.');
      if (!Almacen.esFecha(fecha)) return fallo('La fecha no es válida.');
      var delGrupo = {};
      alumnosInternos(grupoId).forEach(function (a) { delGrupo[a.id] = true; });
      var limpias = {}, n = 0;
      Object.keys(marcas || {}).forEach(function (aid) {
        if (delGrupo[aid] && TIPOS[marcas[aid]]) { limpias[aid] = marcas[aid]; n++; }
      });
      if (!n) return fallo('No hay alumnos en la lista.');
      var d = leer();
      d.asistencias[grupoId] = d.asistencias[grupoId] || {};
      d.asistencias[grupoId][fecha] = limpias;
      return resultado({ fecha: fecha });
    },

    borrarLista: function (grupoId, fecha) {
      var asis = leer().asistencias[grupoId];
      if (!asis || !asis[fecha]) return fallo('No hay lista de ese día.');
      delete asis[fecha];
      return resultado({});
    },

    /**
     * Historial de un alumno.
     * { clases, A, F, R, J, porcentaje (0-100 o null), faltasSeguidas, registros:[{ fecha, valor }] (más reciente primero) }
     * Porcentaje de asistencia = (A + R + J) / clases: una falta justificada no lo baja.
     * Solo cuentan los días en que el alumno estaba en la lista.
     */
    historialAlumno: function (alumnoId) {
      var a = buscarAlumno(alumnoId);
      var r = { clases: 0, A: 0, F: 0, R: 0, J: 0, porcentaje: null, faltasSeguidas: 0, registros: [] };
      if (!a) return r;
      var asis = leer().asistencias[a.grupoId] || {};
      Object.keys(asis).sort().forEach(function (f) {
        var v = asis[f][alumnoId];
        if (!v) return;
        r.clases++;
        r[v]++;
        r.registros.push({ fecha: f, valor: v });
      });
      for (var i = r.registros.length - 1; i >= 0 && r.registros[i].valor === 'F'; i--) r.faltasSeguidas++;
      r.registros.reverse();
      if (r.clases) r.porcentaje = Math.round(100 * (r.clases - r.F) / r.clases);
      return r;
    },

    // ---------- Reporte para la familia (P20) ----------

    LIMITE_OBSERVACION: LIMITE_OBSERVACION,
    observacion: function (alumnoId) { return leer().observaciones[alumnoId] || ''; },
    ponerObservacion: function (alumnoId, texto) {
      if (!buscarAlumno(alumnoId)) return fallo('No encontramos a ese alumno.');
      var t = texto == null ? '' : String(texto).replace(/\r\n?/g, '\n').replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim();
      if (t.length > LIMITE_OBSERVACION) return fallo('La observación es muy larga (máximo ' + LIMITE_OBSERVACION + ' letras).');
      var d = leer();
      if (t) d.observaciones[alumnoId] = t; else delete d.observaciones[alumnoId];
      return resultado({ texto: t });
    },
    ajustes: function () { return copia(leer().ajustes); },
    ponerAjustes: function (cambios) {
      var a = leer().ajustes;
      if (cambios && 'docente' in cambios) a.docente = limpiar(cambios.docente).slice(0, 60);
      if (cambios && 'escuela' in cambios) a.escuela = limpiar(cambios.escuela).slice(0, 80);
      return resultado({ ajustes: copia(a) });
    },

    // ---------- Diario de clase (P21) ----------

    LIMITE_NOTA: LIMITE_NOTA,
    nota: function (grupoId, fecha) {
      var g = leer().diario[grupoId];
      return g && g[fecha] ? copia(g[fecha]) : null;
    },

    /** Guarda la nota de un grupo y día. Si todos los campos quedan vacíos, la borra. */
    guardarNota: function (grupoId, fecha, campos) {
      if (!buscarGrupo(grupoId)) return fallo('No encontramos ese grupo.');
      if (!Almacen.esFecha(fecha)) return fallo('La fecha no es válida.');
      var largo = CAMPOS_NOTA.filter(function (k) { return campos && typeof campos[k] === 'string' && campos[k].trim().length > LIMITE_NOTA; })[0];
      if (largo) return fallo('Un texto es muy largo (máximo ' + LIMITE_NOTA + ' letras por apartado).');
      var d = leer();
      var n = limpiarNota(Object.assign({}, campos, { editado: new Date().toISOString() }));
      if (!n) {
        if (d.diario[grupoId]) { delete d.diario[grupoId][fecha]; if (!Object.keys(d.diario[grupoId]).length) delete d.diario[grupoId]; }
        return resultado({ nota: null });
      }
      d.diario[grupoId] = d.diario[grupoId] || {};
      d.diario[grupoId][fecha] = n;
      return resultado({ nota: copia(n) });
    },

    borrarNota: function (grupoId, fecha) {
      var g = leer().diario[grupoId];
      if (!g || !g[fecha]) return fallo('No hay nota de ese día.');
      delete g[fecha];
      if (!Object.keys(g).length) delete leer().diario[grupoId];
      return resultado({});
    },

    /** Marca el pendiente de una nota como hecho (o no). */
    marcarPendiente: function (grupoId, fecha, hecho) {
      var g = leer().diario[grupoId];
      if (!g || !g[fecha] || !g[fecha].pendientes) return fallo('Esa nota no tiene pendientes.');
      g[fecha].hecho = !!hecho;
      return resultado({});
    },

    /** Todas las notas (de un grupo o de todos), de la más reciente a la más antigua: [{ grupoId, fecha, tema, … }]. */
    notas: function (grupoId) {
      var d = leer().diario, r = [];
      Object.keys(d).forEach(function (gid) {
        if (grupoId && gid !== grupoId) return;
        Object.keys(d[gid]).forEach(function (f) { r.push(Object.assign({ grupoId: gid, fecha: f }, copia(d[gid][f]))); });
      });
      return r.sort(function (a, b) { return a.fecha < b.fecha ? 1 : (a.fecha > b.fecha ? -1 : comparar(a.grupoId, b.grupoId)); });
    },

    // ---------- Calendario escolar (P22) ----------

    TIPOS_EVENTO: Object.keys(TIPOS_EVENTO),
    /** Eventos guardados por el maestro, o null si usa el calendario de ejemplo. */
    calendario: function () { var c = leer().calendario; return c ? copia(c) : null; },
    /** Guarda la lista completa de eventos (valida cada uno). */
    guardarCalendario: function (eventos) {
      if (!Array.isArray(eventos)) return fallo('Calendario no válido.');
      var limpios = eventos.map(limpiarEvento);
      if (limpios.some(function (e) { return !e; })) return fallo('Revisa el tipo, el nombre y las fechas.');
      leer().calendario = limpios;
      return resultado({});
    },
    /** Vuelve al calendario de ejemplo. */
    restablecerCalendario: function () { leer().calendario = null; return resultado({}); },
    validarEvento: function (e) {
      if (!e || !TIPOS_EVENTO[e.tipo]) return 'Elige el tipo de fecha.';
      if (!limpiar(e.nombre)) return 'Escribe un nombre.';
      if (!Almacen.esFecha(e.inicio)) return 'Elige la fecha de inicio.';
      if (e.fin && !Almacen.esFecha(e.fin)) return 'La fecha de fin no es válida.';
      if (e.fin && e.fin < e.inicio) return 'La fecha de fin no puede ser antes del inicio.';
      return '';
    },

    // ---------- Respaldo (P19) ----------

    /** Resumen de lo que hay: { grupos, alumnos, listas }. Acepta otros datos (por ejemplo, un respaldo ya normalizado). */
    cuenta: function (d) {
      d = d || leer();
      var listas = 0;
      Object.keys(d.asistencias || {}).forEach(function (g) { listas += Object.keys(d.asistencias[g]).length; });
      var notas = 0;
      Object.keys(d.diario || {}).forEach(function (g) { notas += Object.keys(d.diario[g]).length; });
      return { grupos: d.grupos.length, alumnos: d.alumnos.length, listas: listas, notas: notas };
    },

    /** Objeto listo para guardar como archivo .json. */
    respaldo: function () {
      return {
        app: 'Proyecto Cuaderno',
        tipo: 'respaldo',
        formato: 1,
        creado: new Date().toISOString(),
        datos: copia(leer())
      };
    },

    /**
     * Revisa un respaldo (texto o ya interpretado) SIN cambiar nada.
     * Devuelve { ok, error } o { ok, datos (normalizados), creado, cuenta }.
     */
    revisarRespaldo: function (entrada) {
      var obj = entrada;
      if (typeof entrada === 'string') {
        try { obj = JSON.parse(entrada.replace(/^\uFEFF/, '')); } catch (e) { return fallo('El archivo no es un respaldo de Proyecto Cuaderno (no se pudo leer).'); }
      }
      if (!obj || obj.tipo !== 'respaldo' || !obj.datos || typeof obj.datos !== 'object') {
        return fallo('El archivo no es un respaldo de Proyecto Cuaderno.');
      }
      if (Number(obj.formato) > 1) return fallo('Este respaldo se hizo con una versión más nueva de la app. Actualiza la página e inténtalo de nuevo.');
      var datos = normalizar(obj.datos);
      var cuenta = Almacen.cuenta(datos);
      if (!cuenta.grupos) return fallo('El respaldo no tiene grupos.');
      return { ok: true, datos: datos, creado: typeof obj.creado === 'string' ? obj.creado : '', cuenta: cuenta };
    },

    /**
     * Reemplaza TODO lo de este dispositivo con el respaldo.
     * Antes guarda una copia de lo que había en CLAVE + '.antes-de-restaurar' (por si hay que rescatarlo).
     */
    restaurar: function (entrada) {
      var r = Almacen.revisarRespaldo(entrada);
      if (!r.ok) return r;
      if (disponible) {
        try { window.localStorage.setItem(CLAVE + '.antes-de-restaurar', JSON.stringify(leer())); } catch (e) { /* sin espacio: se sigue */ }
      }
      memoria = r.datos;
      return resultado({ cuenta: r.cuenta });
    },

    /** Fecha (ISO) del último respaldo descargado en este dispositivo, o ''. */
    ultimoRespaldo: function () {
      try { return window.localStorage.getItem(CLAVE + '.ultimo-respaldo') || ''; } catch (e) { return ''; }
    },
    marcarRespaldo: function () {
      try { window.localStorage.setItem(CLAVE + '.ultimo-respaldo', new Date().toISOString()); } catch (e) { /* no pasa nada */ }
    },

    /** Solo para pruebas y para "Borrar todos mis datos". */
    _reiniciarMemoria: function () { memoria = null; }
  };

  // Si se cambia en otra pestaña, se vuelve a leer.
  window.addEventListener('storage', function (e) {
    if (e.key === CLAVE) memoria = null;
  });

  window.Almacen = Almacen;
})();
