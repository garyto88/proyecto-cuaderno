/*
 * Valida js/datos.js simulando varias fechas "hoy" (día normal, fin de semana, vacaciones).
 * Uso: node herramientas/validar-datos.js   → termina con "TODO BIEN" o lista los fallos.
 */
const fs=require('fs'), vm=require('vm');
const codigo=fs.readFileSync(require('path').join(__dirname,'..','js','datos.js'),'utf8');
function cargar(hoyISO){
  const Real=Date; const [y,m,d]=hoyISO.split('-').map(Number);
  class F extends Real{constructor(...a){ if(a.length===0) super(y,m-1,d,9,30); else super(...a);} static now(){return new Real(y,m-1,d,9,30).getTime();}}
  const ctx={window:{},Date:F,Math,console}; vm.createContext(ctx); vm.runInContext(codigo,ctx); return ctx.window.Datos;
}
let fallos=0; const ok=(c,msg)=>{ if(!c){fallos++; console.log('  ✗',msg);} };
for (const hoy of ['2026-12-07','2026-12-12','2026-12-25','2027-01-07','2027-03-01']) {
  const D=cargar(hoy);
  console.log(`\n== hoy ${hoy}: ${D.alumnos.length} alumnos`);
  D.grupos.forEach(g=>{ const n=D.alumnosDe(g.id).length; ok(n>=25&&n<=30,`${g.id} tiene ${n}`); });
  const nombres=D.alumnos.map(a=>D.nombreLista(a)); ok(new Set(nombres).size===nombres.length,'nombres repetidos');
  ok(D.alumnos.every(a=>a.apellidoPaterno!==a.apellidoMaterno),'apellidos iguales');
  ok(D.criterios.reduce((s,c)=>s+c.porcentaje,0)===100,'criterios no suman 100');
  // Faltas seguidas: exactamente los casos fijos
  const riesgo=D.alumnosConFaltasSeguidas(null,3).map(a=>a.id).sort();
  ok(JSON.stringify(riesgo)===JSON.stringify(['1A-15','2B-04','2B-11','2B-19']),'faltas seguidas: '+riesgo);
  // Asistencias: fechas son días de clase del grupo, antes de hoy, ordenadas
  D.grupos.forEach(g=>{ const cl=D.asistencias[g.id]; ok(cl.length>=10,`${g.id} pocas clases: ${cl.length}`);
    const dias=new Set(D.horario.filter(h=>h.grupoId===g.id).map(h=>h.dia));
    cl.forEach((c,i)=>{ ok(c.fecha<hoy,`clase futura ${c.fecha}`); ok(dias.has(D.deISO(c.fecha).getDay()),`día incorrecto ${g.id} ${c.fecha}`);
      ok(D.esDiaDeClases(c.fecha),'clase en día inhábil '+c.fecha); if(i) ok(cl[i-1].fecha<c.fecha,'orden');
      ok(Object.keys(c.registros).length===D.alumnosDe(g.id).length,'registros incompletos'); });
    const sumaF=cl.reduce((s,c)=>s+Object.values(c.registros).filter(v=>v==='F').length,0);
    if(hoy==='2026-12-07') console.log(`  ${g.id}: ${cl.length} clases, ${(100*sumaF/(cl.length*D.alumnosDe(g.id).length)).toFixed(1)}% faltas`);
  });
  // Actividades
  D.grupos.forEach(g=>{ const acts=D.actividadesDe(g.id); ok(acts.length===8,'actividades');
    const dias=new Set(D.horario.filter(h=>h.grupoId===g.id).map(h=>h.dia));
    acts.forEach(a=>{ ok(dias.has(D.deISO(a.fecha).getDay()),`actividad en día sin clase ${a.id} ${a.fecha}`); ok(a.fecha<=hoy,'actividad futura');
      const cal=D.calificaciones[a.id]; const v=Object.values(cal);
      if(a.calificada){ ok(v.length===D.alumnosDe(g.id).length,'calif incompletas '+a.id);
        v.forEach(x=>{ if(a.escala==='niveles') ok([1,2,3,4].includes(x),'nivel '+x); else ok(x===null||(Number.isInteger(x)&&x>=5&&x<=10),'calif '+x); }); }
      else ok(v.length===0,'pendiente con calif'); });
    ok(acts.filter(a=>!a.calificada).length===1,'debe haber 1 pendiente');
  });
  const dt=D.diaDeTrabajo(); ok(D.esDiaDeClases(dt.fecha),'diaDeTrabajo'); ok(D.clasesDelDia(dt.fecha).length>=2,'clases del día');
  console.log('  Mi día →', D.fechaLarga(dt.fecha), dt.esHoy?'(hoy)':'(siguiente día de clases)', D.clasesDelDia(dt.fecha).map(c=>c.inicio+' '+c.grupo.nombre).join(', '));
}
// Muestra del día real
const D=cargar('2026-12-07');
console.log('\nEjemplos:', D.alumnosDe('2B').slice(0,6).map(D.nombreLista));
const perf={}; D.alumnos.forEach(a=>perf[a.perfil]=(perf[a.perfil]||0)+1); console.log('perfiles',perf);
// Promedios simples por perfil (solo escala 5a10, sin nulls) para comprobar que hay variedad
const prom={}; D.actividades.filter(a=>a.calificada&&a.escala==='5a10').forEach(a=>Object.entries(D.calificaciones[a.id]).forEach(([id,v])=>{ const p=D.alumno(id).perfil; prom[p]=prom[p]||[]; prom[p].push(v===null?5:v); }));
for(const p in prom) console.log(p,(prom[p].reduce((s,x)=>s+x,0)/prom[p].length).toFixed(2));
console.log('3A-08:', D.actividadesDe('3A').filter(a=>a.calificada).map(a=>D.calificaciones[a.id]['3A-08']).join(' '), 'faltas', D.asistenciasDe('3A-08').filter(x=>x.valor==='F').length);
console.log(fallos? `\n${fallos} FALLOS` : '\nTODO BIEN');
process.exitCode = fallos ? 1 : 0;
