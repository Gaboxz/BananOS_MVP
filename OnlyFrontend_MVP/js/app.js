// =====================================================================
// LOGICA DE LA INTERFAZ
// Importa los datos de ejemplo desde data.js y el reloj desde src/api/clock.js
// =====================================================================
import { ROLES, SCREENS, CH, ST, FAM, CLI, O, HIST, prod, unidad, medida, rutaDe } from './data.js';
import { DEMO_HOY, DEMO_MANANA, DEMO_PASADO, getToday, getNow, pastCutoff, setNow, tomorrow } from '../src/api/clock.js';

// --- Estado de la interfaz -------------------------------------------
let S={role:'asis',f:{ch:'todos',st:'todos',q:'',flag:''},fecha:DEMO_MANANA};
try{const r=localStorage.getItem('bn_role');if(r&&ROLES[r])S.role=r}catch(e){}

// Borrador del formulario de pedido (null = no estamos editando/creando).
let draft=null;

const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tot=o=>o.it.reduce((a,b)=>a+b[2],0);
const kg=n=>(n*18).toLocaleString('es-CL');

// Días del demo y su etiqueta.
const DIAS=[
 {iso:DEMO_HOY,label:'Hoy · lunes 30-11'},
 {iso:DEMO_MANANA,label:'Mañana · martes 01-12'},
 {iso:DEMO_PASADO,label:'Pasado · miércoles 02-12'}];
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
function drawRoles(){$('roles').innerHTML=Object.entries(ROLES).map(([k,r])=>`<button type="button" class="role" data-r="${k}" aria-pressed="${S.role===k}"><span class="ic">${r.ic}</span><b>${r.name}</b><small>${r.desc}</small></button>`).join('');$('lgUser').value=ROLES[S.role].user}
$('roles').addEventListener('click',e=>{const b=e.target.closest('.role');if(!b)return;S.role=b.dataset.r;drawRoles()});
$('lgForm').addEventListener('submit',e=>{e.preventDefault();try{localStorage.setItem('bn_role',S.role)}catch(x){}enter()});
$('logout').onclick=()=>{$('app').hidden=true;$('login').hidden=false;location.hash=''};
function enter(){$('login').hidden=true;$('app').hidden=false;$('whoName').textContent=ROLES[S.role].person+' · '+ROLES[S.role].name;if(!location.hash||!SCREENS.some(s=>'#'+s.id===location.hash))location.hash='bandeja';else route()}

// =====================================================================
// RUTEO
// =====================================================================
function route(){const id=location.hash.slice(1)||'bandeja';const my=SCREENS.filter(s=>s.roles.includes(S.role));
 $('tabs').innerHTML=my.map(s=>`<a href="#${s.id}" class="${s.ready?'':'off'}" ${s.id===id?'aria-current="page"':''}>${s.label}</a>`).join('');
 const sc=SCREENS.find(s=>s.id===id);
 if(!sc||!sc.roles.includes(S.role)){$('view').innerHTML=`<div class="soon"><b>Sin acceso</b>Esta pantalla no corresponde al rol ${esc(ROLES[S.role].name)}.</div>`;return}
 if(sc.id==='bandeja'){draft=null;bandeja();}
 else if(sc.id==='nuevo'){orderForm(draft&&draft.id?draft.id:null);}
 else $('view').innerHTML=`<div class="head"><div><h1>${sc.label}</h1><p>${sc.cu}</p></div></div><div class="soon"><b>Próximo paso del demo</b>Esta pantalla se construye en la siguiente iteración.</div>`;
}
addEventListener('hashchange',()=>{if(!$('app').hidden)route()});

