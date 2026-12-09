// =====================================================================
// CICLO DE VIDA DEL PEDIDO (src/api/pedidos.js)
// Anular, reprogramar, duplicados (RN-11: se rechazan) y estado tras una edición (CU-04).
// Imita una API: en producción estas funciones harían fetch() al backend.
// Las funciones cambian el pedido y dejan historial [hora simulada, texto, autor · motivo],
// pero no persisten: quien llama guarda con saveOrders() (vive en app.js).
// =====================================================================
import { O, HIST, histDe } from '../../js/data.js';
import { DEMO_HOY, DEMO_MANANA, DEMO_PASADO, getNow } from './clock.js';

const DIAS_DEMO=[DEMO_HOY,DEMO_MANANA,DEMO_PASADO];
const ddmm=iso=>iso.split('-').reverse().slice(0,2).join('-');            // 2026-12-01 → 01-12
function histAdd(o,txt,quien){const h=HIST[o.id]||(HIST[o.id]=histDe(o));h.unshift([getNow(),txt,quien]);o._hist=h}

// Pedido activo: todavía puede cambiar (no despachado ni anulado).
const activo=o=>!!o&&o.st!=='Despachado'&&o.st!=='Anulado';

// RN-11 / RF-04.2 (Solemne 2, D1): los duplicados se RECHAZAN, no se guardan. esDuplicado(p) compara el
// pedido p ({id|null, cli, fecha, it, oc?}) SOLO contra OTROS pedidos activos (ni Anulado ni Despachado) y
// devuelve {id, motivo} del primero que coincide, o null. Es duplicado si se cumple CUALQUIERA de estas reglas:
//  a) RN-11: mismo cliente, misma fecha de entrega y al menos una línea con el mismo producto y grado
//     (familia + grado; piña por calibre; barraganete sin grado). La cantidad no influye.
//  b) misma OC: mismo cliente y misma OC, solo si ambos pedidos traen OC (portal o correo).
const MOT_RN11='mismo cliente, producto, grado y fecha de entrega · RN-11';
const MOT_OC='misma OC del cliente';
function esDuplicado(p){
 const k=new Set((p.it||[]).map(i=>i[0]+'|'+i[1]));
 for(const o of O){
  if(o.id===p.id||!activo(o)||o.cli!==p.cli)continue;
  if(o.fecha===p.fecha&&o.it.some(i=>k.has(i[0]+'|'+i[1])))return {id:o.id,motivo:MOT_RN11};
  if(p.oc&&o.oc&&p.oc===o.oc)return {id:o.id,motivo:MOT_OC};
 }
 return null;
}

// Anular un pedido (motivo obligatorio). No se anula lo despachado ni lo ya anulado.
function anular(id,autor,motivo){
 const o=O.find(x=>x.id===id),m=String(motivo||'').trim();
 if(!activo(o))return {ok:false,error:'Este pedido no se puede anular.'};
 if(!m)return {ok:false,error:'El motivo es obligatorio.'};
 o.st='Anulado';delete o.falta;delete o.deriv;delete o.resp;delete o.lin;delete o.esp;
 histAdd(o,'Anulado',`${autor} · ${m}`);
 return {ok:true,o};
}

// Reprogramar al día anterior o siguiente (dentro de los días del demo, sin importar el día actual).
// El pedido vuelve a 'Recibido' y se borran la confirmación y el flujo de faltante del día anterior.
function reprogramar(id,fechaNueva,autor,motivo){
 const o=O.find(x=>x.id===id),m=String(motivo||'').trim();
 if(!activo(o))return {ok:false,error:'Este pedido no se puede reprogramar.'};
 const i=DIAS_DEMO.indexOf(o.fecha),j=DIAS_DEMO.indexOf(fechaNueva);
 if(j<0||Math.abs(j-i)!==1)return {ok:false,error:'Solo se reprograma al día anterior o al siguiente.'};
 if(!m)return {ok:false,error:'El motivo es obligatorio.'};
 // un pedido reprogramado no puede quedar duplicado de otro en la nueva fecha (RN-11)
 const dup=esDuplicado({...o,fecha:fechaNueva});
 if(dup)return {ok:false,error:`Duplicado de #${dup.id} (${dup.motivo}): no se puede reprogramar.`};
 const antes=o.fecha,st=o.st;
 o.fecha=fechaNueva;o.st='Recibido';delete o.cf;delete o.falta;delete o.deriv;delete o.resp;delete o.lin;delete o.esp;
 histAdd(o,`Reprogramado: ${ddmm(antes)} → ${ddmm(fechaNueva)}${st!=='Recibido'?` · ${st} → Recibido`:''}`,`${autor} · ${m}`);
 return {ok:true,o};
}

// Estado tras editar un pedido (CU-04), comparando ítems antes y después:
//  - aparece otro tipo de producto (otra familia o grado/calibre) → 'Modificado'
//  - mismo tipo pero menos cantidad (o se quita un producto)   → 'Con faltante'
//  - si no, un 'Confirmado' vuelve a 'Recibido'; el resto queda igual.
function estadoTrasEdicion(antes,despues,st){
 const sum=L=>L.reduce((m,[f,g,n])=>{m[f+'|'+g]=(m[f+'|'+g]||0)+n;return m},{});
 const a=sum(antes),d=sum(despues);
 if(Object.keys(d).some(k=>!(k in a)))return 'Modificado';
 if(Object.keys(a).some(k=>(d[k]||0)<a[k]))return 'Con faltante';
 return st==='Confirmado'?'Recibido':st;
}

export { activo, esDuplicado, anular, reprogramar, estadoTrasEdicion };
