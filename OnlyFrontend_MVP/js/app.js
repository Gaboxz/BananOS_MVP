// =====================================================================
// LOGICA DE LA INTERFAZ
// Importa los datos de ejemplo desde data.js
// =====================================================================
import { ROLES, SCREENS, CH, ST, P, O, HIST } from './data.js';

let S={role:'asis',f:{ch:'todos',st:'todos',q:'',flag:''}};
try{const r=localStorage.getItem('bn_role');if(r&&ROLES[r])S.role=r}catch(e){}
const $=id=>document.getElementById(id);
const esc=s=>String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const tot=o=>o.it.reduce((a,b)=>a+b[1],0);
const kg=n=>(n*18).toLocaleString('es-CL');
// login
function drawRoles(){$('roles').innerHTML=Object.entries(ROLES).map(([k,r])=>`<button type="button" class="role" data-r="${k}" aria-pressed="${S.role===k}"><span class="ic">${r.ic}</span><b>${r.name}</b><small>${r.desc}</small></button>`).join('');$('lgUser').value=ROLES[S.role].user}
$('roles').addEventListener('click',e=>{const b=e.target.closest('.role');if(!b)return;S.role=b.dataset.r;drawRoles()});
$('lgForm').addEventListener('submit',e=>{e.preventDefault();try{localStorage.setItem('bn_role',S.role)}catch(x){}enter()});
$('logout').onclick=()=>{$('app').hidden=true;$('login').hidden=false;location.hash=''};
function enter(){$('login').hidden=true;$('app').hidden=false;$('whoName').textContent=ROLES[S.role].person+' · '+ROLES[S.role].name;if(!location.hash||!SCREENS.some(s=>'#'+s.id===location.hash))location.hash='bandeja';else route()}
function route(){const id=location.hash.slice(1)||'bandeja';const my=SCREENS.filter(s=>s.roles.includes(S.role));
 $('tabs').innerHTML=my.map(s=>`<a href="#${s.id}" class="${s.ready?'':'off'}" ${s.id===id?'aria-current="page"':''}>${s.label}</a>`).join('');
 const sc=SCREENS.find(s=>s.id===id);
 if(!sc||!sc.roles.includes(S.role)){$('view').innerHTML=`<div class="soon"><b>Sin acceso</b>Esta pantalla no corresponde al rol ${esc(ROLES[S.role].name)}.</div>`;return}
 if(sc.id==='bandeja')bandeja();else $('view').innerHTML=`<div class="head"><div><h1>${sc.label}</h1><p>${sc.cu}</p></div></div><div class="soon"><b>Próximo paso del demo</b>Esta pantalla se construye en la siguiente iteración.</div>`;
}
addEventListener('hashchange',()=>{if(!$('app').hidden)route()});
// bandeja
function bandeja(){
 const tom=O.filter(o=>o.day!=='hoy');
 // total de cajas por producto; solo los que aparecen en algún pedido, en el orden del catálogo P
 const sum={};tom.forEach(o=>o.it.forEach(([k,n])=>sum[k]=(sum[k]||0)+n));
 const prodStats=Object.keys(P).filter(k=>sum[k]).map(k=>[P[k],sum[k]]);
 const now=15*60+56,cut=16*60+30,start=8*60,left=cut-now;
 const pct=Math.max(0,Math.min(100,(now-start)/(cut-start)*100));
 $('view').innerHTML=`
 <div class="head"><div><h1>Bandeja de pedidos</h1><p>Entrega martes 1 de diciembre · ${tom.length} pedidos · ${kg(tom.reduce((a,o)=>a+tot(o),0))} kg</p></div>
 <div class="bar"><i style="width:${pct}%"></i></div></div></div>
 
 <div class="stats">
  ${prodStats.map(([n,c])=>`<div class="stat"><b>${c}</b><span>${esc(n)} (cajas)</span></div>`).join('')}
 </div>
 <div class="filters" id="chips"></div>
 <div class="scroll"><table class="stack"><thead><tr><th>N°</th><th>Cliente</th><th>Canal</th><th>Productos</th><th class="num">Cajas</th><th>Ruta</th><th>Estado</th></tr></thead><tbody id="rows"></tbody></table></div>
 <p class="note" style="margin-top:10px">Haz clic en un pedido para ver el mensaje original y cómo quedó en formato estándar. Hora simulada: 15:56.</p>`;
 drawChips();drawRows();
}

// colocar numeros 


