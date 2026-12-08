// =====================================================================
// CONFIRMAR PEDIDOS (src/api/confirmar.js) · CU-06 / CU-07
// Funciones puras que imitan una API: en producción harían fetch() al backend.
// Campos opcionales del pedido que usa esta pantalla:
//  - cf:     [cantidad confirmada por línea, mismo orden que it]. Si no existe = pedida.
//  - falta:  'espera' | 'derivado' | 'respondido' (solo mientras el faltante no se resuelve).
//  - deriv:  {msg, hr, autor} mensaje del jefe de patio al derivar (obligatorio).
//  - resp:   {msg, hr, autor} respuesta del asistente con lo acordado con el cliente (obligatoria).
//  - lin:    {índiceDeLínea: 'sust'|'menor'} para no mezclar sustituto y menor cantidad en una línea.
//  - esp:    {claveDeStock: 1} productos para los que el jefe de patio respondió "llega fruta hoy".
// =====================================================================
import { O } from '../../js/data.js';
import { claveStock, stockEfectivo } from './stock.js';   // misma agrupación que Stock diario

// Cantidades confirmadas de un pedido (o la pedida si aún no hay cf válido).
function cfDe(o){return Array.isArray(o.cf)&&o.cf.length===o.it.length?o.cf.slice():o.it.map(i=>i[2])}

// Disponible de una clave para una fecha (CU-07):
// stock efectivo (guardado o saldo del día anterior) − suma de cf de pedidos 'Confirmado' o 'Despachado'
// de esa fecha (excluye exceptId). Lo despachado ya salió y no vuelve a estar disponible.
// Devuelve null si no hay stock ingresado ni saldo para esa clave.
function disponible(fecha,clave,exceptId){
 const ef=stockEfectivo(fecha);if(ef[clave]===undefined)return null;
 const usado=O.filter(o=>o.fecha===fecha&&(o.st==='Confirmado'||o.st==='Despachado')&&o.id!==exceptId)
  .reduce((a,o)=>{const c=cfDe(o);return a+o.it.reduce((b,it,i)=>b+(claveStock(it[0],it[1])===clave?c[i]:0),0)},0);
 return ef[clave]-usado;
}

// Verificación de stock de un pedido (CU-07). conf = cantidades a confirmar por línea.
// Si dos líneas comparten clave (ej. plátano extra grado 2 y 3), la segunda ve lo que dejó la primera.
// extra = {clave:cantidad} ya reservada por otros pedidos aún no guardados (confirmar todo).
// Devuelve {L:[{k, sin} | {k, ok, quedan} | {k, falta, quedan}], ok, sin, falta}.
function verificar(o,conf=cfDe(o),extra={}){
 const usado={};
 const L=o.it.map(([f,g],i)=>{
  const k=claveStock(f,g),d=disponible(o.fecha,k,o.id),n=Number.isInteger(conf[i])?conf[i]:0;
  if(d===null)return {k,sin:1};
  const rest=d-(extra[k]||0)-(usado[k]||0);usado[k]=(usado[k]||0)+n;
  return rest>=n?{k,ok:1,quedan:rest-n}:{k,falta:n-rest,quedan:Math.max(0,rest)};
 });
 return {L,ok:L.every(x=>x.ok),sin:L.some(x=>x.sin),falta:L.some(x=>x.falta)};
}

// Confirmar todo (CU-06): recorre los pedidos en orden y cada uno descuenta el stock que usa,
// para que el siguiente vea lo que queda. Solo pasan los que tienen stock suficiente (CU-07).
// Devuelve {ok:[pedidos], no:[{o, sin, falta}]}.
function planConfirmarTodo(lista){
 const extra={},ok=[],no=[];
 lista.forEach(o=>{if(o.falta==='derivado'){no.push({o,deriv:1});return}   // espera la respuesta del asistente
  const c=cfDe(o),v=verificar(o,c,extra);
  if(!v.ok){no.push({o,sin:v.sin,falta:v.falta});return}
  ok.push(o);o.it.forEach(([f,g],i)=>{const k=claveStock(f,g);extra[k]=(extra[k]||0)+c[i]})});
 return {ok,no};
}

export { claveStock, cfDe, disponible, verificar, planConfirmarTodo };
