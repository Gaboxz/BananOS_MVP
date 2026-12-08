// =====================================================================
// STOCK DIARIO (src/api/stock.js) · CU-05
// Imita una API: en producción estas funciones harían fetch() al backend.
// En la demo se guarda en localStorage (clave bn_stock):
//  { 'YYYY-MM-DD': { items:{<clave>:cantidad}, hr:'HH:MM', autor:'…', hist:[[hr,texto,autor],…] } }
// =====================================================================
import { FAM, O, prod, unidad } from '../../js/data.js';
import { getNow, yesterday } from './clock.js';

const LS_STOCK='bn_stock';

// --- Agrupación del stock (decisión del equipo, por ahora) ----------
//  - Plátanos (pex, pgr, ded): una fila por familia, sin grado. Clave 'pex'.
//  - Piña: una fila por calibre. Clave 'pina|<calibre>'.
//  - Barraganete: una fila, sin grado. Clave 'barr'.
function claveStock(fam,grado){return fam==='pina'?'pina|'+grado:fam}
const partes=k=>{const[f,g='']=String(k).split('|');return[f,g]};
// Nombre visible de una fila: "Plátano extra", "Piña calibre 6", "Barraganete".
function nombreStock(k){const[f,g]=partes(k);return f==='pina'?prod(f,g):(FAM[f]?FAM[f].n:f)}
// Unidad de una fila según unidad() de data.js (piña 6/7/8 → bandejas; resto → cajas).
function unidadStock(k,n){const[f,g]=partes(k);return unidad(f,g,n)}
// Todas las filas posibles en orden de catálogo (quedan agrupadas por familia).
function filasStock(){return Object.entries(FAM).flatMap(([f,v])=>f==='pina'?v.grados.map(([g])=>claveStock(f,g)):[claveStock(f,'')])}

// --- Persistencia (memoria + localStorage) ---------------------------
function leer(){try{const r=JSON.parse(localStorage.getItem(LS_STOCK)||'{}');return r&&typeof r==='object'?r:{}}catch(e){return {}}}
function escribir(){try{localStorage.setItem(LS_STOCK,JSON.stringify(mem))}catch(e){}}
let mem=leer();

// --- API pública ---------------------------------------------------

// Stock guardado de una fecha (copia) o null si no hay.
function getStock(fecha){const r=mem[fecha];return r?JSON.parse(JSON.stringify(r)):null}

// Asignado por clave: suma de ítems de pedidos con esa fecha de entrega que no están anulados.
// Los despachados SÍ cuentan: esa fruta ya salió y no vuelve a quedar disponible.
// Devuelve { <clave>: {cant, ids:[id pedido…]} }.
function asignado(fecha){
 const a={};
 O.filter(o=>o.fecha===fecha&&o.st!=='Anulado').forEach(o=>o.it.forEach(([f,g,n])=>{
  const x=a[claveStock(f,g)]||(a[claveStock(f,g)]={cant:0,ids:[]});x.cant+=n;if(!x.ids.includes(o.id))x.ids.push(o.id)}));
 return a;
}

// --- Saldo que pasa de un día al siguiente -------------------------
// El stock se mantiene: lo que sobra un día (stock − asignado) queda disponible al día siguiente.
// Ej.: lunes 800 cajas y salen 120 → martes parte con 680 si no se ingresa otro valor.
// Saldo que llega a `fecha` desde el día anterior: {clave: cantidad ≥ 0}.
function arrastre(fecha){
 const prev=yesterday(fecha);if(!prev)return {};
 const ef=stockEfectivo(prev),asg=asignado(prev),r={};
 Object.entries(ef).forEach(([k,n])=>{r[k]=Math.max(0,n-(asg[k]?asg[k].cant:0))});
 return r;
}
// Stock efectivo de una fecha: lo guardado ese día manda; lo que no se guardó usa el saldo del día anterior.
function stockEfectivo(fecha){return {...arrastre(fecha),...((mem[fecha]||{}).items||{})}}

// Cambios antes → después, en orden de catálogo: [[clave, nombre, antesTxt, despuesTxt], …].
const txt=(k,n)=>n===undefined||n===''?'—':`${n.toLocaleString('es-CL')} ${unidadStock(k,n)}`;
function diffStock(antes={},despues={}){
 const cat=filasStock(),ks=cat.concat(Object.keys({...antes,...despues}).filter(k=>!cat.includes(k)));
 return ks.filter(k=>antes[k]!==despues[k]).map(k=>[k,nombreStock(k),txt(k,antes[k]),txt(k,despues[k])]);
}

// Guarda el stock de una fecha (solo enteros ≥ 0) y agrega una entrada al historial (unshift).
function saveStock(fecha,items,autor){
 const prev=mem[fecha]||{items:{},hist:[]};
 const limpio={};Object.entries(items).forEach(([k,n])=>{if(Number.isInteger(n)&&n>=0)limpio[k]=n});
 const cambios=diffStock(prev.items,limpio),hr=getNow(),hist=prev.hist.slice();
 hist.unshift([hr,cambios.length?cambios.map(c=>`${c[1]}: ${c[2]} → ${c[3]}`).join('; '):'Guardado sin cambios',autor]);
 mem[fecha]={items:limpio,hr,autor,hist};escribir();
 return getStock(fecha);
}

// Borra todo el stock (botón "Reiniciar datos" del modo demo).
function resetStock(){mem={};try{localStorage.removeItem(LS_STOCK)}catch(e){}}

export {
 LS_STOCK, claveStock, nombreStock, unidadStock, filasStock,
 getStock, saveStock, asignado, diffStock, resetStock, arrastre, stockEfectivo,
};