//Filtros
function drawChips(){
 const chs=[['todos','Todos'],['portal','Portal'],['correo','Correo'],['wa','WhatsApp'],['manual','Manual']];
 $('chips').innerHTML=chs.map(([k,n])=>`<button class="chip" data-k="${k}" aria-pressed="${S.f.ch===k}">${n}</button>`).join('')+
 `<select id="fSt" aria-label="Estado"><option value="todos">Todos los estados</option>${Object.keys(ST).map(s=>`<option ${S.f.st===s?'selected':''}>${s}</option>`).join('')}</select>`+
 `<input id="fQ" type="search" placeholder="Buscar cliente o N°" value="${esc(S.f.q)}">`+(S.f.flag?`<button class="chip" aria-pressed="true" id="fFlag">${S.f.flag==='dup'?'Posible duplicado':'Tardíos'} ✕</button>`:'');
 $('chips').querySelectorAll('[data-k]').forEach(b=>b.onclick=()=>{S.f.ch=b.dataset.k;drawChips();drawRows()});
 $('fSt').onchange=e=>{S.f.st=e.target.value;drawRows()};
 $('fQ').oninput=e=>{S.f.q=e.target.value;drawRows()};
 if($('fFlag'))$('fFlag').onclick=()=>{S.f.flag='';drawChips();drawRows()};
}

//funcion que maneja los datos de pedidos

//datos relevantes:
// Numero de orden
// Cliente
// Confirmado 
// Ruta asociada
// Producto/s (mas algun detalle)
// Estado de la Orden
// Cantidad del producto (total o con faltante) o susituto (*Verlos bien*)

function drawRows(){
 const q=S.f.q.trim().toLowerCase();
 const L=O.filter(o=>(S.f.ch==='todos'||o.ch===S.f.ch)&&(S.f.st==='todos'||o.st===S.f.st)&&(!S.f.flag||o[S.f.flag])&&(!q||o.cli.toLowerCase().includes(q)||String(o.id).includes(q)));
 $('rows').innerHTML=L.length?L.map(o=>`<tr data-id="${o.id}">
  <td class="id" data-l="N°">#${o.id}</td>
  <td class="wide" data-l="Cliente" style="order:-1"><b>${esc(o.cli)}</b><br>${o.dup?`<span class="flag">Duplicado de #${o.dup}</span>`:''}${o.late?'<span class="flag t">Tardío · adenda</span>':''}${o.day==='hoy'?'<span class="note">Entrega hoy</span>':''}</td>
  <td data-l="Canal"><span class="ch"><i style="background:${CH[o.ch].c}"></i>${CH[o.ch].n}</span> <span class="note">${o.hr}</span></td>
  <td class="prod wide" data-l="Productos">${o.it.map(i=>P[i[0]]+' × '+i[1]).join('<br>')}</td>
  <td class="num" data-l="Cajas">${tot(o)}</td>
  <td data-l="Ruta" style="white-space:nowrap">${o.ru}</td>
  <td class="r" data-l="Estado"><span class="st" style="color:${ST[o.st]}">${o.st}</span></td></tr>`).join(''):`<tr><td colspan="7" class="empty">No hay pedidos con estos filtros.</td></tr>`;
 $('rows').querySelectorAll('tr[data-id]').forEach(tr=>tr.onclick=()=>openOrder(+tr.dataset.id));
}

// arriba para cambiar le tema de las cantidades de las cajas y productos

function openOrder(id){const o=O.find(x=>x.id===id);const h=HIST[id]||[[o.hr,o.ch==='manual'?'Ingresado manualmente':'Capturado desde '+CH[o.ch].n,'Sistema']];
 $('drawer').innerHTML=`<button class="x" id="drX" aria-label="Cerrar">×</button>
 <span class="ch"><i style="background:${CH[o.ch].c}"></i>${CH[o.ch].n} · ${o.hr}</span>
 <h2>Pedido #${o.id}</h2><p style="margin:4px 0 0">${esc(o.cli)}</p>
 ${o.dup?`<p class="flag" style="margin-top:10px">Mismo cliente, producto, grado y fecha que #${o.dup} (RN-11). Revisar antes de guardar.</p>`:''}
 ${o.late?`<p class="flag t" style="margin-top:10px">Llegó después del corte de 16:30. Irá en adenda (RN-02).</p>`:''}
 <h3>Mensaje original</h3><div class="raw" style="--c:${CH[o.ch].c}">${esc(o.raw)}</div>
 <h3>Formato estándar</h3>
 <div class="scroll"><table><thead><tr><th>Producto</th><th class="num">Cajas</th><th class="num">Kg aprox.</th></tr></thead><tbody>${o.it.map(i=>`<tr><td>${P[i[0]]}</td><td class="num">${i[1]}</td><td class="num">${kg(i[1])}</td></tr>`).join('')}</tbody></table></div>
 <dl class="kv"><dt>Estado</dt><dd style="color:${ST[o.st]}">${o.st}</dd><dt>Ruta</dt><dd>${o.ru}</dd><dt>Entrega</dt><dd>${o.day==='hoy'?'Lunes 30-11':'Martes 01-12'}</dd></dl>
 <h3>Historial</h3><ul class="hist">${h.map(x=>`<li><time>${x[0]}</time><span>${esc(x[1])} <span class="note">· ${esc(x[2])}</span></span></li>`).join('')}</ul>`;
 $('drawer').hidden=false;$('scrim').hidden=false;$('drX').onclick=closeDr;}
function closeDr(){$('drawer').hidden=true;$('scrim').hidden=true}
$('scrim').onclick=closeDr;addEventListener('keydown',e=>{if(e.key==='Escape')closeDr()});
drawRoles();
