// =====================================================================
// LOGICA DE LA INTERFAZ
// Importa los datos de ejemplo desde data.js y el reloj desde src/api/clock.js
// =====================================================================
import { ROLES, SCREENS, GENERADOR_BASE, EMISOR_ADENDA, DESPACHADOR, CH, ST, FAM, CLI, RUTAS, CHOFERES, O, HIST, SIM_PORTAL, prod, unidad, medida, rutaDe, histDe } from './data.js';
import { DEMO_HOY, DEMO_MANANA, DEMO_PASADO, getToday, getNow, getNowMinutes, pastCutoff, setNow, setToday, tomorrow, yesterday } from '../src/api/clock.js';
import { nombreStock, unidadStock, filasStock, getStock, saveStock, asignado, diffStock, resetStock, arrastre, stockEfectivo } from '../src/api/stock.js';
import { cfDe, verificar, planConfirmarTodo } from '../src/api/confirmar.js';
import { PC_TXT, postCorte, getAsig, setChofer, choferDe, moverPedido, resetAsig } from '../src/api/rutas.js';
import { SALIDA_MIN, getHoja, armarHoja, pendientes, vigente, cambiosPendientes, despachable, generarBase, emitirAdenda, despachar, deshacerDespacho, resetHojas } from '../src/api/hoja.js';
import { activo, esDuplicado, anular, reprogramar, estadoTrasEdicion } from '../src/api/pedidos.js';

// --- Estado de la interfaz -------------------------------------------
let S={role:'asis',f:{ch:'todos',st:'todos',ru:'todas',q:'',flag:''},fecha:DEMO_MANANA};
try{const r=localStorage.getItem('bn_role');if(r&&ROLES[r])S.role=r}catch(e){}

// Borrador del formulario de pedido (null = no estamos editando/creando).
let draft=null;
// Borrador de Stock diario (null = fuera de la pantalla): {fecha, v:{clave:'texto del input'}, extra:[claves]}.
let sk=null;
// Estado de Confirmar (null = fuera de la pantalla): {fecha, fil:'pend'|'conf'|'todos', sel:id|null, v:{id:['texto input',…]}}.
let cfs=null;
// Estado de Asignar rutas (null = fuera de la pantalla): {fecha, err:{ruta,msg}|null}.
let rs=null;
// Estado de Hoja de ruta (null = fuera de la pantalla): {fecha, sel:'Ruta N'|null}.
let hs=null;

const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tot=o=>o.it.reduce((a,b)=>a+b[2],0);
const kg=n=>(n*18).toLocaleString('es-CL');

// Días del demo y su etiqueta.
// La etiqueta (Hoy / Mañana / …) se calcula respecto del día simulado en la barra demo.
const DIA_NOM={[DEMO_HOY]:'lunes 30-11',[DEMO_MANANA]:'martes 01-12',[DEMO_PASADO]:'miércoles 02-12'};
const DIA_REL={'-2':'Anteayer','-1':'Ayer','0':'Hoy','1':'Mañana','2':'Pasado'};
const DIAS=[DEMO_HOY,DEMO_MANANA,DEMO_PASADO].map((iso,i,a)=>({iso,get label(){return `${DIA_REL[i-a.indexOf(getToday())]} · ${DIA_NOM[iso]}`}}));
const fechaLabel=iso=>{const d=DIAS.find(x=>x.iso===iso);return d?d.label:iso};
const fechaCorta=iso=>iso.split('-').reverse().slice(0,2).join('-'); // 2026-12-01 → 01-12

// =====================================================================
// PERSISTENCIA (localStorage): los pedidos creados/editados sobreviven.
// =====================================================================
const LS_KEY='bn_orders';
function saveOrders(){try{localStorage.setItem(LS_KEY,JSON.stringify(O))}catch(e){}}
function loadOrders(){
 try{
  const raw=localStorage.getItem(LS_KEY);if(!raw)return;
  const arr=JSON.parse(raw);
  if(Array.isArray(arr)){O.length=0;arr.forEach(o=>O.push(o));
   // el historial persistido viaja dentro de cada pedido (o._hist); lo volcamos a HIST
   O.forEach(o=>{if(o._hist)HIST[o.id]=o._hist});}
 }catch(e){}
}
loadOrders();

const nextId=()=>Math.max(1000,...O.map(o=>o.id))+1;

// =====================================================================
// LOGIN
// =====================================================================
// Tarjetas de rol. El usuario y la contraseña NO se rellenan: se escriben a mano.
function drawRoles(){$('roles').innerHTML=Object.entries(ROLES).map(([k,r])=>`<button type="button" class="role" data-r="${k}" aria-pressed="${S.role===k}"><span class="ic">${r.ic}</span><b>${r.name}</b><small>${r.desc}</small></button>`).join('')}
$('roles').addEventListener('click',e=>{const b=e.target.closest('.role');if(!b)return;S.role=b.dataset.r;$('lgMsg').textContent='';drawRoles()});
// Validación de login: usuario y contraseña correctos (cada usuario tiene la suya) y que el
// usuario corresponda al rol elegido. El usuario no distingue mayúsculas; la contraseña sí.
function validarLogin(user,pass){
 const u=user.trim().toLowerCase();
 if(!u||!pass)return 'Ingresa usuario y contraseña.';
 const k=Object.keys(ROLES).find(x=>ROLES[x].user.toLowerCase()===u);
 if(!k||ROLES[k].pass!==pass)return 'Usuario o contraseña incorrectos.';
 if(k!==S.role)return `Este usuario no corresponde al rol ${ROLES[S.role].name}. Elige el rol ${ROLES[k].name}.`;
 return '';
}
$('lgForm').addEventListener('submit',e=>{e.preventDefault();
 const err=validarLogin($('lgUser').value,$('lgPass').value);$('lgMsg').textContent=err;
 if(err){$('lgPass').value='';$('lgPass').focus();return}
 try{localStorage.setItem('bn_role',S.role)}catch(x){}
 $('lgPass').value='';enter()});
$('logout').onclick=()=>{$('app').hidden=true;$('login').hidden=false;if($('democlock'))$('democlock').hidden=true;
 $('lgUser').value='';$('lgPass').value='';$('lgMsg').textContent='';location.hash=''};
function enter(){$('login').hidden=true;$('app').hidden=false;mountDemoClock();$('whoName').textContent=ROLES[S.role].person+' · '+ROLES[S.role].name;if(!location.hash||!SCREENS.some(s=>'#'+s.id===location.hash))location.hash='bandeja';else route()}

// =====================================================================
// RUTEO
// =====================================================================
function route(){const id=location.hash.slice(1)||'bandeja';const my=SCREENS.filter(s=>s.roles.includes(S.role));
 $('tabs').innerHTML=my.map(s=>`<a href="#${s.id}" class="${s.ready?'':'off'}" ${s.id===id?'aria-current="page"':''}>${s.label}</a>`).join('');
 const sc=SCREENS.find(s=>s.id===id);
 if(!sc||!sc.roles.includes(S.role)){$('view').innerHTML=`<div class="soon"><b>Sin acceso</b>Esta pantalla no corresponde al rol ${esc(ROLES[S.role].name)}.</div>`;return}
 if(sc.id!=='stock')sk=null;
 if(sc.id!=='confirmar')cfs=null;
 if(sc.id!=='rutas')rs=null;
 if(sc.id!=='hoja')hs=null;
 if(sc.id==='bandeja'){draft=null;bandeja();}
 else if(sc.id==='nuevo'){orderForm(draft&&draft.id?draft.id:null);}
 else if(sc.id==='stock'){stock();}
 else if(sc.id==='confirmar'){confirmar();}
 else if(sc.id==='rutas'){rutas();}
 else if(sc.id==='hoja'){hoja();}
 else $('view').innerHTML=`<div class="head"><div><h1>${sc.label}</h1></div></div><div class="soon"><b>Próximo paso del demo</b>Esta pantalla se construye en la siguiente iteración.</div>`;
}
addEventListener('hashchange',()=>{if(!$('app').hidden)route()});

// =====================================================================
// BANDEJA
// =====================================================================
function bandeja(){
 const dia=S.fecha;
 // los anulados se listan en la tabla pero no suman en el resumen
 const todos=O.filter(o=>o.fecha===dia),list=todos.filter(o=>o.st!=='Anulado'),nAnu=todos.length-list.length;
 // resumen fijo: plátano total (extra + granel + dedos), piña por calibre y barraganete
 const sumF=fn=>list.reduce((a,o)=>a+o.it.reduce((b,[f,g,n])=>b+(fn(f,g)?n:0),0),0);
 const prodStats=[['Plátano total',sumF(f=>['pex','pgr','ded'].includes(f)),'cajas'],
  ...FAM.pina.grados.map(([g])=>[prod('pina',g),sumF((f,x)=>f==='pina'&&x===g),unidad('pina',g,2)]),
  [prod('barr',''),sumF(f=>f==='barr'),'cajas']];
 const totCant=list.reduce((a,o)=>a+tot(o),0);
 // quien emite la adenda (asistente) ve cuántos cambios después del corte esperan una adenda (D2)
 const nAd=S.role===EMISOR_ADENDA?DIAS.reduce((a,d)=>a+cambiosPendientes(d.iso).length,0):0;
 const now=getNow();
 $('view').innerHTML=`
 <div class="head"><div><h1>Bandeja de pedidos</h1><p>Entrega ${esc(fechaLabel(dia))} · ${list.length} pedidos · ${totCant} cajas/bandejas${nAnu?` · ${nAnu} ${nAnu===1?'anulado':'anulados'}`:''}</p></div>
 <div class="daynav" id="daynav">${DIAS.map(d=>`<button class="chip" data-d="${d.iso}" aria-pressed="${d.iso===dia}">${esc(d.label)}</button>`).join('')}</div></div>

 ${nAd?`<p class="flag t blk" style="margin:0 0 12px"><b>${nAd} ${nAd===1?'cambio pendiente':'cambios pendientes'} de adenda</b> · <a href="#hoja">Ver en Hoja de ruta</a></p>`:''}
 <div class="stats">
  ${prodStats.map(([n,c,u])=>`<div class="stat"><b>${esc(c.toLocaleString('es-CL'))}</b><span>${esc(n)} (${esc(u)})</span></div>`).join('')}
  ${(()=>{const n=list.filter(o=>o.falta==='derivado').length;return `<button type="button" class="stat" id="stDer" aria-pressed="${S.f.flag==='derivado'}"><b style="${n?'color:var(--red)':''}">${n}</b><span>Faltantes derivados</span></button>`})()}
 </div>
 <div class="filters" id="chips"></div>
 <div class="scroll"><table class="stack"><thead><tr><th>N°</th><th>Cliente</th><th>Canal</th><th>Productos</th><th class="num">Cantidad</th><th>Ruta</th><th>Estado</th></tr></thead><tbody id="rows"></tbody></table></div>
 <p class="note" style="margin-top:10px">Haz clic en un pedido para ver el detalle. Hora simulada: ${now} ${pastCutoff()?'· pasado el corte (16:30)':'· antes del corte (16:30)'}.</p>`;
 $('daynav').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{S.fecha=b.dataset.d;bandeja()});
 // filtro "Faltantes derivados" (CU-13): pedidos que el jefe de patio derivó al asistente
 $('stDer').onclick=()=>{S.f.flag=S.f.flag==='derivado'?'':'derivado';$('stDer').setAttribute('aria-pressed',S.f.flag==='derivado');drawChips();drawRows()};
 drawChips();drawRows();
}

// --- Filtros ---------------------------------------------------------
function drawChips(){
 const chs=[['todos','Todos'],['portal','Portal'],['correo','Correo'],['wa','WhatsApp'],['manual','Manual'],['tel','Teléfono']];
 $('chips').innerHTML=chs.map(([k,n])=>`<button class="chip" data-k="${k}" aria-pressed="${S.f.ch===k}">${n}</button>`).join('')+
 `<select id="fSt" aria-label="Estado"><option value="todos">Todos los estados</option>${Object.keys(ST).map(s=>`<option ${S.f.st===s?'selected':''}>${s}</option>`).join('')}</select>`+
 // filtro por ruta (RF-04)
 `<select id="fRu" aria-label="Ruta"><option value="todas">Todas las rutas</option>${RUTAS.map(r=>`<option value="${esc(r.id)}" ${S.f.ru===r.id?'selected':''}>${esc(r.id)}</option>`).join('')}</select>`+
 `<input id="fQ" type="search" placeholder="Buscar cliente o N°" value="${esc(S.f.q)}">`+(S.f.flag?`<button class="chip" aria-pressed="true" id="fFlag">${S.f.flag==='derivado'?'Faltantes derivados':'Tardíos'} ✕</button>`:'');
 $('chips').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{S.f.ch=b.dataset.k;drawChips();drawRows()});
 $('fSt').onchange=e=>{S.f.st=e.target.value;drawRows()};
 $('fRu').onchange=e=>{S.f.ru=e.target.value;drawRows()};
 $('fQ').oninput=e=>{S.f.q=e.target.value;drawRows()};
 if($('fFlag'))$('fFlag').onclick=()=>{S.f.flag='';if($('stDer'))$('stDer').setAttribute('aria-pressed','false');drawChips();drawRows()};
}