// =====================================================================
// BANDEJA
// =====================================================================
function bandeja(){
 const dia=S.fecha;
 const list=O.filter(o=>o.fecha===dia);
 // total por (familia,grado) presentes en el día, con su unidad (caja/bandeja)
 const sum={};list.forEach(o=>o.it.forEach(([f,g,n])=>{const k=f+'|'+g;sum[k]=(sum[k]||0)+n}));
 const prodStats=Object.keys(sum).map(k=>{const[f,g]=k.split('|');const c=sum[k];return[prod(f,g),c,unidad(f,g,c)]});
 const totCant=list.reduce((a,o)=>a+tot(o),0);
 const now=getNow();
 $('view').innerHTML=`
 <div class="head"><div><h1>Bandeja de pedidos</h1><p>Entrega ${esc(fechaLabel(dia))} · ${list.length} pedidos · ${totCant} cajas/bandejas</p></div>
 <div class="daynav" id="daynav">${DIAS.map(d=>`<button class="chip" data-d="${d.iso}" aria-pressed="${d.iso===dia}">${esc(d.label)}</button>`).join('')}</div></div>

 <div class="stats">
  ${prodStats.length?prodStats.map(([n,c,u])=>`<div class="stat"><b>${c}</b><span>${esc(n)} (${esc(u)})</span></div>`).join(''):'<div class="stat"><b>0</b><span>Sin pedidos este día</span></div>'}
 </div>
 <div class="filters" id="chips"></div>
 <div class="scroll"><table class="stack"><thead><tr><th>N°</th><th>Cliente</th><th>Canal</th><th>Productos</th><th class="num">Cantidad</th><th>Ruta</th><th>Estado</th></tr></thead><tbody id="rows"></tbody></table></div>
 <p class="note" style="margin-top:10px">Haz clic en un pedido para ver el detalle. Hora simulada: ${now} ${pastCutoff()?'· pasado el corte (16:30)':'· antes del corte (16:30)'}.</p>`;
 $('daynav').querySelectorAll('[data-d]').forEach(b=>b.onclick=()=>{S.fecha=b.dataset.d;bandeja()});
 drawChips();drawRows();
}

// --- Filtros ---------------------------------------------------------
function drawChips(){
 const chs=[['todos','Todos'],['portal','Portal'],['correo','Correo'],['wa','WhatsApp'],['manual','Manual'],['tel','Teléfono']];
 $('chips').innerHTML=chs.map(([k,n])=>`<button class="chip" data-k="${k}" aria-pressed="${S.f.ch===k}">${n}</button>`).join('')+
 `<select id="fSt" aria-label="Estado"><option value="todos">Todos los estados</option>${Object.keys(ST).map(s=>`<option ${S.f.st===s?'selected':''}>${s}</option>`).join('')}</select>`+
 `<input id="fQ" type="search" placeholder="Buscar cliente o N°" value="${esc(S.f.q)}">`+(S.f.flag?`<button class="chip" aria-pressed="true" id="fFlag">${S.f.flag==='dup'?'Posible duplicado':'Tardíos'} ✕</button>`:'');
 $('chips').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{S.f.ch=b.dataset.k;drawChips();drawRows()});
 $('fSt').onchange=e=>{S.f.st=e.target.value;drawRows()};
 $('fQ').oninput=e=>{S.f.q=e.target.value;drawRows()};
 if($('fFlag'))$('fFlag').onclick=()=>{S.f.flag='';drawChips();drawRows()};
}

