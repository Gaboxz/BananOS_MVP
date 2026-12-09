// =====================================================================
// DATOS DE EJEMPLO (sin backend)
// ROLES, SCREENS, CH (canales), ST (estados),
// FAM (productos: grado/calibre, unidad bandeja/caja, kg), CLI (clientes),
// O (pedidos), HIST
// =====================================================================
import { DEMO_HOY, DEMO_MANANA, DEMO_PASADO } from '../src/api/clock.js';

// pass: contraseña de demostración, distinta por usuario. SOLO DEMO: en producción la
// validación va en el backend con contraseñas cifradas, nunca en el código del navegador.
const ROLES={asis:{name:'Asistente comercial',user:'gRojas',pass:'Rojas.2026',person:'Gabriel Rojas',desc:'Revisa importados, ingresa pedidos, asigna rutas y adendas',ic:'📋'},patio:{name:'Jefe de patio',user:'mTorres',pass:'Torres.2026',person:'Marcelo Torres',desc:'Stock diario, confirma pedidos en tablet y registra despacho',ic:'🚚'}};
ROLES.asis.ic='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM8 11h8M8 15h6"/><\/svg>';
ROLES.patio.ic='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 7h11v9H2zM13 10h4l4 3v3h-8z"/><circle cx="6" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/><\/svg>';

const SCREENS=[
 {id:'bandeja',label:'Bandeja',roles:['asis','patio'],ready:true},
 {id:'nuevo',label:'Ingresar pedido',roles:['asis'],cu:'CU-04',ready:true},
 {id:'stock',label:'Stock diario',roles:['patio'],cu:'CU-05',ready:true},
 {id:'confirmar',label:'Confirmar',roles:['patio'],cu:'CU-06, CU-08, CU-13',ready:true},
 {id:'rutas',label:'Asignar rutas',roles:['asis'],cu:'CU-10',ready:true},
 {id:'hoja',label:'Hoja de ruta',roles:['asis','patio'],cu:'CU-11, CU-12, CU-14',ready:true}];

// --- Roles de las acciones de Hoja de ruta (CU-11 / CU-12 / CU-14) ----
// Ambos roles ven la Hoja de ruta; cada acción la hace un solo rol (Solemne 2, D2):
// el jefe de patio genera la base y despacha; el asistente emite las adendas.
const GENERADOR_BASE='patio';   // Generar versión base (CU-11)
const EMISOR_ADENDA='asis';     // Emitir adenda numerada (CU-12)
const DESPACHADOR='patio';      // Marcar Despachado (CU-14)

const CH={portal:{n:'Portal',c:'var(--blue)'},correo:{n:'Correo',c:'var(--amber)'},wa:{n:'WhatsApp',c:'var(--wa)'},manual:{n:'Manual',c:'var(--mut)'},tel:{n:'Teléfono',c:'var(--mut)'}};
const ST={Recibido:'var(--blue)','Con faltante':'var(--red)',Modificado:'var(--amber)',Confirmado:'var(--leaf)',Despachado:'var(--mut)',Anulado:'var(--ink)'};

// --- Catálogo de productos -------------------------------------------
// Un ítem de pedido es [familia, grado, cantidad].
//  - campo: etiqueta del selector visible ('Grado' | 'Calibre' | '').
//  - grados: pares [valor, etiqueta]. Vacío = la familia no lleva grado.
//  - kg: kilos por unidad (0 = no se mide en kg, se usan unidades; ver piña).
// Plátano extra / granel / dedos comparten los mismos grados (2, 3, 4, 5).
const GRADOS_PLAT=[['2','Grado 2'],['3','Grado 3'],['4','Grado 4'],['5','Grado 5']];
const FAM={
 pex:{n:'Plátano extra',campo:'Grado',grados:GRADOS_PLAT,kg:19},
 pgr:{n:'Plátano granel',campo:'Grado',grados:GRADOS_PLAT,kg:22},
 ded:{n:'Dedos',campo:'Grado',grados:GRADOS_PLAT,kg:22},
 pina:{n:'Piña',campo:'Calibre',grados:[['6','Calibre 6'],['7','Calibre 7'],['8','Calibre 8'],['10','Calibre 10'],['12','Calibre 12'],['14','Calibre 14'],['16','Calibre 16']],kg:0},
 barr:{n:'Barraganete',campo:'',grados:[],kg:21}};