function drawRows(){
 const q=S.f.q.trim().toLowerCase();
 const L=O.filter(o=>o.fecha===S.fecha&&(S.f.ch==='todos'||o.ch===S.f.ch)&&(S.f.st==='todos'||o.st===S.f.st)&&(S.f.ru==='todas'||o.ru===S.f.ru)&&(!S.f.flag||(S.f.flag==='derivado'?o.falta==='derivado':o[S.f.flag]))&&(!q||o.cli.toLowerCase().includes(q)||String(o.id).includes(q)));
 $('rows').innerHTML=L.length?L.map(o=>`<tr data-id="${o.id}">
  <td class="id" data-l="N°">#${o.id}</td>
  <td class="wide" data-l="Cliente" style="order:-1"><b>${esc(o.cli)}</b><br>${o.late?'<span class="flag t">Tardío · adenda</span>':''}${o.falta==='derivado'?`<span class="flag">${S.role==='asis'?'Derivado: responder':'Derivado: esperando respuesta'}</span>`:''}</td>
  <td data-l="Canal"><span class="ch"><i style="background:${CH[o.ch].c}"></i>${CH[o.ch].n}</span> <span class="note">${o.hr}</span></td>
  <td class="prod wide" data-l="Productos">${o.it.map(i=>`${esc(prod(i[0],i[1]))} × ${i[2]} ${esc(unidad(i[0],i[1],i[2]))}`).join('<br>')}</td>
  <td class="num" data-l="Cantidad">${tot(o)}</td>
  <td data-l="Ruta" style="white-space:nowrap">${esc(o.ru)}<br><span class="note">${esc((choferDe(o.fecha,o.ru)||{nombre:'sin chofer'}).nombre)}</span></td>
  <td class="r" data-l="Estado"><span class="st" style="color:${ST[o.st]}">${o.st}</span></td></tr>`).join(''):`<tr><td colspan="7" class="empty">No hay pedidos con estos filtros.</td></tr>`;
 $('rows').querySelectorAll('tr[data-id]').forEach(tr=>tr.onclick=()=>openOrder(+tr.dataset.id));
}

// =====================================================================
// DETALLE DE PEDIDO (drawer) + botón Editar con reglas de corte
// =====================================================================
// Agrega una transición al historial: [hora simulada, texto, persona del rol]. Lo más nuevo primero.
function hpush(o,txt){const h=HIST[o.id]||(HIST[o.id]=histDe(o));h.unshift([getNow(),txt,ROLES[S.role].person]);o._hist=h}

// Aviso de faltante en el drawer (CU-13, RF-08). El asistente solo RESPONDE al jefe de patio con lo acordado
// con el cliente: no cambia cantidades, productos ni estados (RN-05). Quien lo registra es el jefe de patio.
function faltaHTML(o){
 const dv=o.deriv||{},rp=o.resp||{};
 if(o.falta==='derivado')return `<p class="flag blk">Faltante derivado por el jefe de patio.<br>Jefe de patio · ${esc(dv.hr||'')}: ${esc(dv.msg||'')}</p>${S.role==='asis'
  ?`<label class="f">Respuesta acordada con el cliente <span class="req">*</span><textarea id="drRespTxt" rows="3" placeholder="Ej. el cliente acepta 140 cajas · acepta Plátano extra G2"></textarea></label>
   <button type="button" class="btn" id="drResp" style="margin-top:12px">Responder al jefe de patio</button>`
  :'<p class="note">Esperando respuesta del asistente.</p>'}`;
 if(o.falta==='respondido')return `<p class="flag t blk">Respondido · esperando registro del jefe de patio.<br>Asistente · ${esc(rp.hr||'')}: ${esc(rp.msg||'')}</p>`;
 if(o.falta==='espera')return `<p class="flag t blk">Con faltante: el jefe de patio espera fruta en el día.</p>`;
 return '';
}
// Responder al jefe de patio (texto obligatorio): falta='respondido' + historial. No toca el pedido.
function onResponder(o,msg){
 if(S.role!=='asis'||o.falta!=='derivado'||!msg)return;
 o.resp={msg,hr:getNow(),autor:ROLES[S.role].person};o.falta='respondido';
 hpush(o,'Respuesta del asistente: '+msg);saveOrders();toast(`Respuesta enviada al jefe de patio (#${o.id})`);bandeja();openOrder(o.id);
}
function openOrder(id){const o=O.find(x=>x.id===id);const h=histDe(o);
 // Regla de edición
 let editHTML='';
 if(!activo(o)||S.role!=='asis'){editHTML='';}         // Despachado, Anulado o rol patio (solo consulta): sin botón
 else{editHTML=`${postCorte(o.fecha)?`<p class="flag t blk">Pasado el corte: el cambio se marca “${esc(PC_TXT)}”.</p>`:''}<button class="btn" id="drEdit" style="margin-top:12px">Editar pedido</button>`;}
 $('drawer').innerHTML=`<button class="x" id="drX" aria-label="Cerrar">×</button>
 <span class="ch"><i style="background:${CH[o.ch].c}"></i>${CH[o.ch].n} · ${o.hr}</span>
 <h2>Pedido #${o.id}</h2><p style="margin:4px 0 0">${esc(o.cli)}</p>
 ${o.late?`<p class="flag t" style="margin-top:10px">Llegó después del corte de 16:30. Irá en adenda.</p>`:''}
 ${faltaHTML(o)}
 ${o.raw?`<h3>Mensaje original</h3><div class="raw" style="--c:${CH[o.ch].c}">${esc(o.raw)}</div>`:''}
 <h3>Formato estándar</h3>
 <div class="scroll"><table><thead><tr><th>Producto</th><th class="num">Cantidad</th><th class="num">Kg / unidades</th></tr></thead><tbody>${o.it.map(i=>`<tr><td>${esc(prod(i[0],i[1]))}</td><td class="num">${i[2]} ${esc(unidad(i[0],i[1],i[2]))}</td><td class="num">${esc(medida(i[0],i[1],i[2]).txt)}</td></tr>`).join('')}</tbody></table></div>
 <dl class="kv"><dt>Estado</dt><dd style="color:${ST[o.st]}">${o.st}</dd><dt>Ruta</dt><dd>${esc(o.ru)} · ${esc((choferDe(o.fecha,o.ru)||{nombre:'sin chofer'}).nombre)}</dd><dt>Entrega</dt><dd>${esc(fechaLabel(o.fecha))}</dd>${o.obs?`<dt>Observación</dt><dd>${esc(o.obs)}</dd>`:''}</dl>
 ${editHTML}
 ${accionesHTML(o)}
 <h3>Historial</h3><ul class="hist">${h.map(x=>`<li><time>${x[0]}</time><span>${esc(x[1])} <span class="note">· ${esc(x[2])}</span></span></li>`).join('')}</ul>`;
 $('drawer').hidden=false;$('scrim').hidden=false;$('drX').onclick=closeDr;
 if($('drEdit'))$('drEdit').onclick=()=>{closeDr();draft=orderToDraft(o);location.hash='nuevo'};
 if($('drResp')){const sync=()=>{const v=!!$('drRespTxt').value.trim();$('drResp').disabled=!v;$('drResp').style.opacity=v?'':'.5'};
  $('drRespTxt').oninput=sync;sync();$('drResp').onclick=()=>onResponder(o,$('drRespTxt').value.trim())}
 $('drawer').querySelectorAll('[data-rep]').forEach(b=>b.onclick=()=>onReprogramar(o,b.dataset.rep));
 if($('drAnu'))$('drAnu').onclick=()=>onAnular(o);
}

// Reprogramar (día anterior / siguiente) y anular: solo pedidos activos (ni despachados ni anulados).
function accionesHTML(o){
 if(!activo(o)||S.role!=='asis')return '';          // el jefe de patio solo consulta la Bandeja
 const seq=DIAS.map(d=>d.iso),i=seq.indexOf(o.fecha),prev=seq[i-1],next=seq[i+1];
 return `<div class="formbtns" style="margin-top:12px">
  ${prev?`<button type="button" class="chip" data-rep="${esc(prev)}">← Reprogramar al ${esc(diaCorto(prev))}</button>`:''}
  ${next?`<button type="button" class="chip" data-rep="${esc(next)}">Reprogramar al ${esc(diaCorto(next))} →</button>`:''}
  <button type="button" class="chip" id="drAnu" style="color:var(--red)">Anular pedido</button></div>`;
}
// Después de un cambio desde el drawer: guarda, repinta la Bandeja y reabre el pedido.
function trasCambio(o,msg){saveOrders();toast(msg);bandeja();openOrder(o.id)}
function onReprogramar(o,fecha){
 openMotivo(`Reprogramar pedido #${o.id}`,`<p style="margin-top:0">${esc(o.cli)}: ${esc(diaCorto(o.fecha))} → <b>${esc(diaCorto(fecha))}</b></p>
  <p class="note">El pedido vuelve a “Recibido” en el nuevo día y se debe confirmar de nuevo.</p>`,'Reprogramar',m=>{
  const r=reprogramar(o.id,fecha,ROLES[S.role].person,m);if(!r.ok){toast(r.error);return}
  trasCambio(o,`Pedido #${o.id} reprogramado al ${diaCorto(fecha)}`)});
}
function onAnular(o){
 openMotivo(`Anular pedido #${o.id}`,`<p style="margin-top:0">${esc(o.cli)} · ${esc(diaCorto(o.fecha))}</p>
  <p class="note">El pedido queda “Anulado”: no se confirma, no usa stock y no entra en la hoja de ruta.</p>`,'Anular pedido',m=>{
  const r=anular(o.id,ROLES[S.role].person,m);if(!r.ok){toast(r.error);return}
  trasCambio(o,`Pedido #${o.id} anulado`)});
}
function closeDr(){$('drawer').hidden=true;$('scrim').hidden=true}
$('scrim').onclick=closeDr;addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('modal')||$('modal').hidden)closeDr()}});

// =====================================================================
// FORMULARIO: INGRESAR / EDITAR PEDIDO (CU-04)
// =====================================================================

// Convierte un pedido existente en borrador editable.
function orderToDraft(o){
 return {id:o.id,cli:o.cli,fecha:o.fecha,ch:o.ch,st:o.st,ru:o.ru,
  it:o.it.map(i=>[i[0],i[1],i[2]]),obs:o.obs||'',oc:o.oc||'',motivo:'',
  _orig:JSON.parse(JSON.stringify({cli:o.cli,fecha:o.fecha,it:o.it,obs:o.obs||'',oc:o.oc||''}))};
}
// Grado inicial de una familia (primer grado disponible, o '' si no lleva).
const gradoInicial=fam=>FAM[fam].grados.length?FAM[fam].grados[0][0]:'';
// Borrador vacío para pedido nuevo.
function newDraft(){
 return {id:null,cli:'',fecha:S.fecha===getToday()?tomorrow(getToday()):S.fecha,ch:'manual',st:'Recibido',
  it:[['pex',gradoInicial('pex'),'']],obs:'',oc:'',motivo:'',_orig:null};
}

function orderForm(){
 if(!draft)draft=newDraft();
 const editing=draft.id!=null;
 $('view').innerHTML=`
 <div class="head"><div><h1>${editing?'Editar pedido #'+draft.id:'Ingresar pedido'}</h1><p>${editing?'Edición del pedido':'Nuevo pedido'}</p></div></div>
 <div class="formwrap">
  <form class="orderform" id="of" autocomplete="off">
   <h3>Datos</h3>
   <label class="f">Cliente
    <input id="ofCli" list="cliList" placeholder="Buscar cliente…" value="${esc(draft.cli)}">
    <datalist id="cliList">${CLI.map(c=>`<option value="${esc(c.n)}">${esc(c.ru)}</option>`).join('')}</datalist>
   </label>
   <div class="row2">
    <label class="f">Fecha de entrega
     <select id="ofFecha">${DIAS.map(d=>`<option value="${d.iso}" ${d.iso===draft.fecha?'selected':''}>${esc(d.label)}</option>`).join('')}</select>
    </label>
    <label class="f">Canal de origen
     <select id="ofCh" ${editing?'disabled':''}>${['manual','tel'].concat(editing&&!['manual','tel'].includes(draft.ch)?[draft.ch]:[]).map(k=>`<option value="${k}" ${k===draft.ch?'selected':''}>${CH[k].n}</option>`).join('')}</select>
    </label>
   </div>
   <label class="f">N° de orden de compra, OC (opcional)
    <input id="ofOc" inputmode="numeric" maxlength="10" placeholder="10 dígitos" value="${esc(draft.oc||'')}">
   </label>

   <h3>Productos</h3>
   <div id="ofItems"></div>
   <button type="button" class="chip" id="ofAdd">+ Agregar producto</button>

   <h3>Observación ${editing?'y motivo':'(opcional)'}</h3>
   <label class="f">Observación (opcional)<input id="ofObs" value="${esc(draft.obs)}" placeholder="Nota interna…"></label>
   ${editing?`<label class="f">Motivo del cambio <span style="color:var(--red)">*</span><input id="ofMot" value="${esc(draft.motivo)}" placeholder="Por qué se edita el pedido"></label>`:''}

   <div class="formbtns">
    <button type="button" class="btn" id="ofSave">${editing?'Guardar cambios':'Crear pedido'}</button>
    <button type="button" class="chip" id="ofCancel">Cancelar</button>
   </div>
  </form>

  <aside class="valid" id="ofValid"></aside>
 </div>`;

 drawItems();
 $('ofAdd').onclick=()=>{draft.it.push(['pex',gradoInicial('pex'),'']);drawItems();syncAndValidate()};
 $('ofCli').oninput=e=>{draft.cli=e.target.value;syncAndValidate()};
 $('ofFecha').onchange=e=>{draft.fecha=e.target.value;syncAndValidate()};
 if(!editing)$('ofCh').onchange=e=>{draft.ch=e.target.value;syncAndValidate()};
 $('ofOc').oninput=e=>{draft.oc=e.target.value.trim();syncAndValidate()};
 $('ofObs').oninput=e=>{draft.obs=e.target.value;syncAndValidate()};
 if(editing)$('ofMot').oninput=e=>{draft.motivo=e.target.value;syncAndValidate()};
 $('ofSave').onclick=onSaveClick;
 $('ofCancel').onclick=onCancel;
 syncAndValidate();
}

