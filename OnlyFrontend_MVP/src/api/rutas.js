// =====================================================================
// ASIGNAR RUTAS (src/api/rutas.js) · CU-10 / RF-09 / RN-09 / RN-10
// Imita una API: en producción estas funciones harían fetch() al backend.
// En la demo se guarda en localStorage (clave bn_asig):
//  { 'YYYY-MM-DD': { 'Ruta N': choferId } }  = chofer de cada ruta en cada día de despacho.
// RN-10: no se crean ni optimizan rutas; solo se asigna chofer y se reasignan pedidos.
// =====================================================================
import { RUTAS, CHOFERES, O, HIST, histDe } from '../../js/data.js';
import { getNow, getToday, pastCutoff, tomorrow } from './clock.js';

const LS_ASIG='bn_asig';
// Marca de RN-09 en historial y tarjetas.
const PC_TXT='Cambio post-corte · irá en adenda';

// --- Persistencia (memoria + localStorage) ---------------------------
function leer(){try{const r=JSON.parse(localStorage.getItem(LS_ASIG)||'{}');return r&&typeof r==='object'?r:{}}catch(e){return {}}}
function escribir(){try{localStorage.setItem(LS_ASIG,JSON.stringify(mem))}catch(e){}}
let mem=leer();

// RN-09: cambio sobre el despacho de mañana hecho después del corte (16:30).
const postCorte=fecha=>pastCutoff()&&fecha===tomorrow(getToday());

// --- API pública ---------------------------------------------------

// Asignación de un día (copia): { 'Ruta N': choferId }.
function getAsig(fecha){return {...(mem[fecha]||{})}}

// Chofer asignado a una ruta en una fecha (objeto de CHOFERES) o null.
function choferDe(fecha,ruta){const id=(mem[fecha]||{})[ruta];return CHOFERES.find(c=>c.id===id)||null}

// Asigna (o quita con '') el chofer de una ruta. Un chofer no puede estar en dos rutas el mismo día.
// Devuelve {ok:true, antes:choferId|''} o {ok:false, error}. Si hay error no guarda.
function setChofer(fecha,ruta,choferId){
 if(!RUTAS.some(r=>r.id===ruta))return {ok:false,error:'Ruta no válida.'};
 if(choferId&&!CHOFERES.some(c=>c.id===choferId))return {ok:false,error:'Chofer no válido.'};
 const dia=mem[fecha]||{},otra=Object.keys(dia).find(r=>r!==ruta&&dia[r]===choferId);
 if(choferId&&otra){const c=CHOFERES.find(x=>x.id===choferId);return {ok:false,error:`${c.nombre} ya está asignado a ${otra} este día.`}}
 const antes=dia[ruta]||'';
 if(choferId)dia[ruta]=choferId;else delete dia[ruta];
 mem[fecha]=dia;escribir();
 return {ok:true,antes};
}

// Mueve un pedido a otra ruta (motivo obligatorio). Cambia o.ru y deja historial
// [hora simulada, "Ruta: antes → después", autor · motivo]. Después del corte marca o.postCorte (RN-09).
// No persiste: quien llama guarda con saveOrders() (vive en app.js).
function moverPedido(id,rutaNueva,autor,motivo){
 const o=O.find(x=>x.id===id),m=String(motivo||'').trim();
 if(!o)return {ok:false,error:'Pedido no encontrado.'};
 if(o.st==='Despachado'||o.st==='Anulado')return {ok:false,error:'Un pedido despachado o anulado no se mueve.'};
 if(!RUTAS.some(r=>r.id===rutaNueva))return {ok:false,error:'Ruta no válida.'};
 if(rutaNueva===o.ru)return {ok:false,error:'El pedido ya está en esa ruta.'};
 if(!m)return {ok:false,error:'El motivo es obligatorio.'};
 const pc=postCorte(o.fecha),antes=o.ru;
 o.ru=rutaNueva;if(pc)o.postCorte=1;
 const h=HIST[o.id]||(HIST[o.id]=histDe(o));
 h.unshift([getNow(),`Ruta: ${antes} → ${rutaNueva}${pc?' · '+PC_TXT:''}`,`${autor} · ${m}`]);o._hist=h;
 return {ok:true,o};
}

// Borra todas las asignaciones (botón "Reiniciar datos" del modo demo).
function resetAsig(){mem={};try{localStorage.removeItem(LS_ASIG)}catch(e){}}

export { LS_ASIG, PC_TXT, postCorte, getAsig, setChofer, choferDe, moverPedido, resetAsig };
