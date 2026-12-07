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

  window.Calculos = {
    VALOR_NO_ENTREGO: VALOR_NO_ENTREGO,
    boleta: boleta,
    alumno: alumno,
    grupo: grupo,
    faltasDe: faltasDe
  };
})();