// Dibuja las filas de productos (producto, grado/calibre, cantidad).
function drawItems(){
 // encabezado de columnas
 const head=`<div class="itemrow itemhead" aria-hidden="true"><span>Producto</span><span>Grado / Calibre</span><span>Cantidad</span><span></span></div>`;
 $('ofItems').innerHTML=head+draft.it.map((it,i)=>{
  const[f,g,n]=it;
  const fam=FAM[f]||{grados:[],campo:''};
  const grados=fam.grados;
  const uni=unidad(f,g,n===''?2:n); // etiqueta en plural para el placeholder
  // selector de grado/calibre, o aviso "sin grado" para barraganete
  const gradoCell=grados.length
   ? `<select class="itGr" aria-label="${esc(fam.campo)}">${grados.map(([gk,gl])=>`<option value="${gk}" ${gk===g?'selected':''}>${esc(gl)}</option>`).join('')}</select>`
   : `<span class="nograde">Sin ${fam.campo?esc(fam.campo.toLowerCase()):'grado'}</span>`;
  return `<div class="itemrow" data-i="${i}">
   <select class="itFam" aria-label="Producto">${Object.entries(FAM).map(([k,v])=>`<option value="${k}" ${k===f?'selected':''}>${esc(v.n)}</option>`).join('')}</select>
   ${gradoCell}
   <label class="itNwrap"><input class="itN" type="number" min="1" step="1" placeholder="0" value="${n===''?'':n}"><span class="itU">${esc(uni)}</span></label>
   <button type="button" class="itDel" aria-label="Quitar" ${draft.it.length<=1?'disabled':''}>×</button>
  </div>`;
 }).join('');
 $('ofItems').querySelectorAll('.itemrow[data-i]').forEach(row=>{
  const i=+row.dataset.i;
  row.querySelector('.itFam').onchange=e=>{draft.it[i][0]=e.target.value;draft.it[i][1]=gradoInicial(e.target.value);drawItems();syncAndValidate()};
  const gr=row.querySelector('.itGr');if(gr)gr.onchange=e=>{draft.it[i][1]=e.target.value;drawItems();syncAndValidate()};
  row.querySelector('.itN').oninput=e=>{const v=e.target.value;draft.it[i][2]=v===''?'':parseInt(v,10);syncAndValidate()};
  row.querySelector('.itDel').onclick=()=>{if(draft.it.length>1){draft.it.splice(i,1);drawItems();syncAndValidate()}};
 });
}

// =====================================================================
// REGLAS DE VALIDACIÓN (RN-11 duplicado, RN-01/02 tardío, obligatorios)
// =====================================================================

// Normaliza ítems válidos (cantidad entero > 0).
const validItems=it=>it.filter(i=>Number.isInteger(i[2])&&i[2]>0);

// Duplicado del borrador (RN-11 o misma OC, esDuplicado en pedidos.js): devuelve {id, motivo} del pedido
// con el que choca, o null. Los duplicados se RECHAZAN: bloquean el guardado (RF-04.2).
function findDuplicate(d){
 return esDuplicado({id:d.id,cli:d.cli,fecha:d.fecha,oc:d.oc,it:validItems(d.it)});
}

// ¿Este guardado marca el pedido como tardío? (RN-01/RN-02)
// Nuevo, para "mañana" respecto de hoy, guardado después del corte.
function isLate(d){
 return d.id==null && pastCutoff() && d.fecha===tomorrow(getToday());
}

// Valida el borrador; devuelve {ok, errors[], dup, late, pc, cant, kgTotal, uniPina, ruta}.
function validateDraft(d){
 const errors=[];
 if(!d.cli.trim())errors.push('Falta el cliente.');
 else if(!CLI.some(c=>c.n===d.cli))errors.push('El cliente no está en el catálogo.');
 if(!d.fecha)errors.push('Falta la fecha de entrega.');
 const vi=validItems(d.it);
 if(vi.length===0)errors.push('Agrega al menos un producto con cantidad (entero > 0).');
 if(d.it.some(i=>i[2]!==''&&(!Number.isInteger(i[2])||i[2]<1)))errors.push('La cantidad debe ser un entero mayor que 0.');
 if(d.id!=null&&!d.motivo.trim())errors.push('Al editar, el motivo del cambio es obligatorio.');
 if(d.oc&&!/^\d{10}$/.test(d.oc))errors.push('La OC debe tener 10 dígitos.');
 // duplicado (RN-11 / misma OC): se rechaza; '__DUP__' bloquea Guardar y el panel lo muestra aparte
 const dup=findDuplicate(d);if(dup)errors.push('__DUP__');
 const cant=vi.reduce((a,i)=>a+i[2],0);                    // total cajas + bandejas
 const kgTotal=vi.reduce((a,i)=>a+(i[0]==='pina'?0:medida(i[0],i[1],i[2]).valor),0);
 const uniPina=vi.reduce((a,i)=>a+(i[0]==='pina'?medida(i[0],i[1],i[2]).valor:0),0);
 // al editar sin cambiar cliente se muestra la ruta actual del pedido (puede venir reasignada en CU-10)
 const ruta=d.id!=null&&d._orig&&d.cli===d._orig.cli?d.ru:rutaDe(d.cli);
 // editar un pedido de mañana después del corte: el cambio se marca y entra en la próxima adenda (RN-09)
 const pc=d.id!=null&&!!d._orig&&(postCorte(d._orig.fecha)||postCorte(d.fecha));
 return {ok:errors.length===0,errors,dup,late:isLate(d),pc,cant,kgTotal,uniPina,ruta};
}

