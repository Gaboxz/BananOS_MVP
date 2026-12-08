// =====================================================================
// HOJA DE RUTA (src/api/hoja.js) · CU-11 base · CU-12 adenda · CU-14 despacho · RF-10 / RF-07
// Imita una API: en producción estas funciones harían fetch() al backend.
// En la demo se guarda en localStorage (clave bn_hojas):
//  { 'YYYY-MM-DD': { base:{hr, autor, rutas:{'Ruta N':{chofer, pedidos:[snapshot]}}},
//                    adendas:[{n, hr, autor, cambios:[{ruta, id, texto, tipo, de?, snap?}]}] } }
//  snapshot = {id, cli, it, cf, st} copiado al generar (no es referencia al pedido).
// RN-09: la base no se modifica nunca; todo cambio posterior entra por adenda numerada.
// RN-10: aquí no se crean ni modifican rutas. Las funciones que cambian pedidos dejan historial,
// pero no persisten: quien llama guarda con saveOrders() (vive en app.js).
// =====================================================================
import { O, RUTAS, HIST, histDe, prod, unidad } from '../../js/data.js';
import { getNow, getNowMinutes, getToday, pastCutoff } from './clock.js';
import { choferDe } from './rutas.js';
import { cfDe } from './confirmar.js';

const LS_HOJAS='bn_hojas';
const SALIDA_MIN=7*60;                 // salida de camiones 07:00 (CU-14)

// --- Persistencia (memoria + localStorage) ---------------------------
function leer(){try{const r=JSON.parse(localStorage.getItem(LS_HOJAS)||'{}');return r&&typeof r==='object'?r:{}}catch(e){return {}}}
function escribir(){try{localStorage.setItem(LS_HOJAS,JSON.stringify(mem))}catch(e){}}
let mem=leer();

const copia=x=>JSON.parse(JSON.stringify(x));
const snap=o=>({id:o.id,cli:o.cli,it:copia(o.it),cf:cfDe(o),st:o.st});
const itTxt=(it,cf)=>it.map((i,k)=>`${prod(i[0],i[1])} × ${cf[k]} ${unidad(i[0],i[1],cf[k])}`).join(', ');
function histAdd(o,txt,autor){const h=HIST[o.id]||(HIST[o.id]=histDe(o));h.unshift([getNow(),txt,autor]);o._hist=h}

// --- Lectura ---------------------------------------------------------

// Hoja guardada de una fecha (copia) o null si aún no hay versión base.
function getHoja(fecha){return mem[fecha]?copia(mem[fecha]):null}

// Hoja según el estado actual: pedidos 'Confirmado' de la fecha agrupados por o.ru,
// solo en rutas con chofer asignado. {'Ruta N':{chofer, pedidos:[snapshot]}}.
function armarHoja(fecha){
 const r={};
 RUTAS.forEach(ru=>{const ch=choferDe(fecha,ru.id);if(!ch)return;
  const L=O.filter(o=>o.fecha===fecha&&o.ru===ru.id&&o.st==='Confirmado').sort((a,b)=>a.id-b.id);
  if(L.length)r[ru.id]={chofer:{...ch},pedidos:L.map(snap)}});
 return r;
}

// Pedidos de la fecha que no entran en la hoja (CU-11 2a): [{o, motivo}].
function pendientes(fecha){
 return O.filter(o=>o.fecha===fecha&&o.st!=='Despachado'&&o.st!=='Anulado'&&(o.st!=='Confirmado'||!choferDe(fecha,o.ru)))
  .sort((a,b)=>a.id-b.id).map(o=>({o,motivo:o.st!=='Confirmado'?'sin confirmar':'ruta sin chofer'}));
}

// Hoja vigente = base + adendas aplicadas en orden: {id:{ruta, snap}}.
function vigente(fecha){
 const h=mem[fecha],m={};if(!h)return m;
 Object.entries(h.base.rutas).forEach(([ru,x])=>x.pedidos.forEach(p=>{m[p.id]={ruta:ru,snap:p}}));
 h.adendas.forEach(a=>a.cambios.forEach(c=>{if(c.tipo==='baja')delete m[c.id];else m[c.id]={ruta:c.ruta,snap:c.snap}}));
 return m;
}

