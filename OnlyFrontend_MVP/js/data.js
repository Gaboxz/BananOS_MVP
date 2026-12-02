// =====================================================================
// DATOS DE EJEMPLO (sin backend)
// ROLES, SCREENS, CH (canales), ST (estados), P (productos), O (pedidos), HIST
// =====================================================================
const ROLES={asis:{name:'Asistente comercial',user:'gRojas',person:'Gabriel Rojas',desc:'Revisa importados, ingresa pedidos, asigna rutas y adendas',ic:'📋'},patio:{name:'Jefe de patio',user:'mTorres',person:'Marcelo Torres',desc:'Stock diario, confirma pedidos en tablet y registra despacho',ic:'🚚'}};
ROLES.asis.ic='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4h6v3H9zM8 11h8M8 15h6"/><\/svg>';
ROLES.patio.ic='<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M2 7h11v9H2zM13 10h4l4 3v3h-8z"/><circle cx="6" cy="17.5" r="2"/><circle cx="17" cy="17.5" r="2"/><\/svg>';
const SCREENS=[
 {id:'bandeja',label:'Bandeja',roles:['asis','patio'],ready:true},
 {id:'nuevo',label:'Ingresar pedido',roles:['asis'],cu:'CU-04'},
 {id:'stock',label:'Stock diario',roles:['patio'],cu:'CU-05'},
 {id:'confirmar',label:'Confirmar',roles:['patio'],cu:'CU-06, CU-08, CU-13'},
 {id:'rutas',label:'Asignar rutas',roles:['asis'],cu:'CU-10'},
 {id:'hoja',label:'Hoja de ruta',roles:['asis','patio'],cu:'CU-11, CU-12, CU-14'}];