function drawRows(){
 const q=S.f.q.trim().toLowerCase();
 const L=O.filter(o=>o.fecha===S.fecha&&(S.f.ch==='todos'||o.ch===S.f.ch)&&(S.f.st==='todos'||o.st===S.f.st)&&(!S.f.flag||o[S.f.flag])&&(!q||o.cli.toLowerCase().includes(q)||String(o.id).includes(q)));
 $('rows').innerHTML=L.length?L.map(o=>`<tr data-id="${o.id}">
  <td class="id" data-l="N°">#${o.id}</td>
  <td class="wide" data-l="Cliente" style="order:-1"><b>${esc(o.cli)}</b><br>${o.dup?`<span class="flag">Duplicado de #${o.dup}</span>`:''}${o.late?'<span class="flag t">Tardío · adenda</span>':''}</td>
  <td data-l="Canal"><span class="ch"><i style="background:${CH[o.ch].c}"></i>${CH[o.ch].n}</span> <span class="note">${o.hr}</span></td>
  <td class="prod wide" data-l="Productos">${o.it.map(i=>`${esc(prod(i[0],i[1]))} × ${i[2]} ${esc(unidad(i[0],i[1],i[2]))}`).join('<br>')}</td>
  <td class="num" data-l="Cantidad">${tot(o)}</td>
  <td data-l="Ruta" style="white-space:nowrap">${o.ru}</td>
  <td class="r" data-l="Estado"><span class="st" style="color:${ST[o.st]}">${o.st}</span></td></tr>`).join(''):`<tr><td colspan="7" class="empty">No hay pedidos con estos filtros.</td></tr>`;
 $('rows').querySelectorAll('tr[data-id]').forEach(tr=>tr.onclick=()=>openOrder(+tr.dataset.id));
}

// =====================================================================
// DETALLE DE PEDIDO (drawer) + botón Editar con reglas de corte
// =====================================================================
function openOrder(id){const o=O.find(x=>x.id===id);const h=HIST[id]||[[o.hr,o.ch==='manual'||o.ch==='tel'?'Ingresado manualmente':'Capturado desde '+CH[o.ch].n,'Sistema']];
 // Regla de edición
 let editHTML='';
 if(o.st==='Despachado'){editHTML='';}                 // Despachado: sin botón
 else if(pastCutoff()){editHTML=`<p class="flag t" style="margin-top:12px">Pasado el corte: los cambios se gestionan como adenda.</p>`;}
 else{editHTML=`<button class="btn" id="drEdit" style="margin-top:12px">Editar pedido</button>`;}
 $('drawer').innerHTML=`<button class="x" id="drX" aria-label="Cerrar">×</button>
 <span class="ch"><i style="background:${CH[o.ch].c}"></i>${CH[o.ch].n} · ${o.hr}</span>
 <h2>Pedido #${o.id}</h2><p style="margin:4px 0 0">${esc(o.cli)}</p>
 ${o.dup?`<p class="flag" style="margin-top:10px">Mismo cliente, producto, grado y fecha que #${o.dup} (RN-11). Revisar antes de guardar.</p>`:''}
 ${o.late?`<p class="flag t" style="margin-top:10px">Llegó después del corte de 16:30. Irá en adenda (RN-02).</p>`:''}
 ${o.raw?`<h3>Mensaje original</h3><div class="raw" style="--c:${CH[o.ch].c}">${esc(o.raw)}</div>`:''}
 <h3>Formato estándar</h3>
 <div class="scroll"><table><thead><tr><th>Producto</th><th class="num">Cantidad</th><th class="num">Kg / unidades</th></tr></thead><tbody>${o.it.map(i=>`<tr><td>${esc(prod(i[0],i[1]))}</td><td class="num">${i[2]} ${esc(unidad(i[0],i[1],i[2]))}</td><td class="num">${esc(medida(i[0],i[1],i[2]).txt)}</td></tr>`).join('')}</tbody></table></div>
 <dl class="kv"><dt>Estado</dt><dd style="color:${ST[o.st]}">${o.st}</dd><dt>Ruta</dt><dd>${o.ru}</dd><dt>Entrega</dt><dd>${esc(fechaLabel(o.fecha))}</dd>${o.obs?`<dt>Observación</dt><dd>${esc(o.obs)}</dd>`:''}</dl>
 ${editHTML}
 <h3>Historial</h3><ul class="hist">${h.map(x=>`<li><time>${x[0]}</time><span>${esc(x[1])} <span class="note">· ${esc(x[2])}</span></span></li>`).join('')}</ul>`;
 $('drawer').hidden=false;$('scrim').hidden=false;$('drX').onclick=closeDr;
 if($('drEdit'))$('drEdit').onclick=()=>{closeDr();draft=orderToDraft(o);location.hash='nuevo'};
}
function closeDr(){$('drawer').hidden=true;$('scrim').hidden=true}
$('scrim').onclick=closeDr;addEventListener('keydown',e=>{if(e.key==='Escape'){if(!$('modal')||$('modal').hidden)closeDr()}});

// =====================================================================
// FORMULARIO: INGRESAR / EDITAR PEDIDO (CU-04)
// =====================================================================

// Convierte un pedido existente en borrador editable.
function orderToDraft(o){
 return {id:o.id,cli:o.cli,fecha:o.fecha,ch:o.ch,st:o.st,
  it:o.it.map(i=>[i[0],i[1],i[2]]),obs:o.obs||'',motivo:'',
  _orig:JSON.parse(JSON.stringify({cli:o.cli,fecha:o.fecha,it:o.it,obs:o.obs||''}))};
}
// Grado inicial de una familia (primer grado disponible, o '' si no lleva).
const gradoInicial=fam=>FAM[fam].grados.length?FAM[fam].grados[0][0]:'';
// Borrador vacío para pedido nuevo.
function newDraft(){
 return {id:null,cli:'',fecha:S.fecha===DEMO_HOY?tomorrow(DEMO_HOY):S.fecha,ch:'manual',st:'Recibido',
  it:[['pex',gradoInicial('pex'),'']],obs:'',motivo:'',_orig:null};
}

function orderForm(){
 if(!draft)draft=newDraft();
 const editing=draft.id!=null;
 $('view').innerHTML=`
 <div class="head"><div><h1>${editing?'Editar pedido #'+draft.id:'Ingresar pedido'}</h1><p>CU-04 · ${editing?'edición':'nuevo'}</p></div></div>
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

// Busca duplicado (RN-11): otro pedido, mismo cliente+fecha, que comparta
// al menos un (familia,grado) con el borrador. Devuelve el id o null.
function findDuplicate(d){
 const keys=new Set(validItems(d.it).map(i=>i[0]+'|'+i[1]));
 const dup=O.find(o=>o.id!==d.id&&o.cli===d.cli&&o.fecha===d.fecha&&o.st!=='Despachado'&&o.it.some(i=>keys.has(i[0]+'|'+i[1])));
 return dup?dup.id:null;
}

// ¿Este guardado marca el pedido como tardío? (RN-01/RN-02)
// Nuevo, para "mañana" respecto de hoy, guardado después del corte.
function isLate(d){
 return d.id==null && pastCutoff() && d.fecha===tomorrow(getToday());
}

// Valida el borrador; devuelve {ok, errors[], dupId, late, cajas, ruta}.
function validateDraft(d){
 const errors=[];
 if(!d.cli.trim())errors.push('Falta el cliente.');
 else if(!CLI.some(c=>c.n===d.cli))errors.push('El cliente no está en el catálogo.');
 if(!d.fecha)errors.push('Falta la fecha de entrega.');
 const vi=validItems(d.it);
 if(vi.length===0)errors.push('Agrega al menos un producto con cantidad (entero > 0).');
 if(d.it.some(i=>i[2]!==''&&(!Number.isInteger(i[2])||i[2]<1)))errors.push('La cantidad debe ser un entero mayor que 0.');
 if(d.id!=null&&!d.motivo.trim())errors.push('Al editar, el motivo del cambio es obligatorio.');
 const dupId=findDuplicate(d);
 if(dupId)errors.push('__DUP__');
 const cant=vi.reduce((a,i)=>a+i[2],0);                    // total cajas + bandejas
 const kgTotal=vi.reduce((a,i)=>a+(i[0]==='pina'?0:medida(i[0],i[1],i[2]).valor),0);
 const uniPina=vi.reduce((a,i)=>a+(i[0]==='pina'?medida(i[0],i[1],i[2]).valor:0),0);
 return {ok:errors.length===0,errors,dupId,late:isLate(d),cant,kgTotal,uniPina,ruta:rutaDe(d.cli)};
}

// Sincroniza el DOM con el borrador y pinta el panel de validación.
let lastValid={ok:false};
function syncAndValidate(){
 const v=validateDraft(draft);lastValid=v;
 const dupLink=v.dupId?`<p class="flag" style="margin-top:0">Duplicado (RN-11): mismo cliente, producto, grado y fecha que <a href="#" id="vDup" style="color:#fff;text-decoration:underline">#${v.dupId}</a>. Revisa antes de guardar.</p>`:'';
 const errs=v.errors.filter(e=>e!=='__DUP__');
 $('ofValid').innerHTML=`
  <h3>Validación</h3>
  ${dupLink}
  ${v.late?`<p class="flag t">Tardío (RN-01/02): se guardará marcado “Tardío · adenda”.</p>`:''}
  ${errs.length?`<ul class="vlist">${errs.map(e=>`<li>${esc(e)}</li>`).join('')}</ul>`:`<p class="note" style="color:var(--leaf)">Todo listo para guardar.</p>`}
  <h3>Resumen</h3>
  <dl class="kv">
   <dt>Cliente</dt><dd>${esc(draft.cli||'—')}</dd>
   <dt>Entrega</dt><dd>${esc(fechaLabel(draft.fecha))}</dd>
   <dt>Total</dt><dd>${v.cant} cajas/bandejas</dd>
   <dt>Kg aprox.</dt><dd>${v.kgTotal?v.kgTotal.toLocaleString('es-CL')+' kg':'—'}</dd>
   <dt>Unidades piña</dt><dd>${v.uniPina?v.uniPina.toLocaleString('es-CL')+' u':'—'}</dd>
   <dt>Ruta</dt><dd>${esc(v.ruta||'—')}</dd>
  </dl>`;
 if($('vDup'))$('vDup').onclick=e=>{e.preventDefault();const id=v.dupId;draft=null;location.hash='bandeja';setTimeout(()=>openOrder(id),0)};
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
   ${editing&&d.st==='Confirmado'?`<p class="note">El pedido estaba Confirmado; volverá a “Recibido” para revisión del jefe de patio.</p>`:''}`,
  'Confirmar',()=>commitSave());
}

function commitSave(){
 const d=draft,now=getNow();const editing=d.id!=null;
 const vi=validItems(d.it).map(i=>[i[0],i[1],i[2]]);
 const late=isLate(d);
 if(editing){
  const o=O.find(x=>x.id===d.id);
  const lines=diffLines(d);
  o.cli=d.cli;o.fecha=d.fecha;o.it=vi;o.obs=d.obs;o.ru=rutaDe(d.cli)||o.ru;
  // Confirmado → Recibido al editar antes del corte
  if(o.st==='Confirmado')o.st='Recibido';
  // historial
  const h=HIST[o.id]||(HIST[o.id]=[]);
  lines.forEach(l=>h.unshift([now,`${l[0]}: ${l[1]} → ${l[2]}`,ROLES[S.role].person+(d.motivo?` · ${d.motivo}`:'')]));
  o._hist=HIST[o.id];
  saveOrders();
  draft=null;location.hash='bandeja';setTimeout(()=>{toast(`Pedido #${o.id} actualizado`);openOrder(o.id)},0);
 }else{
  const id=nextId();
  const o={id,cli:d.cli,ch:d.ch,hr:now,fecha:d.fecha,st:'Recibido',ru:rutaDe(d.cli),it:vi,obs:d.obs,raw:`Ingresado por ${ROLES[S.role].person}${d.obs?'\nNota: '+d.obs:''}`};
  if(late)o.late=1;
  const dupId=findDuplicate(d);if(dupId)o.dup=dupId; // informativo (guardar ya estaba bloqueado si hay dup)
  const h=[[now,`Creado (${CH[d.ch].n})`,ROLES[S.role].person]];
  HIST[id]=h;o._hist=h;
  O.push(o);saveOrders();
  S.fecha=d.fecha;draft=null;location.hash='bandeja';setTimeout(()=>{toast(`Pedido #${id} creado`);openOrder(id)},0);
 }
}

function dirty(){
 if(!draft)return false;
 if(draft.id==null)return !!(draft.cli||draft.obs||validItems(draft.it).length);
 const o=draft._orig;
 return o.cli!==draft.cli||o.fecha!==draft.fecha||(o.obs||'')!==(draft.obs||'')||
  JSON.stringify(o.it)!==JSON.stringify(validItems(draft.it))||!!draft.motivo;
}
function onCancel(){
 if(dirty()){
  openModal('Descartar cambios','<p>Hay cambios sin guardar. ¿Salir sin guardar?</p>','Salir sin guardar',()=>{draft=null;location.hash='bandeja'});
 }else{draft=null;location.hash='bandeja'}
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

// =====================================================================
// AVISO (toast) + SELECTOR DE HORA DEL MODO DEMO
// =====================================================================
function toast(msg){
 let t=$('toast');
 if(!t){t=document.createElement('div');t.id='toast';t.className='toast';document.body.appendChild(t)}
 t.textContent=msg;t.hidden=false;clearTimeout(toast._t);
 toast._t=setTimeout(()=>{t.hidden=true},3200);
}

// Barra de simulación de hora: visible solo en modo demo.
function mountDemoClock(){
 if($('democlock'))return;
 const bar=document.createElement('div');bar.id='democlock';bar.className='democlock';
 bar.innerHTML=`<span>Modo demo · hora simulada</span>
  <input id="dcTime" type="time" value="${getNow()}">
  <span class="note" id="dcState"></span>
  <button class="chip" id="dcReset" style="margin-left:auto">Reiniciar datos</button>`;
 document.body.appendChild(bar);
 const refresh=()=>{$('dcState').textContent=pastCutoff()?'pasado el corte (16:30)':'antes del corte (16:30)';};
 $('dcTime').onchange=e=>{setNow(e.target.value);refresh();if(!$('app').hidden)route()};
 $('dcReset').onclick=()=>{try{localStorage.removeItem(LS_KEY)}catch(e){}location.reload()};
 refresh();
}

// =====================================================================
// ARRANQUE
// =====================================================================
drawRoles();
mountDemoClock();
