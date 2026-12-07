/*
 * Proyecto Cuaderno — DATOS DE EJEMPLO (todos inventados).
 *
 * Nada de esto corresponde a personas o escuelas reales. Los nombres de alumnos
 * se arman combinando nombres y apellidos comunes con un sorteo "con semilla":
 * siempre salen los mismos, pero no copian ninguna lista real.
 *
 * Qué hay aquí (todo cuelga de window.Datos):
 *   Datos.escuela, Datos.docente, Datos.asignatura, Datos.ciclo, Datos.trimestre
 *   Datos.grupos            → [{ id:'1A', grado:1, letra:'A', nombre:'1° A', ... }]
 *   Datos.horario           → [{ dia:1..5, inicio:'07:00', fin:'08:40', grupoId:'1A', aula }]
 *   Datos.alumnos           → [{ id:'1A-07', grupoId:'1A', numero:7, nombres, apellidoPaterno, apellidoMaterno, perfil }]
 *   Datos.criterios         → [{ id:'practicas', nombre:'Prácticas', porcentaje:40 }, ...]
 *   Datos.escalaNiveles     → los 4 niveles y su equivalencia de 5 a 10
 *   Datos.actividades       → [{ id, grupoId, criterioId, nombre, fecha, escala:'5a10'|'niveles', calificada }]
 *   Datos.calificaciones    → { [actividadId]: { [alumnoId]: número | null } }   (null = no entregó)
 *   Datos.asistencias       → { [grupoId]: [{ fecha:'AAAA-MM-DD', registros:{ [alumnoId]:'A'|'F'|'R'|'J' } }] }
 *   Datos.TIPOS_ASISTENCIA  → significado de A, F, R y J
 *
 * Y funciones de consulta (no calculan calificaciones finales; eso es de cada pantalla):
 *   Datos.grupo(id), Datos.alumno(id), Datos.alumnosDe(grupoId), Datos.nombreLista(alumno),
 *   Datos.nombreCorto(alumno), Datos.clasesDelDia(fecha), Datos.diaDeTrabajo(),
 *   Datos.actividadesDe(grupoId), Datos.valorNumerico(actividad, valor),
 *   Datos.asistenciasDe(alumnoId), Datos.faltasSeguidas(alumnoId), Datos.alumnosConFaltasSeguidas(grupoId, minimo),
 *   Datos.fechaISO(fecha), Datos.fechaLarga(fecha), Datos.esDiaDeClases(fecha)
 *
 * El perfil ('avanzado', 'esperado', 'apoyo') solo se usa para generar datos creíbles.
 * Las pantallas NO deben mostrarlo: deben calcular el nivel a partir de asistencia y calificaciones.
 */