const CH={portal:{n:'Portal',c:'var(--blue)'},correo:{n:'Correo',c:'var(--amber)'},wa:{n:'WhatsApp',c:'var(--wa)'},manual:{n:'Manual',c:'var(--mut)'}};
const ST={Recibido:'var(--blue)','Con faltante':'var(--red)',Modificado:'var(--amber)',Confirmado:'var(--leaf)',Despachado:'var(--mut)'};
const P={pex:'Plátano extra',pgr:'Plátano granel',pi6:'Piña calibre 6',pi7:'Piña calibre 7',pi8:'Piña calibre 8',pi10:'Piña calibre 10',pi12:'Piña calibre 12',pi14:'Piña calibre 14',pi16:'Piña calibre 16',ba:'Barraganete'};
// pedidos de ejemplo para entrega 01-12-2026
const O=[
 {id:1041,cli:'SuperAhorro Maipú (local 14)',ch:'portal',hr:'09:12',st:'Confirmado',ru:'Ruta 3',it:[['pex',60],['pi6',12]],raw:'Archivo: pedidos_superahorro_0112.xlsx (formato B)\nFila 7 · LOCAL 14 · COD 10021 PLATANO EXTRA · 60 CJ\nFila 8 · LOCAL 14 · COD 20410 PIÑA CALIBRE 6 · 12 CJ'},
 {id:1042,cli:'SuperAhorro Puente Alto (local 22)',ch:'portal',hr:'09:12',st:'Recibido',ru:'Ruta 5',it:[['pex',45],['pgr',20]],raw:'Archivo: pedidos_superahorro_0112.xlsx (formato B)\nFila 9 · LOCAL 22 · COD 10021 PLATANO EXTRA · 45 CJ\nFila 10 · LOCAL 22 · COD 10022 PLATANO GRANEL · 20 CJ'},
 {id:1043,cli:'CD Mercamax Quilicura',ch:'portal',hr:'10:05',st:'Con faltante',ru:'Ruta 1',it:[['pex',240]],raw:'Archivo: OC_44871.csv (formato D)\nsku;descripcion;cajas\n7801;PLATANO EXTRA;240'},
 {id:1044,cli:'Frutería Don Luis (La Vega, puesto 23)',ch:'wa',hr:'11:40',st:'Recibido',ru:'Ruta 7',it:[['pgr',30],['ba',15]],raw:'+56 9 5555 0123 · 11:40\n"Buenas, para mañana 30 cajas de granel y 15 de barraganete porfa 🙏"'},
 {id:1045,cli:'Comercial Las Palmas (Lo Valledor)',ch:'wa',hr:'12:18',st:'Modificado',ru:'Ruta 8',it:[['pi8',40]],raw:'+56 9 5555 0456 · 12:18\n"Hola, 40 cajas de piña calibre 8 para mañana"\n(foto adjunta: nota escrita a mano)'},
 {id:1046,cli:'Supermercado El Trébol (Ñuñoa)',ch:'correo',hr:'13:02',st:'Recibido',ru:'Ruta 4',it:[['pex',25],['pi7',8]],raw:'De: compras@eltrebol.example\nAsunto: Pedido semana 49 – Ñuñoa\n\nEstimados, adjunto pedido para el martes:\n- Plátano extra: 25 cajas\n- Piña calibre 7: 8 cajas\nSaludos, Paula R.'},
 {id:1047,cli:'CD Mercamax Lo Aguirre',ch:'correo',hr:'13:45',st:'Recibido',ru:'Ruta 2',it:[['pex',180],['pi10',60]],raw:'De: abastecimiento@mercamax.example\nAsunto: OC 44902\nAdjunto: OC_44902.pdf (leído con pdfplumber)\n\nPLATANO EXTRA 180 CJ · PIÑA CALIBRE 10 60 CJ'},
 {id:1048,cli:'SuperAhorro Maipú (local 14)',ch:'correo',hr:'14:10',st:'Recibido',ru:'Ruta 3',it:[['pex',60]],dup:1041,raw:'De: local14@superahorro.example\nAsunto: RE: pedido plátano\n\nConfirmo 60 cajas de plátano extra para mañana.'},
 {id:1049,cli:'Frutas Hnos. Rojas (La Vega)',ch:'manual',hr:'14:35',st:'Recibido',ru:'Ruta 7',it:[['pgr',20]],raw:'Ingresado por Carla Valdés\nNota: pedido de palabra por teléfono.'},
 {id:1050,cli:'Minimarket La Esquina (Macul)',ch:'wa',hr:'15:20',st:'Recibido',ru:'Ruta 6',it:[['pex',10],['ba',5]],raw:'+56 9 5555 0789 · 15:20\n"10 de extra y 5 barraganete, gracias"'},
 {id:1051,cli:'Supermercado El Trébol (La Florida)',ch:'portal',hr:'15:48',st:'Recibido',ru:'Ruta 5',it:[['pi12',35]],raw:'Archivo: trebol_lf_0112.xls (formato A)\nPIÑA CALIBRE 12 · 35'},
 {id:1052,cli:'Comercial Las Palmas (Lo Valledor)',ch:'wa',hr:'16:52',st:'Recibido',ru:'Ruta 8',it:[['pgr',25]],late:1,raw:'+56 9 5555 0456 · 16:52\n"Se me olvidó, súmame 25 de granel porfa"'},
 {id:1053,cli:'CD Mercamax Quilicura',ch:'correo',hr:'17:15',st:'Recibido',ru:'Ruta 1',it:[['pi14',40]],late:1,raw:'De: abastecimiento@mercamax.example\nAsunto: Adicional OC 44871\n\nAgregar 40 cajas piña calibre 14.'},
 {id:1035,cli:'SuperAhorro Puente Alto (local 22)',ch:'portal',hr:'ayer',st:'Despachado',ru:'Ruta 5',it:[['pex',50]],day:'hoy',raw:'Archivo: pedidos_superahorro_3011.xlsx (formato B)'}];
const HIST={1043:[['10:05','Importado desde portal (formato D)','Sistema'],['07:20','Stock G1: 1.950 cajas; asignadas 2.010. Faltan 60','Sistema'],['07:31','Con faltante: 240 → 180 cajas G1. Derivado a asistente','Jorge Muñoz']],1045:[['12:18','Capturado desde WhatsApp','Sistema'],['12:25','Cliente acepta sustituto: G3 → G2 (40 cajas)','Carla Valdés']],1041:[['09:12','Importado desde portal (formato B)','Sistema'],['07:05','Confirmado sin cambios','Jorge Muñoz']]};

export { ROLES, SCREENS, CH, ST, P, O, HIST };
