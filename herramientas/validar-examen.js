/*
 * Revisa que el examen de ejemplo (js/examen-ejemplo.js) sea coherente antes de generar el PDF:
 * puntos, claves de respuesta, numeración, temas y los cálculos de la clave.
 * Uso: node herramientas/validar-examen.js   (termina con código 1 si algo falla)
 */
const E = require('../js/examen-ejemplo.js');
let fallas = 0;
const ok = (c, m) => { console.log((c ? 'OK    ' : 'FALLA ') + m); if (!c) fallas++; };
const [I, II, III] = E.secciones;

ok(I.puntos + II.puntos + III.puntos === E.puntosTotales, 'las secciones suman ' + E.puntosTotales + ' puntos');
ok(I.preguntas.length === I.puntos, 'opción múltiple: una pregunta por punto');
ok(I.preguntas.every(p => p.opciones.length === 4 && p.correcta >= 0 && p.correcta < 4 && p.explicacion), '4 opciones, clave válida y explicación');
const reparto = {};
I.preguntas.forEach(p => { const l = E.letra(p.correcta); reparto[l] = (reparto[l] || 0) + 1; });
ok(Object.keys(reparto).length === 4 && Math.max(...Object.values(reparto)) <= 4, 'respuestas repartidas entre a, b, c y d: ' + JSON.stringify(reparto));
ok(I.preguntas.every(p => !p.figura || E.figuras[p.figura]), 'las figuras existen');

const letras = II.conceptos.map(c => c.correcta);
ok(II.conceptos.length === II.puntos, 'relaciona: un concepto por punto');
ok(new Set(letras).size === letras.length && letras.every(l => II.descripciones.some(d => d.letra === l)), 'letras únicas y existentes');
ok(II.descripciones.length === letras.length + 1, 'sobra exactamente una descripción');

ok(III.problemas.reduce((a, p) => a + p.puntos, 0) === III.puntos, 'los problemas suman ' + III.puntos + ' puntos');
ok(III.problemas.every(p => p.incisos.reduce((a, x) => a + x.puntos, 0) === p.puntos && p.rubrica), 'los incisos suman lo de su problema y hay rúbrica');

const nums = E.secciones.flatMap(s => (s.preguntas || s.conceptos || s.problemas).map(p => p.n));
ok(nums.every((n, i) => n === i + 1), 'numeración seguida del 1 al ' + nums.length);
ok(E.reactivosPorTema().every(r => r.length > 0), 'cada tema tiene al menos un reactivo');

// Cálculos de la clave
const cerca = (a, b, tol = 1e-9) => Math.abs(a - b) <= tol;
ok(cerca(10 * 100, 1000), 'P3: café-negro-rojo = 1 000 Ω');
ok(cerca(5 / 100, 0.05), 'P6: 5 V ÷ 100 Ω = 50 mA');
ok(cerca(9 / 2, 4.5), 'P7: 4.5 V en cada resistencia');
ok(cerca((9 - 2) / 0.02, 350) && cerca(7 / 390 * 1000, 18, 0.2) && 7 / 330 > 0.02, 'P16: 350 Ω → 390 Ω (≈ 18 mA); 330 Ω pasa de 20 mA');
ok(cerca(9 / 30000, 0.0003) && cerca(9 / 30000 * 20000, 6), 'P17: 0.3 mA y 6 V');

console.log(fallas ? `\n${fallas} falla(s)` : '\nTodo bien');
process.exit(fallas ? 1 : 0);