// Sincroniza el DOM con el borrador y pinta el panel de validación.
let lastValid={ok:false};
function syncAndValidate(){
 const v=validateDraft(draft);lastValid=v;
 const dupLink=v.dup?`<p class="flag blk" style="margin-top:0">Duplicado de <a href="#" id="vDup">#${v.dup.id}</a> (${esc(v.dup.motivo)}).<br>No se puede guardar: corrige el cliente, la fecha, el producto/grado o la OC, o edita o anula el pedido original.</p>`:'';
 const errs=v.errors.filter(e=>e!=='__DUP__');
 $('ofValid').innerHTML=`
  <h3>Validación</h3>
  ${dupLink}
  ${v.late?`<p class="flag t">Tardío: se guardará marcado “Tardío · adenda”.</p>`:''}
  ${v.pc?`<p class="flag t blk">${esc(PC_TXT)}: el cambio entrará en la próxima adenda de la hoja de ruta.</p>`:''}
  ${errs.length?`<ul class="vlist">${errs.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>`:v.dup?'':`<p class="note" style="color:var(--leaf)">Todo listo para guardar.</p>`}
  <h3>Resumen</h3>
  <dl class="kv">
   <dt>Cliente</dt><dd>${esc(draft.cli||'—')}</dd>
   <dt>Entrega</dt><dd>${esc(fechaLabel(draft.fecha))}</dd>
   <dt>Total</dt><dd>${v.cant} cajas/bandejas</dd>
   <dt>Kg aprox.</dt><dd>${v.kgTotal?v.kgTotal.toLocaleString('es-CL')+' kg':'—'}</dd>
   <dt>Unidades piña</dt><dd>${v.uniPina?v.uniPina.toLocaleString('es-CL')+' u':'—'}</dd>
   <dt>Ruta</dt><dd>${esc(v.ruta||'—')}</dd>
  </dl>`;
 if($('vDup'))$('vDup').onclick=e=>{e.preventDefault();const id=v.dup.id;draft=null;location.hash='bandeja';setTimeout(()=>openOrder(id),0)};
 $('ofSave').disabled=!v.ok;
 $('ofSave').style.opacity=v.ok?'':'.5';
}

// =====================================================================
// GUARDAR (modal de confirmación) / CANCELAR
// =====================================================================
// "Plátano extra grado 3 × 60 cajas"
const itemTxt=i=>`${prod(i[0],i[1])} × ${i[2]} ${unidad(i[0],i[1],i[2])}`;
function diffLines(d){
 // Resumen antes → después para el modal y el historial.
 const lines=[];
 if(d.id==null){lines.push(['Nuevo pedido','—',`${d.cli} · ${validItems(d.it).map(itemTxt).join(', ')}`]);return lines}
 const o=d._orig;
 if(o.cli!==d.cli)lines.push(['Cliente',o.cli,d.cli]);
 if(o.fecha!==d.fecha)lines.push(['Fecha',fechaLabel(o.fecha),fechaLabel(d.fecha)]);
 const antes=o.it.map(itemTxt).join(', ');
 const desp=validItems(d.it).map(itemTxt).join(', ');
 if(antes!==desp)lines.push(['Productos',antes,desp]);
 if((o.oc||'')!==(d.oc||''))lines.push(['OC',o.oc||'—',d.oc||'—']);
 if((o.obs||'')!==(d.obs||''))lines.push(['Observación',o.obs||'—',d.obs||'—']);
 if(lines.length===0)lines.push(['Sin cambios en los datos','—','—']);
 return lines;
}

function onSaveClick(){
 if(!lastValid.ok)return;
 const d=draft,editing=d.id!=null;
 const lines=diffLines(d);
 openModal(`${editing?'Confirmar cambios al pedido #'+d.id:'Confirmar nuevo pedido'}`,
  `<table class="difftbl"><thead><tr><th>Campo</th><th>Antes</th><th>Después</th></tr></thead><tbody>${lines.map(l=>`<tr><td>${esc(l[0])}</td><td class="mut">${esc(l[1])}</td><td><b>${esc(l[2])}</b></td></tr>`).join('')}</tbody></table>
   ${d.id!=null?`<p class="note">Motivo: ${esc(d.motivo)}</p>`:''}
   ${isLate(d)?`<p class="flag t">Se marcará como “Tardío · adenda”.</p>`:''}
   ${editing&&lastValid.pc?`<p class="flag t blk">Se marcará “${esc(PC_TXT)}”.</p>`:''}
   ${(()=>{if(!editing)return '';const st2=estadoTrasEdicion(d._orig.it,validItems(d.it),d.st);if(st2===d.st)return '';
    const por=st2==='Modificado'?'cambió el tipo de producto':st2==='Con faltante'?'queda con menos cantidad que la pedida':'vuelve a revisión del jefe de patio';
    return `<p class="note">El pedido pasará de “${esc(d.st)}” a “<b style="color:${ST[st2]}">${esc(st2)}</b>”: ${esc(por)}.</p>`})()}`,
  'Confirmar',()=>commitSave());
}

function commitSave(){
 const d=draft,now=getNow();const editing=d.id!=null;
 const dup=findDuplicate(d);if(dup){toast(`Duplicado de #${dup.id} (${dup.motivo}): no se guardó`);return}   // los duplicados se rechazan (RF-04.2)
 const vi=validItems(d.it).map(i=>[i[0],i[1],i[2]]);
 const late=isLate(d);
 const pc=editing&&(postCorte(d._orig.fecha)||postCorte(d.fecha));   // edición después del corte → adenda (RN-09)
 if(editing){
  const o=O.find(x=>x.id===d.id);
  const lines=diffLines(d);
  // la ruta solo vuelve a la del cliente si cambia el cliente (no deshace una reasignación de CU-10)
  if(o.cli!==d.cli)o.ru=rutaDe(d.cli)||o.ru;
  // estado tras la edición: otro tipo de producto → Modificado; menos cantidad → Con faltante;
  // si no, Confirmado → Recibido (pedidos.js)
  const st2=estadoTrasEdicion(o.it,vi,o.st),st1=o.st;
  o.cli=d.cli;o.fecha=d.fecha;o.it=vi;o.obs=d.obs;o.st=st2;if(pc)o.postCorte=1;
  if(d.oc)o.oc=d.oc;else delete o.oc;
  // las cantidades confirmadas (CU-06) ya no corresponden a las líneas editadas
  delete o.cf;delete o.lin;delete o.esp;
  // historial
  const h=HIST[o.id]||(HIST[o.id]=histDe(o)),quien=ROLES[S.role].person+(d.motivo?` · ${d.motivo}`:'');
  lines.forEach(l=>h.unshift([now,`${l[0]}: ${l[1]} → ${l[2]}${pc?' · '+PC_TXT:''}`,quien]));
  if(st2!==st1)h.unshift([now,`Estado: ${st1} → ${st2}`,quien]);
  o._hist=HIST[o.id];
  saveOrders();
  draft=null;location.hash='bandeja';setTimeout(()=>{toast(`Pedido #${o.id} actualizado`);openOrder(o.id)},0);
 }else{
  const id=nextId();
  const o={id,cli:d.cli,ch:d.ch,hr:now,fecha:d.fecha,st:'Recibido',ru:rutaDe(d.cli),it:vi,obs:d.obs,raw:`Ingresado por ${ROLES[S.role].person}${d.oc?'\nN° OC: '+d.oc:''}${d.obs?'\nNota: '+d.obs:''}`};
  if(d.oc)o.oc=d.oc;
  if(late)o.late=1;
  const h=[[now,`Creado (${CH[d.ch].n})`,ROLES[S.role].person]];
  HIST[id]=h;o._hist=h;
  O.push(o);saveOrders();
  S.fecha=d.fecha;draft=null;location.hash='bandeja';setTimeout(()=>{toast(`Pedido #${id} creado`);openOrder(id)},0);
 }
}

function dirty(){
 if(!draft)return false;
 if(draft.id==null)return !!(draft.cli||draft.obs||draft.oc||validItems(draft.it).length);
 const o=draft._orig;
 return o.cli!==draft.cli||o.fecha!==draft.fecha||(o.obs||'')!==(draft.obs||'')||(o.oc||'')!==(draft.oc||'')||
  JSON.stringify(o.it)!==JSON.stringify(validItems(draft.it))||!!draft.motivo;
}
function onCancel(){
 if(dirty()){
  openModal('Descartar cambios','<p>Hay cambios sin guardar. ¿Salir sin guardar?</p>','Salir sin guardar',()=>{draft=null;location.hash='bandeja'});
 }else{draft=null;location.hash='bandeja'}
}

// =====================================================================
// STOCK DIARIO (CU-05) · solo rol patio (RN-07)
// Solo INFORMA faltantes: no cambia el estado de ningún pedido
// (el faltante se resuelve en Confirmar, CU-06 / RN-06).
// El stock se puede corregir todo el día, antes y después del corte.
// =====================================================================
const diaCorto=iso=>fechaLabel(iso).split(' · ').pop();            // "martes 01-12"
// Texto del input → entero ≥ 0, '' (vacío) o NaN (inválido).
const skNum=s=>s===''?'':/^\d+$/.test(s)?parseInt(s,10):NaN;
// arr = saldo que llega del día anterior (stock − asignado); se usa donde no hay valor guardado.
function skInit(fecha,extra=[]){const r=getStock(fecha),v={};if(r)Object.entries(r.items).forEach(([k,n])=>v[k]=String(n));sk={fecha,v,extra,arr:arrastre(fecha)}}
// Ítems válidos del borrador {clave:cantidad}.
function skItems(){const it={};Object.entries(sk.v).forEach(([k,s])=>{const n=skNum(s);if(Number.isInteger(n))it[k]=n});return it}
const skInvalid=()=>Object.values(sk.v).some(s=>Number.isNaN(skNum(s)));
function skDirty(){const r=getStock(sk.fecha);return skInvalid()||diffStock(r?r.items:{},skItems()).length>0}
// Filas visibles: con pedidos ese día, con stock guardado, con saldo del día anterior o agregadas a mano; en orden de catálogo.
function skRows(asg){const r=getStock(sk.fecha),on=new Set([...Object.keys(asg),...(r?Object.keys(r.items):[]),...Object.keys(sk.arr),...sk.extra]);return filasStock().filter(k=>on.has(k))}
// Estado en vivo de una fila: OK (stock ≥ asignado), Falta N, Sin ingresar o inválido.
// Si el input está vacío y hay saldo del día anterior, se usa ese saldo.
function skEstado(k,asg){
 let n=skNum(sk.v[k]??'');const a=asg[k]?asg[k].cant:0,fmt=x=>x.toLocaleString('es-CL');
 if(Number.isNaN(n))return {t:'Valor inválido',c:'var(--red)',dif:'—',bad:1};
 if(n===''&&sk.arr[k]!==undefined)n=sk.arr[k];
 if(n==='')return {t:'Sin ingresar',c:'var(--amber)',dif:'—',vacio:1};
 const d=n-a;return d>=0?{t:'OK',c:'var(--leaf)',dif:(d>0?'+':'')+fmt(d)}:{t:'Falta '+fmt(-d),c:'var(--red)',dif:'−'+fmt(-d),falta:1};
}

function stock(){
 if(!sk)skInit(tomorrow(getToday()));
 const r=getStock(sk.fecha),asg=asignado(sk.fecha),rows=skRows(asg),libres=filasStock().filter(k=>!rows.includes(k));
 $('view').innerHTML=`<div class="stockpg">
 <div class="head"><div><h1>Stock diario</h1><p>Stock disponible para despachar el ${esc(diaCorto(sk.fecha))} · ${r?`Último guardado ${esc(r.hr)} por ${esc(r.autor)}`:'Sin stock guardado'}</p></div></div>
 <div class="filters" id="skDays">${DIAS.map(d=>`<button type="button" class="chip" data-d="${esc(d.iso)}" aria-pressed="${d.iso===sk.fecha}">${esc(d.label)}</button>`).join('')}</div>
 <div class="stats" id="skStats"></div>
 ${Object.keys(sk.arr).length?`<p class="note" style="margin:-8px 0 12px">Los productos sin valor guardado usan el saldo del ${esc(diaCorto(yesterday(sk.fecha)))} (stock − asignado). Escribe un valor para reemplazarlo.</p>`:''}
 <div class="scroll"><table class="stack"><thead><tr><th>Producto</th><th>Stock</th><th class="num">Asignado</th><th class="num">Diferencia</th><th>Estado</th></tr></thead><tbody id="skRows">${rows.length?rows.map(k=>{const a=asg[k],nom=nombreStock(k);return `<tr data-k="${esc(k)}">
  <td class="wide" data-l="Producto"><b>${esc(nom)}</b>${sk.arr[k]!==undefined?`<br><span class="note">Saldo del ${esc(diaCorto(yesterday(sk.fecha)))}: ${esc(sk.arr[k].toLocaleString('es-CL'))} ${esc(unidadStock(k,sk.arr[k]))}</span>`:''}</td>
  <td data-l="Stock"><label class="itNwrap"><input class="skN" type="number" min="0" step="1" inputmode="numeric" placeholder="${esc(sk.arr[k]!==undefined?sk.arr[k]:'—')}" aria-label="${esc('Stock '+nom)}" value="${esc(sk.v[k]??'')}"><span class="itU">${esc(unidadStock(k,2))}</span></label></td>
  <td class="num" data-l="Asignado">${a?`${esc(a.cant.toLocaleString('es-CL'))} ${esc(unidadStock(k,a.cant))} · ${a.ids.length} ${a.ids.length===1?'pedido':'pedidos'}`:'—'}</td>
  <td class="num skDif" data-l="Diferencia"></td>
  <td class="r skSt" data-l="Estado"></td></tr>`}).join(''):`<tr><td colspan="5" class="empty">No hay pedidos para este día. Agrega un producto para ingresar su stock.</td></tr>`}</tbody></table></div>
 ${libres.length?`<div class="filters" style="margin-top:12px"><select id="skAddSel" aria-label="Producto a agregar">${libres.map(k=>`<option value="${esc(k)}">${esc(nombreStock(k))}</option>`).join('')}</select><button type="button" class="chip" id="skAdd">+ Agregar producto</button></div>`:''}
 <div id="skAlert"></div>
 <div class="formbtns"><button type="button" class="btn" id="skSave">Guardar stock</button><button type="button" class="chip" id="skUndo">Descartar</button></div>
 <h3>Historial</h3>
 <ul class="hist">${r&&r.hist.length?r.hist.map(x=>`<li><time>${esc(x[0])}</time><span>${esc(x[1])} <span class="note">· ${esc(x[2])}</span></span></li>`).join(''):'<li><span class="note">Sin guardados para este día.</span></li>'}</ul>
 </div>`;
 // cambiar de día: si hay cambios sin guardar, pedir confirmación
 $('skDays').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{const f=b.dataset.d;if(f===sk.fecha)return;const go=()=>{skInit(f);stock()};
  if(skDirty())openModal('Descartar cambios',`<p>Hay cambios sin guardar en el stock del ${esc(diaCorto(sk.fecha))}. ¿Cambiar de día sin guardar?</p>`,'Cambiar sin guardar',go);else go()});
 $('skRows').querySelectorAll('.skN').forEach(inp=>inp.oninput=e=>{sk.v[e.target.closest('tr').dataset.k]=e.target.validity.badInput?'x':e.target.value.trim();skPaint()});
 if($('skAdd'))$('skAdd').onclick=()=>{const k=$('skAddSel').value;sk.extra.push(k);stock();const i=[...$('skRows').querySelectorAll('tr[data-k]')].find(tr=>tr.dataset.k===k);if(i)i.querySelector('.skN').focus()};
 $('skUndo').onclick=()=>{if(skDirty())openModal('Descartar cambios','<p>Se perderán los cambios sin guardar y volverá el último stock guardado.</p>','Descartar',()=>{skInit(sk.fecha,sk.extra);stock()})};
 $('skSave').onclick=onStockSave;
 skPaint();
}

// Repinta en vivo: diferencia y estado por fila, cifras, alerta de faltantes y botones.
function skPaint(){
 const asg=asignado(sk.fecha),ids=new Set();let conStock=0,sinIng=0,falt=0;
 $('skRows').querySelectorAll('tr[data-k]').forEach(tr=>{const k=tr.dataset.k,e=skEstado(k,asg);
  tr.querySelector('.skN').setAttribute('aria-invalid',e.bad?'true':'false');
  tr.querySelector('.skDif').textContent=e.dif;
  tr.querySelector('.skSt').innerHTML=`<span class="st" style="color:${e.c}">${esc(e.t)}</span>`;
  if(e.vacio)sinIng++;else if(!e.bad)conStock++;
  if(e.falta){falt++;asg[k].ids.forEach(i=>ids.add(i))}});
 const totAsg=Object.values(asg).reduce((a,x)=>a+x.cant,0);
 $('skStats').innerHTML=`<div class="stat"><b>${conStock}</b><span>Productos con stock ingresado</span></div>
  <div class="stat"><b>${totAsg.toLocaleString('es-CL')}</b><span>Cajas/bandejas asignadas</span></div>
  <div class="stat"><b style="${falt?'color:var(--red)':''}">${falt}</b><span>Con faltante</span></div>
  <div class="stat"><b>${sinIng}</b><span>Sin ingresar</span></div>`;
 const L=[...ids].sort((a,b)=>a-b);
 $('skAlert').innerHTML=falt?`<p class="flag skalert">${falt} ${falt===1?'producto con faltante afecta':'productos con faltante afectan'} ${L.length} ${L.length===1?'pedido':'pedidos'} (${esc(L.map(i=>'#'+i).join(', '))}). <a href="#confirmar">Resolver en Confirmar</a></p>`:'';
 const dirty=skDirty(),off=skInvalid()||!dirty;
 $('skSave').disabled=off;$('skSave').style.opacity=off?'.5':'';
 $('skUndo').disabled=!dirty;$('skUndo').style.opacity=dirty?'':'.5';
}

// Guardar: modal Antes → Después; al confirmar saveStock(), toast y repintar.
function onStockSave(){
 if(skInvalid())return;
 const r=getStock(sk.fecha),items=skItems(),lines=diffStock(r?r.items:{},items);if(!lines.length)return;
 openModal(`Confirmar stock del ${diaCorto(sk.fecha)}`,
  `<table class="difftbl"><thead><tr><th>Producto</th><th>Antes</th><th>Después</th></tr></thead><tbody>${lines.map(l=>`<tr><td>${esc(l[1])}</td><td class="mut">${esc(l[2])}</td><td><b>${esc(l[3])}</b></td></tr>`).join('')}</tbody></table>
   <p class="note">Solo informa faltantes: los pedidos no cambian de estado aquí (se resuelven en Confirmar).</p>`,
  'Guardar stock',()=>{const f=sk.fecha,ex=sk.extra;saveStock(f,items,ROLES[S.role].person);skInit(f,ex);stock();toast('Stock guardado')});
}

