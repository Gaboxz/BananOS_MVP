// =====================================================================
// CICLO DE VIDA DEL PEDIDO (src/api/pedidos.js)
// Anular, reprogramar, marca de duplicado (RN-11) y estado tras una edición (CU-04).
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

// RN-11: solo hay posible duplicado cuando interviene un pedido de portal o correo.
// a y b son posible duplicado si ambos están activos, son del mismo cliente, al menos uno llegó
// por portal o correo, y además:
//  - tienen el mismo N° de orden de compra (oc), o
//  - tienen la misma fecha y al menos una línea con el mismo producto, grado y cantidad.
// Es solo una alerta: no impide guardar.
const CANAL_DUP=['portal','correo'];
function esDuplicado(a,b){
 if(!a||!b||a.id===b.id||!activo(a)||!activo(b)||a.cli!==b.cli)return false;
 if(!CANAL_DUP.includes(a.ch)&&!CANAL_DUP.includes(b.ch))return false;
 if(a.oc&&a.oc===b.oc)return true;
 if(a.fecha!==b.fecha)return false;
 const k=new Set(a.it.map(i=>i.join('|')));return b.it.some(i=>k.has(i.join('|')));
}

// Quita la marca "Duplicado de #…" cuando ya no aplica: uno de los dos se anuló, salió
// (despachado), cambió de fecha o ya no comparte productos. Devuelve cuántas marcas quitó.
function limpiarDuplicados(){
 let n=0;
 O.forEach(o=>{if(!o.dup)return;const ref=O.find(x=>x.id===o.dup);if(esDuplicado(o,ref))return;
  const mot=!ref?'el otro pedido no existe':[o.st,ref.st].includes('Anulado')?'se anuló uno de los pedidos'
   :[o.st,ref.st].includes('Despachado')?'uno de los pedidos salió (despachado)':'ya no coinciden la OC ni producto, grado, cantidad y fecha';
  histAdd(o,`Se quita la marca de duplicado de #${o.dup}: ${mot}`,'Sistema');delete o.dup;n++});
 return n;
}

// "No es duplicado": quita la marca de un pedido sin anularlo (motivo obligatorio, queda en el historial).
function descartarDuplicado(id,autor,motivo){
 const o=O.find(x=>x.id===id),m=String(motivo||'').trim();
 if(!o||!o.dup)return {ok:false,error:'El pedido no está marcado como duplicado.'};
 if(!m)return {ok:false,error:'El motivo es obligatorio.'};
 const ref=o.dup;delete o.dup;
 histAdd(o,`No es duplicado de #${ref}: se quita la marca`,`${autor} · ${m}`);
 return {ok:true,o};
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

export { activo, esDuplicado, limpiarDuplicados, descartarDuplicado, anular, reprogramar, estadoTrasEdicion };
