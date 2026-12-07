/*
 * Proyecto Cuaderno — cálculo de calificaciones del trimestre (lo usan "Calificación del trimestre"
 * y "Alumnos que necesitan apoyo").
 *
 * Reglas (se explican también en pantalla):
 * 1. Solo cuentan las actividades ya calificadas por completo y cuyo criterio sigue existiendo.
 * 2. Promedio de cada criterio = promedio de sus actividades. "No entregó" cuenta como 5.
 *    Los niveles se convierten con Datos.valorNumerico (Destacado 10, Logrado 8.5, En proceso 7, Requiere apoyo 5.5).
 * 3. Promedio final = suma de (promedio del criterio × su porcentaje). Si un criterio todavía no tiene
 *    actividades calificadas, su porcentaje se reparte entre los demás (en proporción) para no bajar a nadie.
 * 4. Calificación para la boleta: entero de 5 a 10. Menos de 6 se anota 5; de 6 en adelante se redondea
 *    al entero más cercano (7.5 → 8). Cada escuela puede tener su propia regla: es configurable aquí.
 */
(function () {
  'use strict';

  var VALOR_NO_ENTREGO = 5;

  function redondear1(n) { return Math.round(n * 10) / 10; }

  /** Calificación entera para la boleta. */
  function boleta(promedio) {
    if (promedio === null) return null;
    if (promedio < 6) return 5;
    return Math.min(10, Math.round(promedio + 1e-9));
  }

  /** Actividades de un grupo que cuentan, agrupadas por criterio, y cuántas faltan por terminar. */
  function actividadesQueCuentan(grupoId) {
    var porCriterio = {};
    Datos.criterios.forEach(function (c) { porCriterio[c.id] = []; });
    var sinTerminar = 0, sinCriterio = 0;
    Datos.actividadesDe(grupoId).forEach(function (a) {
      if (!porCriterio[a.criterioId]) { sinCriterio++; return; }
      if (!a.calificada) { sinTerminar++; return; }
      porCriterio[a.criterioId].push(a);
    });
    return { porCriterio: porCriterio, sinTerminar: sinTerminar, sinCriterio: sinCriterio };
  }

  function faltasDe(alumnoId) {
    return Datos.asistenciasDe(alumnoId).filter(function (x) { return x.valor === 'F'; }).length;
  }

  /**
   * Calificación de un alumno. Devuelve:
   * { alumno, criterios: [{ criterio, promedio|null, actividades, noEntregadas }],
   *   promedio|null (1 decimal), boleta|null, noEntregadas, faltas }
   */
  function alumno(alumnoId, cuentan) {
    var a = Datos.alumno(alumnoId);
    if (!a) return null;
    cuentan = cuentan || actividadesQueCuentan(a.grupoId);
    var suma = 0, pesos = 0, totalNoEntregadas = 0;
    var criterios = Datos.criterios.map(function (c) {
      var acts = cuentan.porCriterio[c.id] || [];
      var s = 0, n = 0, ne = 0;
      acts.forEach(function (act) {
        var v = (Datos.calificaciones[act.id] || {})[a.id];
        if (v === undefined) return; // alumno sin dato (por ejemplo, llegó después)
        if (v === null) { ne++; s += VALOR_NO_ENTREGO; n++; return; }
        var num = Datos.valorNumerico(act, v);
        if (num !== null) { s += num; n++; }
      });
      totalNoEntregadas += ne;
      var prom = n ? s / n : null;
      if (prom !== null) { suma += prom * c.porcentaje; pesos += c.porcentaje; }
      return { criterio: c, promedio: prom === null ? null : redondear1(prom), actividades: n, noEntregadas: ne };
    });
    var final = pesos ? redondear1(suma / pesos) : null;
    return {
      alumno: a,
      criterios: criterios,
      promedio: final,
      boleta: boleta(final),
      noEntregadas: totalNoEntregadas,
      faltas: faltasDe(a.id)
    };
  }

  /**
   * Calificaciones de todo un grupo. Devuelve:
   * { grupo, alumnos: [resultado de alumno()], criteriosSinActividades: [criterio],
   *   sinTerminar, sinCriterio, promedioGrupo|null, aprobados, conCinco }
   */
  function grupo(grupoId) {
    var g = Datos.grupo(grupoId);
    if (!g) return null;
    var cuentan = actividadesQueCuentan(grupoId);
    var lista = Datos.alumnosDe(grupoId).map(function (a) { return alumno(a.id, cuentan); });
    var conDato = lista.filter(function (r) { return r.promedio !== null; });
    var suma = conDato.reduce(function (t, r) { return t + r.promedio; }, 0);
    return {
      grupo: g,
      alumnos: lista,
      criteriosSinActividades: Datos.criterios.filter(function (c) { return !cuentan.porCriterio[c.id].length; }),
      sinTerminar: cuentan.sinTerminar,
      sinCriterio: cuentan.sinCriterio,
      promedioGrupo: conDato.length ? redondear1(suma / conDato.length) : null,
      aprobados: conDato.filter(function (r) { return r.boleta >= 6; }).length,
      conCinco: conDato.filter(function (r) { return r.boleta === 5; }).length
    };
  }

  // ---------- Niveles de desempeño (apoyo, esperado, avanzado) ----------

  // Umbrales (se muestran en la pantalla "Alumnos que necesitan apoyo").
  var UMBRALES = {
    apoyoPromedio: 7,        // promedio menor que 7
    apoyoAsistencia: 80,     // asistencia menor que 80 %
    apoyoFaltasSeguidas: 3,  // 3 faltas seguidas o más
    apoyoSinEntregar: 3,     // debe 3 trabajos o más
    avanzadoPromedio: 9,     // promedio de 9 o más…
    avanzadoAsistencia: 90   // …asistencia de 90 % o más y ningún trabajo pendiente
  };

  /** % de asistencia (retardos y justificadas cuentan como asistencia). null si no hay clases. */
  function asistencia(alumnoId) {
    var lista = Datos.asistenciasDe(alumnoId).filter(function (x) { return x.valor; });
    if (!lista.length) return null;
    return Math.round(100 * lista.filter(function (x) { return x.valor !== 'F'; }).length / lista.length);
  }

  /**
   * Nivel de un alumno a partir del resultado de alumno(). Devuelve
   * { nivel: 'apoyo'|'esperado'|'avanzado', motivos: [texto], asistencia, faltasSeguidas }.
   */
  function nivel(res) {
    var U = UMBRALES;
    var pct = asistencia(res.alumno.id);
    var seguidas = Datos.faltasSeguidas(res.alumno.id);
    var motivos = [];
    if (res.promedio !== null && res.promedio < U.apoyoPromedio) motivos.push('Promedio ' + res.promedio.toFixed(1));
    if (seguidas >= U.apoyoFaltasSeguidas) motivos.push(seguidas + ' faltas seguidas');
    if (pct !== null && pct < U.apoyoAsistencia) motivos.push('Asistencia ' + pct + '\u00a0%');
    if (res.noEntregadas >= U.apoyoSinEntregar) motivos.push('Debe ' + res.noEntregadas + ' trabajos');
    var n;
    if (motivos.length) {
      n = 'apoyo';
    } else if (res.promedio !== null && res.promedio >= U.avanzadoPromedio &&
      (pct === null || pct >= U.avanzadoAsistencia) && res.noEntregadas === 0) {
      n = 'avanzado';
      motivos.push('Promedio ' + res.promedio.toFixed(1));
      if (pct !== null) motivos.push('Asistencia ' + pct + '\u00a0%');
    } else {
      n = 'esperado';
      if (res.promedio !== null) motivos.push('Promedio ' + res.promedio.toFixed(1));
      if (pct !== null) motivos.push('Asistencia ' + pct + '\u00a0%');
      if (res.noEntregadas) motivos.push('Debe ' + (res.noEntregadas === 1 ? '1 trabajo' : res.noEntregadas + ' trabajos'));
    }
    return { nivel: n, motivos: motivos, asistencia: pct, faltasSeguidas: seguidas };
  }

  window.Calculos = {
    VALOR_NO_ENTREGO: VALOR_NO_ENTREGO,
    UMBRALES: UMBRALES,
    boleta: boleta,
    alumno: alumno,
    grupo: grupo,
    faltasDe: faltasDe,
    asistencia: asistencia,
    nivel: nivel
  };
})();