// =====================================================================
// CONFIRMAR PEDIDOS (CU-06 · CU-07 verificación · CU-08 sustituto · CU-09 · CU-13 faltante)
// Solo rol patio. Todo pedido termina en 'Confirmado' antes de despachar (RN-03);
// esta pantalla NO despacha. Faltante (RN-06): espera de fruta o derivar al asistente.
// Menor cantidad → 'Con faltante'; sustituto → 'Modificado' (RN-04, RN-05).
// =====================================================================
const CF_PEND=['Recibido','Con faltante','Modificado'];
const ruNum=r=>parseInt(String(r).replace(/\D/g,''),10)||0;
// Pedidos del día (sin Despachados), ordenados por ruta y N°.
const cfDia=f=>O.filter(o=>o.fecha===f&&activo(o)).sort((a,b)=>ruNum(a.ru)-ruNum(b.ru)||a.id-b.id);
// Texto del input → entero; inválido = NaN.
const cfNum=s=>/^\d+$/.test(String(s))?parseInt(s,10):NaN;
const cfConf=o=>(cfs.v[o.id]||(cfs.v[o.id]=cfDe(o).map(String))).map(cfNum);
// Cantidad confirmada por línea: entero entre 1 y lo pedido (menor cantidad: RN-04).
const cfValid=(o,c)=>c.every((n,i)=>Number.isInteger(n)&&n>=1&&n<=o.it[i][2]);
const cfDirty=(o,c)=>JSON.stringify(c)!==JSON.stringify(cfDe(o));
// Sustitutos posibles de una línea (CU-08, RN-04): otro grado/calibre u otro producto con las MISMAS
// unidades (caja/bandeja), distinto al actual. Devuelve [[familia, grado], …].
const cfAlts=it=>Object.entries(FAM).flatMap(([f,v])=>(v.grados.length?v.grados.map(x=>x[0]):['']).map(g=>[f,g]))
 .filter(([f,g])=>!(f===it[0]&&g===it[1])&&unidad(f,g,2)===unidad(it[0],it[1],2));
// Una línea no mezcla sustituto y menor cantidad: o.lin[i] = 'sust' | 'menor' hasta confirmar.
const cfLin=(o,i)=>(o.lin||{})[i];

// Líneas sin stock disponible: con stock insuficiente (falta) o sin stock ingresado (sin). Ambas cuentan como
// faltante, porque sin stock registrado no hay fruta con la que confirmar (RN-06).
const cfFaltIdx=v=>v.L.map((x,i)=>x.falta||x.sin?i:-1).filter(i=>i>=0);
// Texto de una línea sin stock: "faltan N" o "sin stock ingresado".
const cfFaltTxt=x=>x.sin?'sin stock ingresado':`faltan ${x.falta.toLocaleString('es-CL')}`;

// A. Al mostrar el detalle: si falta stock (o no hay stock ingresado), el pedido pasa a 'Con faltante' (RN-06).
// Solo desde Recibido (State: Modificado solo avanza a Confirmado).
function cfCheckFalta(o){
 if(o.st!=='Recibido')return;
 const v=verificar(o),idx=cfFaltIdx(v);if(!idx.length)return;
 // si ese día aún no hay NINGÚN stock (ni ingresado ni saldo del día anterior), no se marca faltante:
 // primero hay que ingresar el stock en Stock diario
 if(!Object.keys(stockEfectivo(o.fecha)).length)return;
 o.st='Con faltante';
 hpush(o,'Falta stock: '+idx.map(i=>`${prod(o.it[i][0],o.it[i][1])} ${cfFaltTxt(v.L[i])}`).join('; '));
 saveOrders();
}

// "¿Llega fruta en el día?" se responde POR PRODUCTO (clave de stock): que llegue uno no significa que lleguen
// todos. o.esp = {clave:1} productos que llegan hoy; falta='espera' cuando todos los faltantes están cubiertos.
// "No" (solo en pantalla, cfs.no[id]) habilita derivar al asistente.
function cfLlega(o,i,si){
 const v=verificar(o),x=v.L[i];if(!x)return;
 cfs.no=cfs.no||{};const nos=(cfs.no[o.id]||[]).filter(k=>k!==x.k);
 if(si){
  o.esp=o.esp||{};o.esp[x.k]=1;cfs.no[o.id]=nos;
  hpush(o,`Llega fruta en el día: ${nombreStock(x.k)} · en espera`);
 }else{
  if(o.esp)delete o.esp[x.k];cfs.no[o.id]=[...nos,x.k];
  if(o.falta==='espera')delete o.falta;
 }
 if(cfFaltIdx(v).every(j=>(o.esp||{})[v.L[j].k]))o.falta='espera';else if(o.falta==='espera')delete o.falta;
 saveOrders();if(si)toast(`${nombreStock(x.k)}: en espera de fruta`);confirmar();
}

function confirmar(){
 if(!cfs)cfs={fecha:tomorrow(getToday()),fil:'pend',sel:null,v:{}};
 const sel=O.find(o=>o.id===cfs.sel&&o.fecha===cfs.fecha&&activo(o));if(!sel)cfs.sel=null;else cfCheckFalta(sel);
 const dia=cfDia(cfs.fecha),nPend=dia.filter(o=>CF_PEND.includes(o.st)).length,nConf=dia.filter(o=>o.st==='Confirmado').length,nFalt=dia.filter(o=>o.st==='Con faltante').length;
 const L=dia.filter(o=>cfs.fil==='todos'||(cfs.fil==='conf'?o.st==='Confirmado':CF_PEND.includes(o.st)));
 const rutas=[...new Set(L.map(o=>o.ru))];
 $('view').innerHTML=`<div class="cfpg">
 <div class="head"><div><h1>Confirmar pedidos</h1><p>Despacho ${esc(diaCorto(cfs.fecha))} · ${nPend} por confirmar · ${nConf} confirmados · ${nFalt} con faltante</p></div>
 <button type="button" class="btn" id="cfAll" ${nPend?'':'disabled style="opacity:.5"'}>Confirmar todo</button></div>
 <div class="filters" id="cfDays">${DIAS.map(d=>`<button type="button" class="chip" data-d="${esc(d.iso)}" aria-pressed="${d.iso===cfs.fecha}">${esc(d.label)}</button>`).join('')}</div>
 <div class="filters" id="cfFil">${[['pend','Por confirmar'],['conf','Confirmados'],['todos','Todos']].map(([k,n])=>`<button type="button" class="chip" data-f="${k}" aria-pressed="${cfs.fil===k}">${n}</button>`).join('')}</div>
 <div class="cfwrap">
  <div class="cflist" id="cfList">${rutas.length?rutas.map(r=>`<h3>${esc(r)}</h3>${L.filter(o=>o.ru===r).map(o=>`<button type="button" class="cfit" data-id="${o.id}" aria-current="${o.id===cfs.sel}"><span><b>#${o.id}</b> ${esc(o.cli)}<small>${esc(o.it.map(i=>`${prod(i[0],i[1])} × ${i[2]}`).join(' · '))}</small></span><span class="st" style="color:${ST[o.st]}">${esc(o.st)}</span></button>`).join('')}`).join(''):'<p class="empty">No hay pedidos con este filtro.</p>'}</div>
  <section class="cfdet" id="cfDet">${sel?cfDetHTML(sel):'<div class="soon"><b>Elige un pedido</b>Toca un pedido de la lista para verificar su stock y confirmarlo.</div>'}</section>
 </div></div>`;
 $('cfAll').onclick=cfConfirmarTodo;
 $('cfDays').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{cfs.fecha=b.dataset.d;cfs.sel=null;confirmar()});
 $('cfFil').querySelectorAll('[data-f]').forEach(b=>b.onclick=()=>{cfs.fil=b.dataset.f;confirmar()});
 $('cfList').querySelectorAll('.cfit').forEach(b=>b.onclick=()=>{cfs.sel=+b.dataset.id;confirmar();
  if(matchMedia('(max-width:760px)').matches)$('cfDet').scrollIntoView({block:'start'})});
 if(sel)cfWire(sel);
}

// Detalle del pedido: líneas con stock, bloques de faltante, acciones e historial.
function cfDetHTML(o){
 const c=cfConf(o),isC=o.st==='Confirmado',edit=!isC&&o.falta==='respondido',v=verificar(o),dv=o.deriv||{},rp=o.resp||{};
 let blk='';
 if(isC){}
 else if(o.falta==='derivado')blk=`<p class="flag t blk">Esperando respuesta del asistente.<br>Tu mensaje · ${esc(dv.hr||'')}: ${esc(dv.msg||'')}</p>`;
 else if(o.falta==='respondido'){
  const hayF=cfFaltIdx(v).some(i=>cfLin(o,i)!=='menor');
  blk=`<p class="flag t blk">Respuesta del asistente · ${esc(rp.hr||'')}: ${esc(rp.msg||'')}</p>
  <div class="formbtns" style="margin-top:12px"><button type="button" class="chip" id="cfSust" ${hayF?'':'disabled style="opacity:.5"'}>Registrar sustituto</button><button type="button" class="chip" id="cfMenor">Registrar menor cantidad</button></div>`}
 else if(o.st==='Con faltante'&&cfFaltIdx(v).length){
  // una pregunta por producto sin stock (los que comparten clave de stock, como los grados de plátano, van juntos)
  const idx=cfFaltIdx(v),esp=o.esp||{},nos=(cfs.no||{})[o.id]||[],todos=idx.every(i=>esp[v.L[i].k]),vistos=new Set();
  blk=`<p class="flag blk">${todos?'En espera de fruta. Corrige el <a href="#stock">Stock diario</a> cuando llegue y se vuelve a verificar.':'¿Llega fruta en el día? Responde por cada producto: que llegue uno no significa que lleguen todos.'}</p>
  <ul class="cfq">${idx.filter(i=>!vistos.has(v.L[i].k)&&vistos.add(v.L[i].k)).map(i=>{const x=v.L[i],det=`${esc(nombreStock(x.k))} · ${esc(cfFaltTxt(x))}`;
   return esp[x.k]?`<li><b>${det}</b> · <span class="note">llega hoy, en espera</span><div class="formbtns"><button type="button" class="chip cfNoL" data-i="${i}">Ya no llega</button></div></li>`
   :nos.includes(x.k)?`<li><b>${det}</b> · <span class="note">no llega</span><div class="formbtns"><button type="button" class="chip cfEsp" data-i="${i}">Sí, llega hoy</button></div></li>`
   :`<li><b>${det}</b><div class="formbtns"><button type="button" class="chip cfEsp" data-i="${i}">Sí, llega hoy</button><button type="button" class="chip cfNoL" data-i="${i}">No</button></div></li>`}).join('')}</ul>
  ${todos||nos.length?'<div class="formbtns" style="margin-top:12px"><button type="button" class="btn" id="cfDerivar">Derivar al asistente</button></div>':''}`}
 else if(o.st==='Modificado'&&cfFaltIdx(v).length)blk=`<p class="flag blk">El sustituto no tiene stock disponible. Ingresa o corrige el <a href="#stock">Stock diario</a> y se vuelve a verificar.</p>`;
 return `<h2>Pedido #${o.id}</h2><p style="margin:4px 0 0">${esc(o.cli)} · ${esc(o.ru)} · <span class="st" style="color:${ST[o.st]}">${esc(o.st)}</span></p>
 <h3>Líneas</h3>
 <div class="scroll"><table class="stack"><thead><tr><th>Producto</th><th class="num">Pedida</th><th>Confirmada</th><th>Stock</th></tr></thead><tbody id="cfRows">${o.it.map((it,i)=>`<tr data-i="${i}">
  <td class="wide" data-l="Producto"><b>${esc(prod(it[0],it[1]))}</b></td>
  <td class="num" data-l="Pedida">${it[2]} ${esc(unidad(it[0],it[1],it[2]))}</td>
  <td data-l="Confirmada"><label class="itNwrap"><input class="skN cfN" type="number" min="1" max="${it[2]}" step="1" inputmode="numeric" aria-label="${esc('Confirmada '+prod(it[0],it[1]))}" value="${esc(cfs.v[o.id][i])}" ${edit&&cfLin(o,i)!=='sust'?'':'disabled'}><span class="itU">${esc(unidad(it[0],it[1],2))}</span></label></td>
  <td class="r cfSk" data-l="Stock"></td></tr>`).join('')}</tbody></table></div>
 ${blk}
 ${isC?'<p class="note">Pedido confirmado, listo para la hoja de ruta. Si se edita antes del corte vuelve a “Recibido”.</p>':`<div class="formbtns"><button type="button" class="btn" id="cfOk">Confirmar pedido</button><span class="note" id="cfNote"></span></div>`}
 <h3>Historial</h3><ul class="hist">${histDe(o).map(x=>`<li><time>${esc(x[0])}</time><span>${esc(x[1])} <span class="note">· ${esc(x[2])}</span></span></li>`).join('')}</ul>`;
}

// Conecta eventos del detalle y pinta la verificación en vivo.
function cfWire(o){
 $('cfRows').querySelectorAll('.cfN').forEach(inp=>inp.oninput=e=>{cfs.v[o.id][+e.target.closest('tr').dataset.i]=e.target.validity.badInput?'x':e.target.value.trim();cfPaint(o)});
 if($('cfOk'))$('cfOk').onclick=()=>cfConfirmar(o);
 $('cfDet').querySelectorAll('.cfEsp').forEach(b=>b.onclick=()=>cfLlega(o,+b.dataset.i,true));
 $('cfDet').querySelectorAll('.cfNoL').forEach(b=>b.onclick=()=>cfLlega(o,+b.dataset.i,false));
 if($('cfDerivar'))$('cfDerivar').onclick=()=>cfDerivarMsg(o);
 if($('cfMenor'))$('cfMenor').onclick=()=>cfMenor(o);
 if($('cfSust'))$('cfSust').onclick=()=>cfSustituto(o);
 cfPaint(o);
}