// Unidad de medida de un ítem: piña calibre 6/7/8 va en bandejas; el resto en cajas.
function unidad(fam,grado,n){
 const plural=n!==1;
 if(fam==='pina'&&['6','7','8'].includes(String(grado)))return plural?'bandejas':'bandeja';
 return plural?'cajas':'caja';
}

// Etiqueta legible de un (familia, grado): "Plátano extra grado 2", "Piña calibre 6"…
function prod(fam,grado){
 const f=FAM[fam];if(!f)return `${fam} ${grado}`;
 if(!f.grados.length)return f.n;                       // barraganete: sin grado
 if(fam==='pina')return `${f.n} calibre ${grado}`;
 return `${f.n} grado ${grado}`;                       // plátanos y dedos
}

// Peso/medida de una línea. Plátanos/dedos/barraganete → kg (cantidad × kg).
// Piña → unidades físicas (cantidad × calibre). Devuelve {valor, txt}.
function medida(fam,grado,n){
 const f=FAM[fam];if(!f||n==='')return {valor:0,txt:'—'};
 if(fam==='pina'){const u=n*parseInt(grado,10);return {valor:u,txt:u.toLocaleString('es-CL')+' u'}}
 const k=n*f.kg;return {valor:k,txt:k.toLocaleString('es-CL')+' kg'};
}

// --- Catálogo de clientes: nombre + ruta asociada --------------------
// Regla de los datos de ejemplo: un cliente que envía por portal no envía por correo (y viceversa).
const CLI=[
 {id:'c01',n:'SuperAhorro Maipú (local 14)',ru:'Ruta 3'},
 {id:'c02',n:'SuperAhorro Puente Alto (local 22)',ru:'Ruta 5'},
 {id:'c03',n:'CD Mercamax Quilicura',ru:'Ruta 1'},
 {id:'c04',n:'CD Mercamax Lo Aguirre',ru:'Ruta 2'},
 {id:'c05',n:'Frutería Don Luis (La Vega, puesto 23)',ru:'Ruta 7'},
 {id:'c06',n:'Comercial Las Palmas (Lo Valledor)',ru:'Ruta 8'},
 {id:'c07',n:'Supermercado El Trébol (Ñuñoa)',ru:'Ruta 4'},
 {id:'c08',n:'Supermercado El Trébol (La Florida)',ru:'Ruta 5'},
 {id:'c09',n:'Frutas Hnos. Rojas (La Vega)',ru:'Ruta 7'},
 {id:'c10',n:'Minimarket La Esquina (Macul)',ru:'Ruta 6'},
 // clientes que envían por correo
 {id:'c11',n:'Casino Alimentos Norte (Quilicura)',ru:'Ruta 1'},
 {id:'c12',n:'Hotel Plaza Pudahuel (cocina)',ru:'Ruta 2'},
 {id:'c13',n:'Verdulería El Huerto (Maipú)',ru:'Ruta 3'},
 {id:'c14',n:'Almacén Doña Rosa (Recoleta)',ru:'Ruta 7'},
 {id:'c15',n:'Distribuidora Frutícola Sur (Lo Valledor)',ru:'Ruta 8'}];

// Ruta por defecto de un cliente según su nombre (o '' si no está en catálogo).
function rutaDe(nombre){const c=CLI.find(x=>x.n===nombre);return c?c.ru:''}

// --- Catálogo de rutas y choferes (CU-10) ----------------------------
// RN-10: el sistema NO crea ni optimiza rutas; solo se asigna chofer y se reasignan pedidos.
// Los id calzan con o.ru y con CLI[].ru.
const RUTAS=[
 {id:'Ruta 1',zona:'Quilicura'},
 {id:'Ruta 2',zona:'Lo Aguirre · Pudahuel'},
 {id:'Ruta 3',zona:'Maipú'},
 {id:'Ruta 4',zona:'Ñuñoa'},
 {id:'Ruta 5',zona:'Puente Alto · La Florida'},
 {id:'Ruta 6',zona:'Macul'},
 {id:'Ruta 7',zona:'La Vega · Recoleta'},
 {id:'Ruta 8',zona:'Lo Valledor · Pedro Aguirre Cerda'}];