// Cambios entre el estado actual y base + adendas (CU-12): pedido confirmado nuevo/tardío,
// cantidad confirmada distinta, cambio de ruta y pedido que salió de la hoja.
function cambiosPendientes(fecha){
 if(!mem[fecha])return [];
 const vig=vigente(fecha),cur={},out=[];
 O.filter(o=>o.fecha===fecha&&(o.st==='Confirmado'||o.st==='Despachado')&&((vig[o.id]&&vig[o.id].ruta===o.ru)||choferDe(fecha,o.ru))).forEach(o=>{cur[o.id]=o});
 Object.values(cur).sort((a,b)=>a.id-b.id).forEach(o=>{const v=vig[o.id],s=snap(o);
  if(!v)out.push({tipo:'alta',ruta:o.ru,id:o.id,snap:s,texto:`Nuevo${o.late?' (tardío)':''}: #${o.id} ${o.cli} · ${itTxt(s.it,s.cf)}`});
  else if(v.ruta!==o.ru)out.push({tipo:'mov',ruta:o.ru,de:v.ruta,id:o.id,snap:s,texto:`#${o.id} ${o.cli}: cambia de ${v.ruta} a ${o.ru}`});
  else if(JSON.stringify([v.snap.it,v.snap.cf])!==JSON.stringify([s.it,s.cf]))out.push({tipo:'cant',ruta:o.ru,id:o.id,snap:s,texto:`#${o.id} ${o.cli}: ${itTxt(v.snap.it,v.snap.cf)} → ${itTxt(s.it,s.cf)}`});
 });
 Object.entries(vig).forEach(([id,v])=>{if(cur[id])return;const o=O.find(x=>x.id===+id);
  const mot=!o||o.fecha!==fecha?'cambió de fecha':o.st==='Anulado'?'anulado':(o.st!=='Confirmado'&&o.st!=='Despachado')?'quedó sin confirmar':'ruta sin chofer';
  out.push({tipo:'baja',ruta:v.ruta,id:+id,texto:`#${id} ${v.snap.cli} sale de la hoja: ${mot}`})});
 return out;
}

// ¿Se puede marcar Despachado? (CU-14 / RN-03 / RN-08): 'Confirmado', en la base o en una adenda,
// con fecha de hoy y hora simulada ≥ 07:00.
function despachable(o){return !!o&&o.st==='Confirmado'&&o.fecha===getToday()&&getNowMinutes()>=SALIDA_MIN&&!!vigente(o.fecha)[o.id]}

// --- Acciones --------------------------------------------------------

// CU-11: genera la versión base (solo después del corte y una sola vez por fecha).
function generarBase(fecha,autor){
 if(!pastCutoff())return {ok:false,error:'La versión base se genera después del corte (desde las 16:31).'};
 if(mem[fecha])return {ok:false,error:'Ya existe una versión base para este día.'};
 const rutas=armarHoja(fecha);
 mem[fecha]={base:{hr:getNow(),autor,rutas},adendas:[]};escribir();
 Object.values(rutas).forEach(x=>x.pedidos.forEach(p=>{const o=O.find(y=>y.id===p.id);if(o)histAdd(o,'Incluido en hoja de ruta base',autor)}));
 return {ok:true};
}

// CU-12: emite la adenda n = adendas.length + 1 con los cambios pendientes.
function emitirAdenda(fecha,autor){
 const h=mem[fecha];if(!h)return {ok:false,error:'Primero genera la versión base.'};
 const cambios=cambiosPendientes(fecha);if(!cambios.length)return {ok:false,error:'No hay cambios pendientes.'};
 const n=h.adendas.length+1;h.adendas.push({n,hr:getNow(),autor,cambios});escribir();
 cambios.forEach(c=>{const o=O.find(x=>x.id===c.id);if(o)histAdd(o,`Incluido en adenda N°${n}`,autor)});
 return {ok:true,n};
}

// CU-14: registra el despacho de un pedido (historial "Despachado" con hora y autor, CU-09).
function despachar(id,autor){
 const o=O.find(x=>x.id===id);
 if(!despachable(o))return {ok:false,error:'Este pedido no se puede despachar ahora.'};
 o.st='Despachado';histAdd(o,'Despachado',autor);
 return {ok:true};
}

// Deshacer un despacho marcado por error: solo el mismo día y con motivo. Vuelve a 'Confirmado'.
function deshacerDespacho(id,autor,motivo){
 const o=O.find(x=>x.id===id),m=String(motivo||'').trim();
 if(!o||o.st!=='Despachado')return {ok:false,error:'El pedido no está despachado.'};
 if(o.fecha!==getToday())return {ok:false,error:'Solo se puede deshacer el mismo día del despacho.'};
 if(!m)return {ok:false,error:'El motivo es obligatorio.'};
 o.st='Confirmado';histAdd(o,'Se deshace el despacho · vuelve a Confirmado',`${autor} · ${m}`);
 return {ok:true};
}

// Borra todas las hojas (botón "Reiniciar datos" del modo demo).
function resetHojas(){mem={};try{localStorage.removeItem(LS_HOJAS)}catch(e){}}

export {
 LS_HOJAS, SALIDA_MIN, getHoja, armarHoja, pendientes, vigente, cambiosPendientes,
 despachable, generarBase, emitirAdenda, despachar, deshacerDespacho, resetHojas,
};