// CU-07: stock por línea ("OK · quedan N" / "Faltan N · quedan N" / "Sin stock ingresado") y botones.
function cfPaint(o){
 const c=cfConf(o),ok=cfValid(o,c),v=verificar(o,c.map(n=>Number.isInteger(n)?n:0)),dirty=cfDirty(o,c);
 $('cfRows').querySelectorAll('tr[data-i]').forEach(tr=>{const i=+tr.dataset.i,x=v.L[i],n=c[i];
  tr.querySelector('.cfN').setAttribute('aria-invalid',Number.isInteger(n)&&n<=o.it[i][2]?'false':'true');
  tr.querySelector('.cfSk').innerHTML=x.sin?`<span style="color:var(--amber)">Sin stock ingresado</span> · <a href="#stock">Ingresar</a>`
   :x.ok?`<span style="color:var(--leaf)">OK · quedan ${esc(x.quedan.toLocaleString('es-CL'))}</span>`
   :`<span style="color:var(--red)">Faltan ${esc(x.falta.toLocaleString('es-CL'))} · quedan ${esc(x.quedan.toLocaleString('es-CL'))}</span>`});
 if($('cfMenor')){const m=ok&&dirty&&c.some((n,i)=>n<o.it[i][2]);$('cfMenor').disabled=!m;$('cfMenor').style.opacity=m?'':'.5'}
 if(!$('cfOk'))return;
 const esp=o.falta==='derivado';   // mientras espera la respuesta del asistente no se puede confirmar
 const can=ok&&v.ok&&!dirty&&!esp;$('cfOk').disabled=!can;$('cfOk').style.opacity=can?'':'.5';
 $('cfNote').textContent=!ok?'La cantidad confirmada debe ser un entero entre 1 y lo pedido.':esp?'Esperando respuesta del asistente.':dirty?'Registra la menor cantidad antes de confirmar.':v.sin?'Falta ingresar el stock de algún producto.':v.falta?'Stock insuficiente.':'';
}

// Confirmar (3 toques: pedido → Confirmar pedido → Confirmar). Pasa al siguiente por confirmar.
function cfConfirmar(o){
 const c=cfConf(o);if(!cfValid(o,c)||cfDirty(o,c)||o.falta==='derivado'||!verificar(o,c).ok)return;
 openModal(`Confirmar pedido #${o.id}`,`<p class="note" style="margin-top:0">${esc(o.cli)} · ${esc(o.ru)}</p>
  <table class="difftbl"><thead><tr><th>Producto</th><th>Pedida</th><th>Confirmada</th></tr></thead><tbody>${o.it.map((it,i)=>`<tr><td>${esc(prod(it[0],it[1]))}</td><td class="mut">${it[2]} ${esc(unidad(it[0],it[1],it[2]))}</td><td><b>${c[i]} ${esc(unidad(it[0],it[1],c[i]))}</b></td></tr>`).join('')}</tbody></table>`,
  'Confirmar',()=>{
   const dif=o.it.map((it,i)=>c[i]!==it[2]?`${prod(it[0],it[1])} ${it[2]} → ${c[i]} ${unidad(it[0],it[1],c[i])}`:'').filter(Boolean);
   o.st='Confirmado';o.cf=c;delete o.falta;delete o.deriv;delete o.resp;delete o.lin;delete o.esp;   // el flujo queda en el historial
   hpush(o,'Confirmado'+(dif.length?' · '+dif.join('; '):''));saveOrders();
   const dia=cfDia(o.fecha),i=dia.findIndex(x=>x.id===o.id),nx=dia.slice(i+1).concat(dia.slice(0,i)).find(x=>CF_PEND.includes(x.st));
   cfs.sel=nx?nx.id:null;toast(`Pedido #${o.id} confirmado`);confirmar();
  });
}

// Confirmar todo (CU-06): pasa a 'Confirmado' los pedidos por confirmar del día que tienen stock
// suficiente (CU-07), en orden de ruta. Los que tienen faltante o sin stock quedan pendientes (RN-06).
function cfConfirmarTodo(){
 const pend=cfDia(cfs.fecha).filter(o=>CF_PEND.includes(o.st)),p=planConfirmarTodo(pend);
 const ids=a=>a.map(o=>'#'+o.id).join(', ');
 openModal(`Confirmar todo · ${diaCorto(cfs.fecha)}`,
  `${p.ok.length?`<p>Se confirmarán <b>${p.ok.length}</b> ${p.ok.length===1?'pedido':'pedidos'} con las cantidades actuales: ${esc(ids(p.ok))}.</p>`:'<p>Ningún pedido tiene stock suficiente para confirmarse.</p>'}
   ${p.no.length?`<p class="flag blk">No se confirman ${p.no.length}: ${esc(p.no.map(x=>`#${x.o.id} ${x.deriv?'esperando respuesta del asistente':x.sin?'sin stock ingresado':'falta stock'}`).join(', '))}. Resuélvelos uno por uno.</p>`:''}`,
  p.ok.length?'Confirmar todo':'Entendido',()=>{
   if(!p.ok.length)return;
   p.ok.forEach(o=>{o.cf=cfDe(o);o.st='Confirmado';delete o.falta;delete o.deriv;delete o.resp;delete o.lin;delete o.esp;delete cfs.v[o.id];hpush(o,'Confirmado (confirmar todo)')});
   saveOrders();
   if(p.ok.some(o=>o.id===cfs.sel))cfs.sel=null;
   toast(`${p.ok.length} ${p.ok.length===1?'pedido confirmado':'pedidos confirmados'}`);confirmar();
  });
}

// Derivar al asistente (RN-06, RF-08): mensaje OBLIGATORIO con el sustituto propuesto o la cantidad posible.
// falta='derivado' + deriv={msg,hr,autor}. Mientras no responda, el pedido no se puede confirmar.
function cfDerivarMsg(o){
 const v0=verificar(o),fl=cfFaltIdx(v0).map(i=>`${prod(o.it[i][0],o.it[i][1])} (${cfFaltTxt(v0.L[i])})`);
 openMensaje(`Derivar al asistente · pedido #${o.id}`,`<p class="note" style="margin-top:0">${esc(o.cli)}${fl.length?` · Falta: ${esc(fl.join(', '))}`:''}</p>`,
  'Mensaje para el asistente (sustituto propuesto o cantidad posible)','Ej. Propongo Plátano extra G2 en vez de G3 · Solo puedo enviar 140 cajas','Derivar al asistente',m=>{
   o.falta='derivado';o.deriv={msg:m,hr:getNow(),autor:ROLES[S.role].person};hpush(o,'Derivado al asistente: '+m);saveOrders();
   if(cfs.no)delete cfs.no[o.id];toast(`#${o.id} derivado al asistente`);confirmar()});
}

// Menor cantidad acordada (RN-04, RF-07.1): cantidad confirmada del MISMO producto, entera, ≥ 1 y < pedida.
// El pedido queda 'Con faltante' y se vuelve a verificar el stock. No se mezcla con sustituto en una línea.
function cfMenor(o){
 const c=cfConf(o),antes=cfDe(o);if(!cfValid(o,c)||!cfDirty(o,c)||o.falta!=='respondido')return;
 const idx=o.it.map((it,i)=>i).filter(i=>c[i]!==antes[i]);if(idx.some(i=>cfLin(o,i)==='sust'))return;
 const dif=idx.map(i=>`${prod(o.it[i][0],o.it[i][1])} ${antes[i]} → ${c[i]} ${unidad(o.it[i][0],o.it[i][1],c[i])}`);
 o.lin=o.lin||{};idx.forEach(i=>{o.lin[i]='menor'});
 o.cf=c;o.st='Con faltante';delete o.falta;
 hpush(o,'Menor cantidad: '+dif.join('; ')+' · acordado con cliente');saveOrders();
 toast(`Menor cantidad registrada en #${o.id}`);confirmar();
}

// Sustituto (CU-08, RN-04, RN-05): por cada línea con faltante se elige otro grado/calibre u otro producto con las
// MISMAS unidades. La cantidad no cambia. Reemplaza la línea en it (el original queda en el historial);
// el pedido queda 'Modificado' y se vuelve a verificar el stock.
function cfSustituto(o){
 const v=verificar(o),lin=cfFaltIdx(v).filter(i=>cfLin(o,i)!=='menor');if(!lin.length||o.falta!=='respondido')return;
 openModal(`Registrar sustituto · pedido #${o.id}`,`<p class="note" style="margin-top:0">Mismas unidades; la cantidad no cambia. Solo si el cliente aceptó (acordado con el asistente).</p>
  ${lin.map(i=>`<label class="f">${esc(itemTxt(o.it[i]))}<select class="sbSel" data-i="${i}"><option value="">Sin cambio</option>${cfAlts(o.it[i]).map(([f,g])=>`<option value="${esc(f+'|'+g)}">${esc(prod(f,g))}</option>`).join('')}</select></label>`).join('')}`,
  'Registrar sustituto',()=>{
   const ch=[...document.querySelectorAll('.sbSel')].filter(s=>s.value).map(s=>[+s.dataset.i,...s.value.split('|')]);if(!ch.length)return;
   o.lin=o.lin||{};
   ch.forEach(([i,f,g])=>{const antes=itemTxt(o.it[i]);o.it[i]=[f,g,o.it[i][2]];o.lin[i]='sust';
    hpush(o,`Sustituto: ${antes} → ${itemTxt(o.it[i])} · acordado con cliente`)});
   o.st='Modificado';delete o.falta;saveOrders();
   delete cfs.v[o.id];toast(`Sustituto registrado en #${o.id}`);confirmar();
  });
 const ok=$('mdOk'),sync=()=>{const v2=[...document.querySelectorAll('.sbSel')].some(s=>s.value);ok.disabled=!v2;ok.style.opacity=v2?'':'.5'};
 document.querySelectorAll('.sbSel').forEach(s=>s.onchange=sync);sync();
}
// =====================================================================
// ASIGNAR RUTAS (CU-10 · RF-09 · RN-09 · RN-10) · solo rol asis
// RN-10: no se crean ni optimizan rutas. Cada pedido trae la ruta de su cliente (rutaDe); aquí solo se reasigna.
// RF-09: la hoja de ruta solo tomará los pedidos 'Confirmado'.
// RN-09: después del corte se puede cambiar chofer y mover pedidos, marcados "Cambio post-corte · irá en adenda".
// =====================================================================
// Total de pedidos: cajas/bandejas, kg y unidades de piña por separado (cantidad confirmada o pedida, medida()).
function ruTot(L){let n=0,kg=0,u=0;L.forEach(o=>{const c=cfDe(o);o.it.forEach(([f,g],i)=>{n+=c[i];const m=medida(f,g,c[i]).valor;if(f==='pina')u+=m;else kg+=m})});return {n,kg,u}}