// 7 choferes propios y 6 externos (datos ficticios).
const CHOFERES=[
 {id:'ch01',nombre:'Juan Carrasco',tipo:'propio',patente:'KXJT-21'},
 {id:'ch02',nombre:'Luis Contreras',tipo:'propio',patente:'LBRP-48'},
 {id:'ch03',nombre:'Pedro Soto',tipo:'propio',patente:'HYZK-73'},
 {id:'ch04',nombre:'Rodrigo Fuentes',tipo:'propio',patente:'JGWS-15'},
 {id:'ch05',nombre:'Cristián Araya',tipo:'propio',patente:'KPLD-62'},
 {id:'ch06',nombre:'Manuel Espinoza',tipo:'propio',patente:'GTRV-90'},
 {id:'ch07',nombre:'Francisco Reyes',tipo:'propio',patente:'LCSH-34'},
 {id:'ch08',nombre:'Héctor Pizarro',tipo:'externo',patente:'FXBN-27'},
 {id:'ch09',nombre:'Sergio Tapia',tipo:'externo',patente:'JRKM-81'},
 {id:'ch10',nombre:'Patricio Díaz',tipo:'externo',patente:'HDWT-56'},
 {id:'ch11',nombre:'Andrés Vergara',tipo:'externo',patente:'KZPF-09'},
 {id:'ch12',nombre:'Mauricio Lagos',tipo:'externo',patente:'GLVR-43'},
 {id:'ch13',nombre:'Ricardo Salinas',tipo:'externo',patente:'LJTX-68'}];