(function () {
  'use strict';

  // ---------- Utilidades ----------

  // Generador de números "al azar" con semilla (mulberry32): mismos datos en cada carga.
  function crearAzar(semilla) {
    var a = semilla >>> 0;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      var t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function dosDigitos(n) { return (n < 10 ? '0' : '') + n; }

  function fechaISO(fecha) {
    return fecha.getFullYear() + '-' + dosDigitos(fecha.getMonth() + 1) + '-' + dosDigitos(fecha.getDate());
  }

  function deISO(texto) {
    var p = texto.split('-');
    return new Date(Number(p[0]), Number(p[1]) - 1, Number(p[2]));
  }

  function sumarDias(fecha, dias) {
    var f = new Date(fecha.getFullYear(), fecha.getMonth(), fecha.getDate());
    f.setDate(f.getDate() + dias);
    return f;
  }

  function hoySinHora() {
    var h = new Date();
    return new Date(h.getFullYear(), h.getMonth(), h.getDate());
  }

  var DIAS = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
  var MESES = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto',
    'septiembre', 'octubre', 'noviembre', 'diciembre'];

  function fechaLarga(fecha) {
    var f = typeof fecha === 'string' ? deISO(fecha) : fecha;
    return DIAS[f.getDay()] + ' ' + f.getDate() + ' de ' + MESES[f.getMonth()];
  }

  // ---------- Calendario escolar (aproximado, solo para la demostración) ----------

  // Días sin clases: suspensiones oficiales y Consejo Técnico Escolar (último viernes del mes).
  var DIAS_SIN_CLASES = [
    '2026-09-16', '2026-09-25', '2026-10-30', '2026-11-02', '2026-11-16', '2026-11-27',
    '2027-01-29', '2027-02-01', '2027-02-26', '2027-03-15', '2027-03-26'
  ];
  // Vacaciones (inicio y fin, ambos incluidos).
  var VACACIONES = [
    ['2026-12-21', '2027-01-06'],
    ['2027-03-22', '2027-04-02']
  ];

  function esDiaDeClases(fecha) {
    var f = typeof fecha === 'string' ? deISO(fecha) : fecha;
    var dia = f.getDay();
    if (dia === 0 || dia === 6) return false;
    var iso = fechaISO(f);
    if (DIAS_SIN_CLASES.indexOf(iso) !== -1) return false;
    for (var i = 0; i < VACACIONES.length; i++) {
      if (iso >= VACACIONES[i][0] && iso <= VACACIONES[i][1]) return false;
    }
    return true;
  }

  // ---------- Datos fijos ----------

  var escuela = {
    nombre: 'Secundaria Técnica Ejemplo',
    clave: 'CCT de ejemplo',
    turno: 'Matutino',
    lugar: 'Morelos, México'
  };

  var docente = {
    nombre: 'Docente de ejemplo',
    saludo: 'profe'
  };

  var asignatura = 'Tecnología';
  var enfasis = 'Electrónica';
  var ciclo = '2026-2027';

  var grupos = [
    { id: '1A', grado: 1, letra: 'A', nombre: '1° A', alumnos: 28, color: '#2E7D32', aula: 'Taller de Electrónica' },
    { id: '2B', grado: 2, letra: 'B', nombre: '2° B', alumnos: 27, color: '#1F4E79', aula: 'Taller de Electrónica' },
    { id: '3A', grado: 3, letra: 'A', nombre: '3° A', alumnos: 26, color: '#8A5300', aula: 'Laboratorio de cómputo' }
  ];

  // Horario semanal de Tecnología (dia: 1 = lunes … 5 = viernes). Módulos de 50 minutos.
  var horario = [
    { dia: 1, inicio: '07:00', fin: '08:40', grupoId: '1A' },
    { dia: 1, inicio: '10:30', fin: '12:10', grupoId: '3A' },
    { dia: 2, inicio: '07:50', fin: '09:30', grupoId: '2B' },
    { dia: 2, inicio: '12:10', fin: '13:00', grupoId: '1A' },
    { dia: 3, inicio: '07:00', fin: '08:40', grupoId: '3A' },
    { dia: 3, inicio: '11:20', fin: '13:00', grupoId: '2B' },
    { dia: 4, inicio: '08:40', fin: '10:20', grupoId: '1A' },
    { dia: 4, inicio: '12:10', fin: '13:00', grupoId: '3A' },
    { dia: 5, inicio: '07:00', fin: '08:40', grupoId: '2B' },
    { dia: 5, inicio: '10:30', fin: '11:20', grupoId: '1A' }
  ];
  horario.forEach(function (h) {
    var g = grupos.filter(function (x) { return x.id === h.grupoId; })[0];
    h.aula = g.aula;
  });

  var criterios = [
    { id: 'practicas', nombre: 'Prácticas', porcentaje: 40 },
    { id: 'proyecto', nombre: 'Proyecto', porcentaje: 30 },
    { id: 'participacion', nombre: 'Participación', porcentaje: 15 },
    { id: 'cuaderno', nombre: 'Cuaderno', porcentaje: 15 }
  ];

  // Escala de 4 niveles para captura rápida. "equivale" es su valor en la escala de 5 a 10.
  var escalaNiveles = [
    { nivel: 4, nombre: 'Destacado', corto: 'D', equivale: 10 },
    { nivel: 3, nombre: 'Logrado', corto: 'L', equivale: 8.5 },
    { nivel: 2, nombre: 'En proceso', corto: 'P', equivale: 7 },
    { nivel: 1, nombre: 'Requiere apoyo', corto: 'R', equivale: 5.5 }
  ];

  var TIPOS_ASISTENCIA = {
    A: { nombre: 'Asistencia', corto: 'A' },
    F: { nombre: 'Falta', corto: 'F' },
    R: { nombre: 'Retardo', corto: 'R' },
    J: { nombre: 'Justificada', corto: 'J' }
  };

  // Actividades del trimestre por grupo. "semanasAtras" fija la fecha relativa a hoy;
  // la última de cada grupo está sin calificar para usarla en "Captura rápida".
  var PLAN_ACTIVIDADES = {
    '1A': [
      ['practicas', 'Práctica 1: Reglas de seguridad en el taller', 7, '5a10'],
      ['cuaderno', 'Revisión de cuaderno 1', 6, '5a10'],
      ['practicas', 'Práctica 2: Uso del multímetro (voltaje de pilas)', 5, '5a10'],
      ['participacion', 'Participación: semanas 1 a 4', 4, 'niveles'],
      ['practicas', 'Práctica 3: Circuito simple con LED y resistencia', 3, '5a10'],
      ['proyecto', 'Proyecto: lámpara de mano con LED', 2, '5a10'],
      ['cuaderno', 'Revisión de cuaderno 2', 1, '5a10'],
      ['practicas', 'Práctica 4: Circuito en serie y en paralelo', 0, '5a10']
    ],
    '2B': [
      ['practicas', 'Práctica 1: Código de colores de resistencias', 7, '5a10'],
      ['cuaderno', 'Revisión de cuaderno 1', 6, '5a10'],
      ['practicas', 'Práctica 2: Ley de Ohm con el multímetro', 5, '5a10'],
      ['participacion', 'Participación: semanas 1 a 4', 4, 'niveles'],
      ['practicas', 'Práctica 3: Divisor de voltaje', 3, '5a10'],
      ['proyecto', 'Proyecto: lámpara de noche con fotorresistencia', 2, '5a10'],
      ['cuaderno', 'Revisión de cuaderno 2', 1, '5a10'],
      ['practicas', 'Práctica 4: El transistor como interruptor', 0, '5a10']
    ],
    '3A': [
      ['practicas', 'Práctica 1: Parpadeo de un LED con Arduino', 7, '5a10'],
      ['cuaderno', 'Revisión de cuaderno 1', 6, '5a10'],
      ['practicas', 'Práctica 2: Semáforo con Arduino', 5, '5a10'],
      ['participacion', 'Participación: semanas 1 a 4', 4, 'niveles'],
      ['practicas', 'Práctica 3: Botón y zumbador', 3, '5a10'],
      ['proyecto', 'Proyecto: alarma con sensor de movimiento', 2, '5a10'],
      ['cuaderno', 'Revisión de cuaderno 2', 1, '5a10'],
      ['practicas', 'Práctica 4: Sensor de temperatura y pantalla', 0, '5a10']
    ]
  };

  // ---------- Nombres inventados ----------

  var NOMBRES_M = ['Santiago', 'Mateo', 'Sebastián', 'Leonardo', 'Diego', 'Emiliano', 'Daniel', 'Alejandro',
    'Ángel', 'Iker', 'Jesús', 'Miguel Ángel', 'Gael', 'Luis Fernando', 'Ricardo', 'José Manuel',
    'Axel', 'Christopher', 'Rodrigo', 'Fernando', 'Josué', 'Kevin', 'Jorge', 'Héctor', 'Uriel',
    'Bruno', 'Isaac', 'Adrián', 'Tadeo', 'Damián', 'Óscar', 'Erick'];
  var NOMBRES_F = ['Valentina', 'Ximena', 'Regina', 'Camila', 'Sofía', 'Renata', 'Fernanda', 'Mariana',
    'Daniela', 'Andrea', 'Itzel', 'Guadalupe', 'Natalia', 'Paola', 'Monserrat', 'Karla',
    'Abril', 'Dulce María', 'Alondra', 'Melanie', 'Jimena', 'Valeria', 'Brenda', 'Citlali',
    'Ana Sofía', 'Arely', 'Yaretzi', 'Nayeli', 'Frida', 'Romina', 'Danna', 'Paulina'];
  var APELLIDOS = ['Hernández', 'García', 'Martínez', 'López', 'González', 'Pérez', 'Rodríguez', 'Sánchez',
    'Ramírez', 'Cruz', 'Flores', 'Gómez', 'Morales', 'Vázquez', 'Reyes', 'Jiménez', 'Torres',
    'Díaz', 'Gutiérrez', 'Ruiz', 'Mendoza', 'Aguilar', 'Ortiz', 'Moreno', 'Castillo', 'Romero',
    'Álvarez', 'Méndez', 'Chávez', 'Rivera', 'Juárez', 'Ramos', 'Domínguez', 'Herrera', 'Medina',
    'Castro', 'Vargas', 'Guzmán', 'Velázquez', 'Salazar', 'Ocampo', 'Bahena', 'Estrada', 'Figueroa',
    'Nava', 'Solís', 'Campos', 'Ríos', 'Peña', 'Luna'];

  // ---------- Generación ----------

  var azar = crearAzar(20261207);

  function elegir(lista) { return lista[Math.floor(azar() * lista.length)]; }

  function entre(min, max) { return min + azar() * (max - min); }

  // Compara textos en español sin importar acentos (para ordenar la lista).
  function comparar(a, b) {
    return a.localeCompare(b, 'es', { sensitivity: 'base' });
  }

  var alumnos = [];
  var nombresUsados = {};

  grupos.forEach(function (g) {
    var lista = [];
    for (var i = 0; i < g.alumnos; i++) {
      var nombre, intento = 0;
      do {
        var mujer = azar() < 0.5;
        nombre = {
          nombres: elegir(mujer ? NOMBRES_F : NOMBRES_M),
          apellidoPaterno: elegir(APELLIDOS),
          apellidoMaterno: elegir(APELLIDOS)
        };
        intento++;
      } while ((nombre.apellidoPaterno === nombre.apellidoMaterno ||
        nombresUsados[nombre.apellidoPaterno + nombre.apellidoMaterno + nombre.nombres]) && intento < 50);
      nombresUsados[nombre.apellidoPaterno + nombre.apellidoMaterno + nombre.nombres] = true;
      lista.push(nombre);
    }
    // Orden de lista: apellido paterno, materno y nombre.
    lista.sort(function (a, b) {
      return comparar(a.apellidoPaterno, b.apellidoPaterno) ||
        comparar(a.apellidoMaterno, b.apellidoMaterno) ||
        comparar(a.nombres, b.nombres);
    });
    lista.forEach(function (n, i) {
      var r = azar();
      // Aproximadamente: 20 % avanzado, 62 % esperado, 18 % apoyo.
      var perfil = r < 0.20 ? 'avanzado' : (r < 0.82 ? 'esperado' : 'apoyo');
      alumnos.push({
        id: g.id + '-' + dosDigitos(i + 1),
        grupoId: g.id,
        numero: i + 1,
        nombres: n.nombres,
        apellidoPaterno: n.apellidoPaterno,
        apellidoMaterno: n.apellidoMaterno,
        perfil: perfil
      });
    });
  });

  // Casos fijos para que la demostración siempre tenga algo que mostrar:
  // - 2° B: tres alumnos faltaron a las 3 últimas clases (aviso de Mi día).
  // - 1° A: uno faltó a las 3 últimas clases.
  // - 3° A: uno con calificaciones bajas pero buena asistencia (necesita apoyo académico).
  var CASOS = {
    faltasSeguidas: ['2B-04', '2B-11', '2B-19', '1A-15'],
    apoyoAcademico: ['3A-08']
  };
  CASOS.faltasSeguidas.concat(CASOS.apoyoAcademico).forEach(function (id) {
    alumnos.forEach(function (a) { if (a.id === id) a.perfil = 'apoyo'; });
  });

  function alumnosDe(grupoId) {
    return alumnos.filter(function (a) { return a.grupoId === grupoId; });
  }

  // Clases pasadas de cada grupo (últimas 8 semanas, hasta ayer).
  var hoy = hoySinHora();

  function clasesPasadas(grupoId, semanas) {
    var dias = {};
    horario.forEach(function (h) { if (h.grupoId === grupoId) dias[h.dia] = true; });
    var fechas = [];
    for (var d = semanas * 7; d >= 1; d--) {
      var f = sumarDias(hoy, -d);
      if (dias[f.getDay()] && esDiaDeClases(f)) fechas.push(fechaISO(f));
    }
    return fechas;
  }

  var asistencias = {};
  grupos.forEach(function (g) {
    var fechas = clasesPasadas(g.id, 8);
    var lista = alumnosDe(g.id);
    asistencias[g.id] = fechas.map(function (fecha, indice) {
      var registros = {};
      var ultimas3 = indice >= fechas.length - 3;
      lista.forEach(function (a) {
        if (CASOS.faltasSeguidas.indexOf(a.id) !== -1 && ultimas3) {
          registros[a.id] = 'F';
          return;
        }
        // Probabilidad de faltar según el perfil.
        var pFalta = a.perfil === 'apoyo' ? 0.16 : (a.perfil === 'esperado' ? 0.05 : 0.02);
        if (a.id === CASOS.apoyoAcademico[0]) pFalta = 0.02;
        var r = azar();
        var valor = 'A';
        if (r < pFalta) valor = 'F';
        else if (r < pFalta + 0.03) valor = 'J';
        else if (r < pFalta + 0.08) valor = 'R';
        registros[a.id] = valor;
      });
      return { fecha: fecha, registros: registros };
    });
    // Solo los casos fijos deben terminar con 3 o más faltas seguidas:
    // si el azar formó otra racha al final, la última clase queda como asistencia.
    var clases = asistencias[g.id];
    if (clases.length >= 3) {
      lista.forEach(function (a) {
        if (CASOS.faltasSeguidas.indexOf(a.id) !== -1) return;
        var n = clases.length;
        if (clases[n - 1].registros[a.id] === 'F' && clases[n - 2].registros[a.id] === 'F' &&
          clases[n - 3].registros[a.id] === 'F') {
          clases[n - 1].registros[a.id] = 'A';
        }
      });
    }
  });

  // Actividades y calificaciones.
  var actividades = [];
  var calificaciones = {};

  function fechaDeActividad(grupoId, semanasAtras) {
    // Busca, de esa fecha hacia atrás, un día en que el grupo sí tenga clase.
    var dias = {};
    horario.forEach(function (h) { if (h.grupoId === grupoId) dias[h.dia] = true; });
    var inicio = sumarDias(hoy, -semanasAtras * 7);
    var f = inicio;
    for (var i = 0; i < 45; i++) {
      if (dias[f.getDay()] && esDiaDeClases(f)) return fechaISO(f);
      f = sumarDias(f, -1);
    }
    return fechaISO(inicio);
  }

  function calificacionSegunPerfil(perfil, criterioId) {
    var base = perfil === 'avanzado' ? entre(8.8, 10.4) : (perfil === 'esperado' ? entre(6.9, 9.4) : entre(4.6, 7.3));
    if (criterioId === 'proyecto' && perfil !== 'apoyo') base += 0.3; // los proyectos suelen salir un poco mejor
    return Math.max(5, Math.min(10, Math.round(base)));
  }

  function nivelSegunPerfil(perfil) {
    var r = azar();
    if (perfil === 'avanzado') return r < 0.7 ? 4 : 3;
    if (perfil === 'esperado') return r < 0.15 ? 4 : (r < 0.75 ? 3 : 2);
    return r < 0.55 ? 1 : 2;
  }

  grupos.forEach(function (g) {
    PLAN_ACTIVIDADES[g.id].forEach(function (p, i) {
      var actividad = {
        id: g.id + '-act' + (i + 1),
        grupoId: g.id,
        criterioId: p[0],
        nombre: p[1],
        fecha: fechaDeActividad(g.id, p[2]),
        escala: p[3],
        calificada: p[2] > 0
      };
      actividades.push(actividad);
      calificaciones[actividad.id] = {};
      if (!actividad.calificada) return;
      alumnosDe(g.id).forEach(function (a) {
        var pNoEntrega = a.perfil === 'apoyo' ? 0.28 : (a.perfil === 'esperado' ? 0.04 : 0);
        if (a.id === CASOS.apoyoAcademico[0]) pNoEntrega = 0.35;
        if (actividad.escala === 'niveles') {
          calificaciones[actividad.id][a.id] = nivelSegunPerfil(a.perfil);
        } else if (azar() < pNoEntrega) {
          calificaciones[actividad.id][a.id] = null; // no entregó
        } else {
          calificaciones[actividad.id][a.id] = calificacionSegunPerfil(a.perfil, actividad.criterioId);
        }
      });
    });
  });

  // ---------- Consultas ----------

  var Datos = {
    escuela: escuela,
    docente: docente,
    asignatura: asignatura,
    enfasis: enfasis,
    ciclo: ciclo,
    trimestre: { numero: 2, nombre: 'Segundo trimestre' },
    grupos: grupos,
    horario: horario,
    alumnos: alumnos,
    criterios: criterios,
    escalaNiveles: escalaNiveles,
    actividades: actividades,
    calificaciones: calificaciones,
    asistencias: asistencias,
    TIPOS_ASISTENCIA: TIPOS_ASISTENCIA,

    fechaISO: fechaISO,
    deISO: deISO,
    fechaLarga: fechaLarga,
    esDiaDeClases: esDiaDeClases,

    grupo: function (id) {
      return grupos.filter(function (g) { return g.id === id; })[0] || null;
    },

    alumno: function (id) {
      return alumnos.filter(function (a) { return a.id === id; })[0] || null;
    },

    alumnosDe: alumnosDe,

    /** "Hernández López Valentina" (como en la lista oficial). */
    nombreLista: function (a) {
      return a.apellidoPaterno + ' ' + a.apellidoMaterno + ' ' + a.nombres;
    },

    /** "Valentina Hernández" (para avisos y tarjetas). */
    nombreCorto: function (a) {
      return a.nombres + ' ' + a.apellidoPaterno;
    },

    /** Clases de un día (Date o 'AAAA-MM-DD'), en orden de hora. Vacío si no hay clases. */
    clasesDelDia: function (fecha) {
      var f = typeof fecha === 'string' ? deISO(fecha) : (fecha || hoySinHora());
      if (!esDiaDeClases(f)) return [];
      return horario
        .filter(function (h) { return h.dia === f.getDay(); })
        .sort(function (a, b) { return a.inicio < b.inicio ? -1 : 1; })
        .map(function (h) {
          return { dia: h.dia, inicio: h.inicio, fin: h.fin, aula: h.aula, grupoId: h.grupoId, grupo: Datos.grupo(h.grupoId) };
        });
    },

    /**
     * Día que conviene mostrar en "Mi día": hoy si hay clases; si no (fin de semana,
     * vacaciones o suspensión), el siguiente día de clases. { fecha: Date, esHoy: bool }
     */
    diaDeTrabajo: function () {
      var f = hoySinHora();
      for (var i = 0; i < 60; i++) {
        if (esDiaDeClases(f)) return { fecha: f, esHoy: i === 0 };
        f = sumarDias(f, 1);
      }
      return { fecha: hoySinHora(), esHoy: true };
    },

    actividadesDe: function (grupoId) {
      return actividades.filter(function (a) { return a.grupoId === grupoId; });
    },

    /** Convierte lo capturado a número de 5 a 10 (null si no entregó o no hay dato). */
    valorNumerico: function (actividad, valor) {
      if (valor === null || valor === undefined) return null;
      if (actividad.escala === 'niveles') {
        var n = escalaNiveles.filter(function (e) { return e.nivel === valor; })[0];
        return n ? n.equivale : null;
      }
      return valor;
    },

    /** Lista de { fecha, valor } de un alumno, de la más antigua a la más reciente. */
    asistenciasDe: function (alumnoId) {
      var a = Datos.alumno(alumnoId);
      if (!a) return [];
      return (asistencias[a.grupoId] || []).map(function (clase) {
        return { fecha: clase.fecha, valor: clase.registros[alumnoId] };
      });
    },

    /** Faltas seguidas (sin justificar) contando desde la clase más reciente. */
    faltasSeguidas: function (alumnoId) {
      var lista = Datos.asistenciasDe(alumnoId);
      var n = 0;
      for (var i = lista.length - 1; i >= 0; i--) {
        if (lista[i].valor === 'F') n++;
        else break;
      }
      return n;
    },

    /** Alumnos con al menos "minimo" faltas seguidas. Sin grupoId: de todos los grupos. */
    alumnosConFaltasSeguidas: function (grupoId, minimo) {
      var lista = grupoId ? alumnosDe(grupoId) : alumnos;
      return lista.filter(function (a) { return Datos.faltasSeguidas(a.id) >= (minimo || 3); });
    }
  };

  window.Datos = Datos;
})();