function rutas(){
 if(!rs)rs={fecha:tomorrow(getToday()),err:null};
 const f=rs.fecha,dia=O.filter(o=>o.fecha===f&&activo(o)),asig=getAsig(f),pc=postCorte(f),err=rs.err;rs.err=null;
 const usado={};Object.entries(asig).forEach(([r,c])=>usado[c]=r);
 const conCh=RUTAS.filter(r=>asig[r.id]).length,nConf=dia.filter(o=>o.st==='Confirmado').length,nPend=dia.length-nConf;
 const sinCh=RUTAS.filter(r=>!asig[r.id]&&dia.some(o=>o.ru===r.id)),fmt=x=>x.toLocaleString('es-CL');
 $('view').innerHTML=`<div class="rupg">
 <div class="head"><div><h1>Asignar rutas</h1><p>Despacho ${esc(diaCorto(f))} · ${conCh} rutas con chofer · ${nPend} pedidos sin confirmar</p></div></div>
 <div class="filters" id="ruDays">${DIAS.map(d=>`<button type="button" class="chip" data-d="${esc(d.iso)}" aria-pressed="${d.iso===f}">${esc(d.label)}</button>`).join('')}</div>
 <div class="stats">
  <div class="stat"><b>${conCh}</b><span>Rutas con chofer</span></div>
  <div class="stat"><b style="${RUTAS.length-conCh?'color:var(--red)':''}">${RUTAS.length-conCh}</b><span>Rutas sin chofer</span></div>
  <div class="stat"><b>${nConf}</b><span>Pedidos confirmados</span></div>
  <div class="stat"><b>${nPend}</b><span>Pedidos por confirmar</span></div>
 </div>
 ${sinCh.length?`<p class="flag blk" style="margin:0 0 12px">${sinCh.length} ${sinCh.length===1?'ruta':'rutas'} sin chofer: no podrán generar hoja de ruta (${esc(sinCh.map(r=>r.id).join(', '))}).</p>`:''}
 ${pc?`<p class="flag t blk" style="margin:0 0 12px">Pasado el corte (16:30): cada cambio se marca “${esc(PC_TXT)}”.</p>`:''}
 <div class="rgrid">${RUTAS.map(r=>{const L=dia.filter(o=>o.ru===r.id).sort((a,b)=>a.id-b.id),t=ruTot(L);return `<section class="rcard" data-r="${esc(r.id)}">
 <div class="rinfo">
  <h3>${esc(r.id)} · ${esc(r.zona)}</h3>
  <label class="f">Chofer<select class="rCh"><option value="">Sin chofer</option>${CHOFERES.map(c=>{const en=usado[c.id],dis=en&&en!==r.id;return `<option value="${esc(c.id)}" ${asig[r.id]===c.id?'selected':''} ${dis?'disabled':''}>${esc(`${c.nombre} · ${c.tipo} · ${c.patente}${dis?` (en ${en})`:''}`)}</option>`}).join('')}</select></label>
  ${err&&err.ruta===r.id?`<p class="flag blk">${esc(err.msg)}</p>`:''}
  ${L.some(o=>o.postCorte)?`<p class="flag t blk">${esc(PC_TXT)}</p>`:''}
  <p class="note">${L.length} ${L.length===1?'pedido':'pedidos'} · ${fmt(t.n)} cajas/bandejas${t.kg?` · ${fmt(t.kg)} kg`:''}${t.u?` · ${fmt(t.u)} u piña`:''}</p>
 </div>
 <div class="rpeds">${L.length?`<ul class="rlist">${L.map(o=>`<li class="${o.st==='Confirmado'?'':'rpend'}"><span class="rtx"><b>#${o.id}</b> · ${esc(o.cli)}<small>${fmt(cfDe(o).reduce((a,b)=>a+b,0))} cajas/bandejas${o.st==='Confirmado'?'':' · Aún no confirmado'}${o.postCorte?' · '+esc(PC_TXT):''}</small></span><div class="rpie"><span class="st" style="color:${ST[o.st]}">${esc(o.st)}</span><button type="button" class="chip rMv" data-id="${o.id}">Mover</button></div></li>`).join('')}</ul>`:'<p class="note">Sin pedidos para este día.</p>'}</div>
 </section>`}).join('')}</div></div>`;
 $('ruDays').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{rs.fecha=b.dataset.d;rutas()});
 $('view').querySelectorAll('.rCh').forEach(s=>s.onchange=e=>onChofer(e.target.closest('.rcard').dataset.r,e.target.value));
 $('view').querySelectorAll('.rMv').forEach(b=>b.onclick=()=>onMover(+b.dataset.id));
}

// Asignar chofer: un chofer no puede estar en dos rutas el mismo día (error y no se guarda).
// El cambio queda en el historial de cada pedido de la ruta; post-corte se marca (RN-09).
function onChofer(ruta,chId){
 const f=rs.fecha,r=setChofer(f,ruta,chId);
 if(!r.ok){rs.err={ruta,msg:r.error};rutas();return}
 const nom=id=>(CHOFERES.find(c=>c.id===id)||{nombre:'sin chofer'}).nombre,pc=postCorte(f);
 O.filter(o=>o.fecha===f&&o.ru===ruta&&activo(o)).forEach(o=>{if(pc)o.postCorte=1;hpush(o,`Chofer ${ruta}: ${nom(r.antes)} → ${nom(chId)}${pc?' · '+PC_TXT:''}`)});
 saveOrders();toast(chId?`${nom(chId)} asignado a ${ruta}`:`${ruta} queda sin chofer`);rutas();
}

// Mover pedido a otra ruta: ruta destino + motivo obligatorio (moverPedido deja el historial).
function onMover(id){
 const o=O.find(x=>x.id===id);if(!o||o.st==='Despachado')return;
 openModal(`Mover pedido #${o.id}`,`<p class="note" style="margin-top:0">${esc(o.cli)} · ahora en ${esc(o.ru)}</p>
  <label class="f">Ruta destino<select id="mvRu">${RUTAS.filter(r=>r.id!==o.ru).map(r=>`<option value="${esc(r.id)}">${esc(r.id+' · '+r.zona)}</option>`).join('')}</select></label>
  <label class="f">Motivo <span style="color:var(--red)">*</span><input id="mvMot" placeholder="Por qué se mueve el pedido"></label>
  ${postCorte(o.fecha)?`<p class="flag t blk">Pasado el corte: se marcará “${esc(PC_TXT)}”.</p>`:''}`,
  'Mover',()=>{const r=moverPedido(o.id,$('mvRu').value,ROLES[S.role].person,$('mvMot').value);
   if(!r.ok){toast(r.error);return}
   saveOrders();toast(`Pedido #${o.id} movido a ${o.ru}`);rutas()});
 const ok=$('mdOk'),sync=()=>{const v=!!$('mvMot').value.trim();ok.disabled=!v;ok.style.opacity=v?'':'.5'};
 $('mvMot').oninput=sync;sync();$('mvMot').focus();
}

// =====================================================================
// HOJA DE RUTA (CU-11 base · CU-12 adenda · CU-14 despacho · RF-10 · RF-07)
// Ven la pantalla asis y patio; cada acción depende del rol actual (S.role), sin duplicar la pantalla
// (Solemne 2, D2): GENERADOR_BASE (patio: base), EMISOR_ADENDA (asis: adenda), DESPACHADOR (patio: despacho).
// RN-09: la base se genera después del corte y no se modifica; los cambios van por adenda numerada.
// RN-10: aquí no se crean ni modifican rutas. RN-03 / RN-08: solo se despacha lo confirmado que está en la hoja.
// =====================================================================
const totTxt=t=>`${t.n.toLocaleString('es-CL')} cajas/bandejas${t.kg?` · ${t.kg.toLocaleString('es-CL')} kg`:''}${t.u?` · ${t.u.toLocaleString('es-CL')} u piña`:''}`;
// ¿Se muestra el botón Despachado de este pedido en esta ruta? (rol + regla de hoja.js)
const hjPuede=(o,r,vig)=>S.role===DESPACHADOR&&despachable(o)&&vig[o.id]&&vig[o.id].ruta===r;
// Botón "Deshacer" de un despacho: solo el despachador, el mismo día del despacho.
const hjUndo=o=>S.role===DESPACHADOR&&o&&o.st==='Despachado'&&o.fecha===getToday()?` <button type="button" class="chip hjUndo" data-id="${o.id}">Deshacer</button>`:'';

function hoja(){
 if(!hs)hs={fecha:tomorrow(getToday()),sel:null};
 const f=hs.fecha,H=getHoja(f),vig=vigente(f),prev=H?null:armarHoja(f),pend=pendientes(f),camb=H?cambiosPendientes(f):[];
 const enRuta=r=>H?Object.values(vig).filter(v=>v.ruta===r).length:(prev[r]?prev[r].pedidos.length:0);
 const adRuta=r=>H?H.adendas.filter(a=>a.cambios.some(c=>c.ruta===r||c.de===r)).length:0;
 const nPed=RUTAS.reduce((a,r)=>a+enRuta(r.id),0),nRu=RUTAS.filter(r=>enRuta(r.id)).length;
 if(!hs.sel)hs.sel=(RUTAS.find(r=>enRuta(r.id))||RUTAS[0]).id;
 $('view').innerHTML=`<div class="hjpg">
 <div class="head"><div><h1>Hoja de ruta</h1><p>Despacho ${esc(diaCorto(f))} · ${nRu} rutas · ${nPed} pedidos confirmados</p></div></div>
 <div class="filters" id="hjDays">${DIAS.map(d=>`<button type="button" class="chip" data-d="${esc(d.iso)}" aria-pressed="${d.iso===f}">${esc(d.label)}</button>`).join('')}</div>
 <div class="hjbar"><span>${H?`Versión base generada ${esc(H.base.hr)} por ${esc(H.base.autor)} · ${H.adendas.length} ${H.adendas.length===1?'adenda':'adendas'}`:'Sin versión base'}</span>
  ${!H&&S.role===GENERADOR_BASE?`${pastCutoff()?'':'<span class="note">Disponible desde las 16:31</span>'}<button type="button" class="btn" id="hjBase" ${pastCutoff()?'':'disabled style="opacity:.5"'}>Generar versión base</button>`:''}
  ${!H&&S.role!==GENERADOR_BASE?'<span class="note">La versión base la genera el jefe de patio al corte</span>':''}
  <button type="button" class="chip" id="hjPrint">Imprimir / PDF</button></div>
 ${pend.length?`<div class="flag t blk hjpend"><b>${pend.length} ${pend.length===1?'pedido no entra':'pedidos no entran'} en la versión base</b><br>${pend.map(x=>`#${x.o.id} ${esc(x.o.cli)} · ${esc(x.motivo)}`).join('<br>')}</div>`:''}
 <div class="hjwrap">
  <nav class="hjlist" id="hjList" aria-label="Rutas">${RUTAS.map(r=>{const ch=choferDe(f,r.id),n=enRuta(r.id),a=adRuta(r.id);
   return `<button type="button" class="hjru ${ch?'':'sin'}" data-r="${esc(r.id)}" aria-current="${r.id===hs.sel}"><b>${esc(r.id)}</b> · ${esc(r.zona)}<small>${esc(ch?ch.nombre:'Sin chofer')} · ${n} ${n===1?'pedido':'pedidos'} · ${a} ${a===1?'adenda':'adendas'}</small></button>`}).join('')}</nav>
  <article class="hjdoc" id="hjDoc">${hjDocHTML(f,H,hs.sel,prev,vig)}</article>
  <aside class="hjside">
   <h3>Cambios después del corte</h3>
   ${H?(camb.length?`<ul class="hist">${camb.map(c=>`<li><time>${esc(c.ruta)}</time><span>${esc(c.texto)}</span></li>`).join('')}</ul>`:'<p class="note">Sin cambios pendientes.</p>'):'<p class="note">Se calculan después de generar la versión base.</p>'}
   ${H&&S.role===EMISOR_ADENDA?`<button type="button" class="btn" id="hjAd" ${camb.length?'':'disabled style="opacity:.5"'}>Emitir adenda N°${H.adendas.length+1}</button>`:''}
   ${H&&S.role!==EMISOR_ADENDA&&camb.length?'<p class="note">La adenda la emite el asistente.</p>':''}
   <h3>Historial de versiones</h3>
   ${H?`<ul class="hist"><li><time>${esc(H.base.hr)}</time><span>Versión base <span class="note">· ${esc(H.base.autor)}</span></span></li>${H.adendas.map(a=>`<li><time>${esc(a.hr)}</time><span>Adenda N°${a.n} · ${a.cambios.length} ${a.cambios.length===1?'cambio':'cambios'} <span class="note">· ${esc(a.autor)}</span></span></li>`).join('')}</ul>`:'<p class="note">Aún no hay versiones.</p>'}
  </aside>
 </div></div>`;
 $('hjDays').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{hs.fecha=b.dataset.d;hs.sel=null;hoja()});
 $('hjList').querySelectorAll('.hjru').forEach(b=>b.onclick=()=>{hs.sel=b.dataset.r;hoja();if(matchMedia('(max-width:760px)').matches)$('hjDoc').scrollIntoView({block:'start'})});
 $('hjPrint').onclick=()=>window.print();
 if($('hjBase'))$('hjBase').onclick=onGenerarBase;
 if($('hjAd'))$('hjAd').onclick=onAdenda;
 if($('hjDespAll'))$('hjDespAll').onclick=onDespacharRuta;
 $('hjDoc').querySelectorAll('.hjDesp').forEach(b=>b.onclick=()=>onDespachar(+b.dataset.id));
 $('hjDoc').querySelectorAll('.hjUndo').forEach(b=>b.onclick=()=>onDeshacer(+b.dataset.id));
}