// --- Pedidos de ejemplo (con fecha de entrega ISO) -------------------
// oc: número de orden de compra (10 dígitos). Obligatorio en todo pedido que llega por portal;
// opcional en correo (cuando el cliente adjunta su OC).
const O=[
 {id:1041,cli:'SuperAhorro Maipú (local 14)',ch:'portal',oc:'3918405726',hr:'09:12',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 3',it:[['pex','3',60],['pina','6',12]],raw:'Archivo: pedidos_superahorro_0112.xlsx (formato B)\nN° OC: 3918405726\nFila 7 · LOCAL 14 · COD 10021 PLATANO EXTRA G3 · 60 CJ\nFila 8 · LOCAL 14 · COD 20410 PIÑA CALIBRE 6 · 12 BJ'},
 {id:1042,cli:'SuperAhorro Puente Alto (local 22)',ch:'portal',oc:'5027713948',hr:'09:12',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 5',it:[['pex','3',45],['pgr','4',20]],raw:'Archivo: pedidos_superahorro_0112.xlsx (formato B)\nN° OC: 5027713948\nFila 9 · LOCAL 22 · COD 10021 PLATANO EXTRA G3 · 45 CJ\nFila 10 · LOCAL 22 · COD 10022 PLATANO GRANEL G4 · 20 CJ'},
 {id:1043,cli:'CD Mercamax Quilicura',ch:'portal',oc:'8641029375',hr:'10:05',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 1',it:[['pex','3',240]],raw:'Archivo: OC_8641029375.csv (formato D)\nN° OC: 8641029375\nsku;descripcion;cajas\n7801;PLATANO EXTRA G3;240'},
 {id:1044,cli:'Frutería Don Luis (La Vega, puesto 23)',ch:'wa',hr:'11:40',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 7',it:[['pgr','4',30],['barr','',15]],raw:'+56 9 5555 0123 · 11:40\n"Buenas, para mañana 30 cajas de granel y 15 de barraganete porfa 🙏"'},
 {id:1045,cli:'Comercial Las Palmas (Lo Valledor)',ch:'wa',hr:'12:18',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 8',it:[['pina','8',40]],raw:'+56 9 5555 0456 · 12:18\n"Hola, 40 bandejas de piña calibre 8 para mañana"\n(foto adjunta: nota escrita a mano)'},
 {id:1046,cli:'Supermercado El Trébol (Ñuñoa)',ch:'correo',hr:'13:02',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 4',it:[['pex','2',25],['pina','7',8]],raw:'De: compras@eltrebol.example\nAsunto: Pedido semana 49 – Ñuñoa\n\nEstimados, adjunto pedido para el martes:\n- Plátano extra grado 2: 25 cajas\n- Piña calibre 7: 8 bandejas\nSaludos, Paula R.'},
 {id:1047,cli:'CD Mercamax Lo Aguirre',ch:'correo',hr:'13:45',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 2',it:[['pex','3',180],['pina','10',60]],raw:'De: abastecimiento@mercamax.example\nAsunto: OC 44902\nAdjunto: OC_44902.pdf (leído con pdfplumber)\n\nPLATANO EXTRA G3 180 CJ · PIÑA CALIBRE 10 60 CJ'},
 {id:1048,cli:'SuperAhorro Maipú (local 14)',ch:'portal',oc:'7385021946',hr:'14:10',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 3',it:[['pex','2',60]],raw:'Archivo: pedidos_superahorro_0112_v2.xlsx (formato B)\nN° OC: 7385021946\nFila 7 · LOCAL 14 · COD 10020 PLATANO EXTRA G2 · 60 CJ'},
 {id:1049,cli:'Frutas Hnos. Rojas (La Vega)',ch:'manual',hr:'14:35',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 7',it:[['pgr','4',20]],raw:'Ingresado por Carla Valdés\nNota: pedido de palabra por teléfono.'},
 {id:1050,cli:'Minimarket La Esquina (Macul)',ch:'wa',hr:'15:20',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 6',it:[['ded','2',10],['barr','',5]],raw:'+56 9 5555 0789 · 15:20\n"10 de dedos grado 2 y 5 barraganete, gracias"'},
 {id:1051,cli:'Supermercado El Trébol (La Florida)',ch:'portal',oc:'6152987430',hr:'15:48',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 5',it:[['pina','12',35]],raw:'Archivo: trebol_lf_0112.xls (formato A)\nN° OC: 6152987430\nPIÑA CALIBRE 12 · 35 CJ'},
 {id:1052,cli:'Comercial Las Palmas (Lo Valledor)',ch:'wa',hr:'16:12',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 8',it:[['pgr','4',25]],raw:'+56 9 5555 0456 · 16:12\n"Se me olvidó, súmame 25 de granel porfa"'},
 {id:1053,cli:'CD Mercamax Quilicura',ch:'portal',oc:'2790364815',hr:'16:20',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 1',it:[['pina','14',40]],raw:'Archivo: OC_2790364815.csv (formato D) · adicional a OC 8641029375\nN° OC: 2790364815\nsku;descripcion;cajas\n7820;PIÑA CALIBRE 14;40'},
 // --- entrega HOY (lunes 30-11) ---
 {id:1035,cli:'SuperAhorro Puente Alto (local 22)',ch:'portal',oc:'4483017269',hr:'ayer',fecha:DEMO_HOY,st:'Recibido',ru:'Ruta 5',it:[['pex','3',50]],raw:'Archivo: pedidos_superahorro_3011.xlsx (formato B)\nN° OC: 4483017269'},
 {id:1036,cli:'Frutería Don Luis (La Vega, puesto 23)',ch:'wa',hr:'08:05',fecha:DEMO_HOY,st:'Recibido',ru:'Ruta 7',it:[['pgr','4',18]],raw:'+56 9 5555 0123 · 08:05\n"Para hoy 18 de granel, gracias"'},
 {id:1037,cli:'Minimarket La Esquina (Macul)',ch:'manual',hr:'09:10',fecha:DEMO_HOY,st:'Recibido',ru:'Ruta 6',it:[['pina','8',12]],raw:'Ingresado por Carla Valdés\nNota: pedido de palabra por teléfono.'},
 // --- entrega PASADO MAÑANA (miércoles 02-12) ---
 {id:1054,cli:'CD Mercamax Lo Aguirre',ch:'correo',hr:'11:20',fecha:DEMO_PASADO,st:'Recibido',ru:'Ruta 2',it:[['pex','3',120],['pina','12',40]],raw:'De: abastecimiento@mercamax.example\nAsunto: OC 45010 (miércoles)\n\nPLATANO EXTRA G3 120 CJ · PIÑA CALIBRE 12 40 CJ'},
 {id:1055,cli:'Supermercado El Trébol (Ñuñoa)',ch:'correo',hr:'12:40',fecha:DEMO_PASADO,st:'Recibido',ru:'Ruta 4',it:[['pgr','4',22]],raw:'De: compras@eltrebol.example\nAsunto: Pedido miércoles – Ñuñoa\n\nEstimados, para el miércoles:\n- Plátano granel grado 4: 22 cajas\nSaludos, Paula R.'},
 // --- clientes nuevos por correo (3 adjuntan OC) ---
 {id:1056,cli:'Casino Alimentos Norte (Quilicura)',ch:'correo',oc:'9034718256',hr:'10:30',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 1',it:[['pex','4',30],['pina','10',10]],raw:'De: compras@alimentosnorte.example\nAsunto: OC 9034718256 – Casino Quilicura\nAdjunto: OC_9034718256.pdf\n\nPLATANO EXTRA G4 30 CJ · PIÑA CALIBRE 10 10 CJ'},
 {id:1057,cli:'Hotel Plaza Pudahuel (cocina)',ch:'correo',oc:'1867350942',hr:'11:05',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 2',it:[['pex','2',12],['pina','12',6]],raw:'De: economato@hotelplaza.example\nAsunto: Orden de compra N° 1867350942\n\nPara mañana:\n- Plátano extra grado 2: 12 cajas\n- Piña calibre 12: 6 cajas\nAtte., Jefe de cocina'},
 {id:1058,cli:'Distribuidora Frutícola Sur (Lo Valledor)',ch:'correo',oc:'5709261384',hr:'12:50',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 8',it:[['pgr','3',50],['barr','',20]],raw:'De: pedidos@fruticolasur.example\nAsunto: OC 5709261384\nAdjunto: OC_5709261384.xlsx\n\nPLATANO GRANEL G3 50 CJ · BARRAGANETE 20 CJ'},
 {id:1059,cli:'Almacén Doña Rosa (Recoleta)',ch:'correo',hr:'13:30',fecha:DEMO_MANANA,st:'Recibido',ru:'Ruta 7',it:[['ded','3',8]],raw:'De: almacen.donarosa@correo.example\nAsunto: pedido\n\nHola, me mandan 8 cajas de dedos grado 3 para mañana. Gracias, Rosa.'},
 {id:1060,cli:'Verdulería El Huerto (Maipú)',ch:'correo',hr:'10:15',fecha:DEMO_PASADO,st:'Recibido',ru:'Ruta 3',it:[['pgr','4',15],['pina','6',6]],raw:'De: elhuerto.maipu@correo.example\nAsunto: Pedido miércoles\n\n15 cajas de plátano granel grado 4 y 6 bandejas de piña calibre 6. Saludos.'}];

const HIST={1043:[['10:05','Importado desde portal (formato D)','Sistema']],1045:[['12:18','Capturado desde WhatsApp','Sistema']],1041:[['09:12','Importado desde portal (formato B)','Sistema']]};

// --- Simulación de ingreso por portal (botón de la barra demo) -------
// 6 pedidos de clientes de portal: 3 para mañana y 3 para pasado. Al simular se usan la hora
// de la demo y una OC aleatoria de 10 dígitos (salvo `oc`, que fija una OC existente).
// Los duplicados se rechazan (RN-11, RF-04.2): 2 de los 6 lo son a propósito y NO se guardan:
//  1º mismo cliente, fecha, producto y grado que #1041 (la cantidad no influye) → RN-11
//  4º misma OC (5027713948) del mismo cliente que #1042, con otra fecha y producto → misma OC
const SIM_PORTAL=[
 {cli:'SuperAhorro Maipú (local 14)',fecha:DEMO_MANANA,fmt:'B',it:[['pex','3',40]]},
 {cli:'CD Mercamax Quilicura',fecha:DEMO_MANANA,fmt:'D',it:[['pina','16',20]]},
 {cli:'Supermercado El Trébol (La Florida)',fecha:DEMO_MANANA,fmt:'A',it:[['pex','2',40]]},
 {cli:'SuperAhorro Puente Alto (local 22)',fecha:DEMO_PASADO,fmt:'B',oc:'5027713948',it:[['pina','8',20]]},
 {cli:'CD Mercamax Quilicura',fecha:DEMO_PASADO,fmt:'D',it:[['pex','3',200]]},
 {cli:'Supermercado El Trébol (La Florida)',fecha:DEMO_PASADO,fmt:'A',it:[['pina','12',25],['ded','2',12]]}];

// Historial de un pedido (o el de por defecto según su canal).
const histDe=o=>HIST[o.id]||[[o.hr,o.ch==='manual'||o.ch==='tel'?'Ingresado manualmente':'Capturado desde '+CH[o.ch].n,'Sistema']];

export { ROLES, SCREENS, GENERADOR_BASE, EMISOR_ADENDA, DESPACHADOR, CH, ST, FAM, CLI, RUTAS, CHOFERES, O, HIST, SIM_PORTAL, prod, unidad, medida, rutaDe, histDe };