// "Hoja" de una ruta con aspecto de documento: vista previa (sin base) o snapshot de la base + adendas.
function hjDocHTML(f,H,r,prev,vig){
 const ru=RUTAS.find(x=>x.id===r),hb=H?(H.base.rutas[r]||{chofer:null,pedidos:[]}):(prev[r]||{chofer:null,pedidos:[]});
 const ch=hb.chofer||choferDe(f,r),t=ruTot(hb.pedidos);
 const ads=H?H.adendas.map(a=>({...a,cambios:a.cambios.filter(c=>c.ruta===r||c.de===r)})).filter(a=>a.cambios.length):[];
 const nDesp=O.filter(o=>hjPuede(o,r,vig)).length;
 const row=p=>{const o=O.find(x=>x.id===p.id),st=o?o.st:p.st;return `<tr>
  <td class="id" data-l="#">#${p.id}</td>
  <td class="wide" data-l="Cliente"><b>${esc(p.cli)}</b></td>
  <td class="prod wide" data-l="Productos">${p.it.map(i=>esc(prod(i[0],i[1]))).join('<br>')}</td>
  <td class="num" data-l="Cant. confirmada">${p.it.map((i,k)=>`${p.cf[k]} ${esc(unidad(i[0],i[1],p.cf[k]))}`).join('<br>')}</td>
  <td data-l="Estado"><span class="st" style="color:${ST[st]}">${esc(st)}</span></td>
  <td class="r" data-l="Despacho">${hjPuede(o,r,vig)?`<button type="button" class="chip hjDesp" data-id="${p.id}">Despachado</button>`:st==='Despachado'?`<span class="note">Despachado</span>${hjUndo(o)}`:'—'}</td></tr>`};
 return `<div class="hjdhead"><div>
  <span class="note">${H?`Versión base · ${esc(H.base.hr)} · ${esc(H.base.autor)}`:`Vista previa${pastCutoff()?'':' · Disponible desde las 16:31'}`}</span>
  <h2>${esc(r)} · ${esc(ru.zona)}</h2>
  <p>${ch?`Chofer: ${esc(ch.nombre)} · ${esc(ch.patente)} (${esc(ch.tipo)})`:'<span style="color:var(--red)">Sin chofer asignado</span>'} · Salida 07:00 · ${esc(diaCorto(f))}</p>
  <p class="note">${hb.pedidos.length} ${hb.pedidos.length===1?'pedido':'pedidos'} · ${esc(totTxt(t))}</p></div>
  ${H&&S.role===DESPACHADOR&&f===getToday()&&getNowMinutes()>=SALIDA_MIN?`<button type="button" class="btn" id="hjDespAll" ${nDesp?'':'disabled style="opacity:.5"'}>Despachar ruta completa</button>`:''}</div>
 <div class="scroll"><table class="stack"><thead><tr><th>#</th><th>Cliente</th><th>Productos</th><th class="num">Cant. confirmada</th><th>Estado</th><th>Despacho</th></tr></thead>
 <tbody>${hb.pedidos.length?hb.pedidos.map(row).join(''):`<tr><td colspan="6" class="empty">${ch?'Sin pedidos confirmados en esta ruta.':'Ruta sin chofer: no genera hoja de ruta.'}</td></tr>`}</tbody></table></div>
 ${H?`<h3>Adendas de esta ruta</h3>${ads.length?ads.map(a=>`<div class="hjad"><b>Adenda N°${a.n}</b> <span class="note">${esc(a.hr)} · ${esc(a.autor)}</span><ul>${a.cambios.map(c=>{const o=O.find(x=>x.id===c.id);
   const nueva=(c.tipo==='alta'||c.tipo==='mov')&&c.ruta===r;
   return `<li>${esc(c.texto)}${nueva&&hjPuede(o,r,vig)?` <button type="button" class="chip hjDesp" data-id="${c.id}">Despachado</button>`:nueva&&o&&o.st==='Despachado'?hjUndo(o):''}</li>`}).join('')}</ul></div>`).join(''):'<p class="note">Sin adendas para esta ruta.</p>'}`:''}`;
}

// CU-11: generar la versión base (modal con resumen por ruta).
function onGenerarBase(){
 const f=hs.fecha;if(!pastCutoff()||getHoja(f))return;
 const R=armarHoja(f),p=pendientes(f);
 openModal(`Generar versión base · ${diaCorto(f)}`,
  `${Object.keys(R).length?`<table class="difftbl"><thead><tr><th>Ruta</th><th>Chofer</th><th>Pedidos</th><th>Total</th></tr></thead><tbody>${Object.entries(R).map(([r,x])=>`<tr><td>${esc(r)}</td><td>${esc(x.chofer.nombre)}</td><td>${x.pedidos.length}</td><td>${esc(totTxt(ruTot(x.pedidos)))}</td></tr>`).join('')}</tbody></table>`:'<p>No hay pedidos confirmados en rutas con chofer para este día.</p>'}
   ${p.length?`<p class="flag t blk">${p.length} ${p.length===1?'pedido no entra':'pedidos no entran'} (sin confirmar o ruta sin chofer).</p>`:''}
   <p class="note">La versión base no se modifica después: los cambios entran por adenda numerada.</p>`,
  'Generar versión base',()=>{const r=generarBase(f,ROLES[S.role].person);if(!r.ok){toast(r.error);return}
   saveOrders();toast('Versión base generada');hoja()});
}

// CU-12: emitir adenda numerada con los cambios pendientes.
function onAdenda(){
 const f=hs.fecha,H=getHoja(f),C=cambiosPendientes(f);if(!H||!C.length)return;
 openModal(`Emitir adenda N°${H.adendas.length+1} · ${diaCorto(f)}`,
  `<ul class="hist">${C.map(c=>`<li><time>${esc(c.ruta)}</time><span>${esc(c.texto)}</span></li>`).join('')}</ul>
   <p class="note">La versión base no cambia: la adenda se agrega a la hoja de cada ruta afectada.</p>`,
  'Emitir adenda',()=>{const r=emitirAdenda(f,ROLES[S.role].person);if(!r.ok){toast(r.error);return}
   saveOrders();toast(`Adenda N°${r.n} emitida`);hoja()});
}

// CU-14: despachar un pedido (modal de confirmación).
function onDespachar(id){
 const o=O.find(x=>x.id===id);if(!o||!despachable(o))return;
 openModal(`Despachar pedido #${o.id}`,`<p style="margin-top:0">${esc(o.cli)} · ${esc(o.ru)}</p><p class="note">Queda registrado como Despachado a las ${esc(getNow())}.</p>`,
  'Despachado',()=>{const r=despachar(o.id,ROLES[S.role].person);if(!r.ok){toast(r.error);return}
   saveOrders();toast(`Pedido #${o.id} despachado`);hoja()});
}

// Deshacer un despacho marcado por error (mismo día, con motivo): vuelve a 'Confirmado'.
function onDeshacer(id){
 const o=O.find(x=>x.id===id);if(!o||o.st!=='Despachado')return;
 openMotivo(`Deshacer despacho · pedido #${o.id}`,`<p style="margin-top:0">${esc(o.cli)} · ${esc(o.ru)}</p><p class="note">El pedido vuelve a “Confirmado” y se puede despachar de nuevo.</p>`,
  'Deshacer despacho',m=>{const r=deshacerDespacho(o.id,ROLES[S.role].person,m);if(!r.ok){toast(r.error);return}
   saveOrders();toast(`Despacho de #${o.id} deshecho`);hoja()});
}

// CU-14: despachar todos los confirmados de la ruta seleccionada (un solo modal).
function onDespacharRuta(){
 const r=hs.sel,vig=vigente(hs.fecha),L=O.filter(o=>hjPuede(o,r,vig)).sort((a,b)=>a.id-b.id);if(!L.length)return;
 openModal(`Despachar ${r} completa`,`<p style="margin-top:0">Se marcarán como Despachado ${L.length} ${L.length===1?'pedido':'pedidos'}: ${esc(L.map(o=>'#'+o.id).join(', '))}.</p><p class="note">Hora de registro: ${esc(getNow())}.</p>`,
  'Despachar ruta',()=>{L.forEach(o=>despachar(o.id,ROLES[S.role].person));saveOrders();
   toast(`${r}: ${L.length} ${L.length===1?'pedido despachado':'pedidos despachados'}`);hoja()});
}

// =====================================================================
// MODAL genérico
// =====================================================================
function openModal(title,bodyHTML,okLabel,onOk){
 let m=$('modal');
 if(!m){m=document.createElement('div');m.id='modal';m.className='scrim';document.body.appendChild(m)}
 m.innerHTML=`<div class="dialog" role="dialog" aria-modal="true"><h2>${esc(title)}</h2>${bodyHTML}
  <div class="formbtns"><button class="btn" id="mdOk">${esc(okLabel)}</button><button class="chip" id="mdBack">Volver</button></div></div>`;
 m.hidden=false;
 $('mdBack').onclick=closeModal;
 $('mdOk').onclick=()=>{closeModal();onOk()};
 m.onclick=e=>{if(e.target===m)closeModal()};
}
function closeModal(){const m=$('modal');if(m)m.hidden=true}
// Modal con mensaje obligatorio (textarea): el botón queda deshabilitado hasta escribirlo; onOk recibe el texto.
function openMensaje(title,bodyHTML,label,ph,okLabel,onOk){
 openModal(title,`${bodyHTML}<label class="f">${esc(label)} <span class="req">*</span><textarea id="msTxt" rows="3" placeholder="${esc(ph)}"></textarea></label>`,
  okLabel,()=>{const m=$('msTxt').value.trim();if(m)onOk(m)});
 const ok=$('mdOk'),sync=()=>{const v=!!$('msTxt').value.trim();ok.disabled=!v;ok.style.opacity=v?'':'.5'};
 $('msTxt').oninput=sync;sync();$('msTxt').focus();
}
// Modal con motivo obligatorio: el botón queda deshabilitado hasta escribirlo; onOk recibe el motivo.
function openMotivo(title,bodyHTML,okLabel,onOk){
 openModal(title,`${bodyHTML}<label class="f">Motivo <span style="color:var(--red)">*</span><input id="mtMot" placeholder="Por qué se hace el cambio"></label>`,
  okLabel,()=>{const m=$('mtMot').value.trim();if(m)onOk(m)});
 const ok=$('mdOk'),sync=()=>{const v=!!$('mtMot').value.trim();ok.disabled=!v;ok.style.opacity=v?'':'.5'};
 $('mtMot').oninput=sync;sync();$('mtMot').focus();
}

// =====================================================================
// AVISO (toast) + SELECTOR DE HORA DEL MODO DEMO
// =====================================================================
function toast(msg){
 let t=$('toast');
 if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}
 t.textContent=msg;t.hidden=false;clearTimeout(toast._t);
 toast._t=setTimeout(()=>{t.hidden=true},3200);
}

// Simulación de ingreso por portal (CU-01 → CU-03): importa los 6 pedidos de SIM_PORTAL (3 mañana, 3 pasado)
// con la hora de la demo y una OC aleatoria de 10 dígitos (o la fijada en `oc`). Los duplicados (RN-11 o misma
// OC) NO se guardan: se cuentan aparte. Si se simula después del corte, los de mañana quedan "Tardío · adenda".
// Se puede hacer una vez (hasta Reiniciar datos). Devuelve {n, m} (importados, duplicados) o null si ya se hizo.
function simularPortal(){
 if(O.some(o=>o.sim))return null;
 const hr=getNow(),oc10=()=>String(Math.floor(1e9+Math.random()*9e9));let n=0,m=0;
 SIM_PORTAL.forEach(s=>{const oc=s.oc||oc10(),it=s.it.map(i=>[...i]),d={id:null,cli:s.cli,fecha:s.fecha,oc,it};
  if(findDuplicate(d)){m++;return}
  const id=nextId(),o={id,cli:s.cli,ch:'portal',oc,hr,fecha:s.fecha,st:'Recibido',ru:rutaDe(s.cli),it,sim:1,
   raw:`Archivo: portal_OC_${oc}.xlsx (formato ${s.fmt})\nN° OC: ${oc}\n${it.map(([f,g,q])=>`${prod(f,g)} · ${q} ${unidad(f,g,q)}`).join('\n')}`};
  if(isLate(d))o.late=1;
  HIST[id]=o._hist=[[hr,`Importado desde portal (formato ${s.fmt})`,'Sistema']];
  O.push(o);n++});
 saveOrders();return {n,m};
}

// Barra de simulación de hora: visible solo dentro de la app (después del login).
// Se crea al entrar por primera vez; al salir se oculta y al volver a entrar se muestra.
function mountDemoClock(){
 if($('democlock')){$('democlock').hidden=false;return}
 const bar=document.createElement('div');bar.id='democlock';bar.className='democlock';
 bar.innerHTML=`<span>Modo demo · día y hora simulados</span>
  <select id="dcDay" aria-label="Día simulado">${DIAS.map(d=>`<option value="${d.iso}" ${d.iso===getToday()?'selected':''}>${esc(DIA_NOM[d.iso])}</option>`).join('')}</select>
  <input id="dcTime" type="time" value="${getNow()}">
  <span class="note" id="dcState"></span>
  <button class="chip" id="dcPortal" style="margin-left:auto">Simulación ingreso portal</button>
  <button class="chip" id="dcReset">Reiniciar datos</button>`;
 document.body.appendChild(bar);
 const refresh=()=>{$('dcState').textContent=pastCutoff()?'pasado el corte (16:30)':'antes del corte (16:30)';};
 $('dcTime').onchange=e=>{setNow(e.target.value);refresh();if(!$('app').hidden)route()};
 $('dcDay').onchange=e=>{setToday(e.target.value);refresh();if(!$('app').hidden)route()};
 const portalBtn=()=>{const y=O.some(o=>o.sim);$('dcPortal').disabled=y;$('dcPortal').style.opacity=y?'.5':'';$('dcPortal').title=y?'Ya se simuló el ingreso (Reiniciar datos para repetir)':''};
 $('dcPortal').onclick=()=>{const r=simularPortal();if(!r)return;portalBtn();const pl=(k,a,b)=>`${k} ${k===1?a:b}`;
  toast(pl(r.n,'pedido importado','pedidos importados')+(r.m?' · '+pl(r.m,'duplicado no se guardó','duplicados no se guardaron'):''));if(!$('app').hidden)route()};
 portalBtn();
 $('dcReset').onclick=()=>{try{localStorage.removeItem(LS_KEY)}catch(e){}resetStock();resetAsig();resetHojas();location.reload()};
 refresh();
}

// =====================================================================
// ARRANQUE
// =====================================================================
drawRoles();
