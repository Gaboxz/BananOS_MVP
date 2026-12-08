# REGLAS DEL PROYECTO BananOS · OnlyFrontend_MVP

## 1. Qué es
Prototipo solo frontend (sin backend) de BananOS para Dusal. Junta en una bandeja única
los pedidos que llegan por Portal, Correo y WhatsApp, y los que se ingresan a mano o por
teléfono. Es una herramienta interna de operaciones sobria, densa y en español de Chile.
Hay dos roles Asistente comercial (asis) y Jefe de patio (patio).

## 2. Stack y restricciones técnicas
- HTML + CSS + JavaScript vanilla con ES Modules (script type=module). No hay framework,
  bundler, npm ni build.
- NO agregues dependencias, frameworks ni librerías externas. La única dependencia externa
  es la fuente Schibsted Grotesk de Google Fonts.
- Se debe servir por HTTP (por ejemplo `python -m http.server`), porque los módulos ES no
  funcionan con file.
- Los datos viven en memoria y se guardan en localStorage. Claves usadas
  - bn_role   → rol elegido en el login
  - bn_orders → arreglo completo de pedidos (O), con el historial dentro de cada pedido (o._hist)
  Cualquier clave nueva debe empezar con el prefijo bn_ e ir dentro de trycatch.

## 3. Estructura de archivos y responsabilidades
- index.html       → marcado estático #login, #app (header.top con #tabs, main#view),
                     #scrim y aside#drawer. El resto lo dibuja el JS.
- cssstyles.css   → todos los estilos, en secciones numeradas (1 a 13). Las secciones
                     nuevas siguen la numeración (14, 15, …) con el mismo formato de banner.
- jsdata.js       → datos de ejemplo y funciones puras del dominio (prod, unidad, medida,
                     rutaDe). No toca el DOM.
- jsapp.js        → estado, ruteo, renderizado, validación, guardado, modal, toast y
                     barra de hora demo.
- srcapiclock.js → reloj de la app (hora simulada, corte, mañana). Es la capa que se
                     reemplazará por el backend real.
Regla los datos y las reglas puras del dominio van en data.js o en srcapi. El DOM y los
eventos van en app.js. Si una pantalla nueva necesita datos (stock, rutas, despacho),
crea el módulo en srcapi (ej. srcapistock.js) con funciones que imiten una API, para
poder cambiarlas después por fetch() al backend FastAPI de backend.

## 4. Convenciones de código (respetar el estilo existente)
- Comentarios y textos de la interfaz en español. Cada bloque grande lleva un banner
   =====================================================================
   TÍTULO EN MAYÚSCULAS
   =====================================================================
- Estilo compacto funciones cortas, muchas en una línea, nombres breves.
- Nombres globales del dominio ya fijados (no renombrar)
  ROLES, SCREENS, CH (canales), ST (estados → color), FAM (productos), CLI (clientes),
  O (pedidos), HIST (historial), S (estado de UI), draft (borrador del formulario).
- Utilidades de app.js que debes reutilizar
  $(id) → getElementById  esc(s) → escapa HTML  tot(o) → suma de cantidades
  fechaLabel(iso), fechaCorta(iso), toast(msg), openModal(title, bodyHTML, okLabel, onOk),
  closeModal(), openOrder(id), closeDr(), saveOrders(), nextId().
- Renderizado template strings asignados a innerHTML. Después de pintar, conecta los
  eventos con `.onclick = …`  `.oninput = …` sobre los elementos recién creados.
- SEGURIDAD todo valor dinámico que se meta en innerHTML pasa por esc(), sobre todo lo
  que escribe el usuario o viene de un cliente (cli, obs, motivo, raw, q).
- Accesibilidad que ya se usa y hay que mantener aria-pressed en chips y tarjetas de rol,
  aria-current=page en la pestaña activa, aria-label en botones con solo ícono,
  role=dialog aria-modal=true en drawer y modal, Escape cierra el drawer.
- Las fechas son ISO 'YYYY-MM-DD' y los números se formatean con toLocaleString('es-CL').

## 5. Ruteo y pantallas
- Ruteo por hash (#bandeja, #nuevo, …). route() corre en cada hashchange si #app está visible.
- SCREENS define cada pantalla {id, label, roles[...], cu'CU-xx', readytrueundefined}.
  - Las pestañas se filtran por rol. Las que no tienen ready se ven con la clase off.
  - Si el rol no tiene acceso → se muestra el bloque .soon Sin acceso.
  - Si la pantalla no está construida → se muestra .soon Próximo paso del demo.
- Para agregar una pantalla
  1) Ponle readytrue en SCREENS (data.js).
  2) Agrega una rama en route() `else if(sc.id==='stock'){stock();}`.
  3) Crea la función de render en app.js con su banner y usa la cabecera estándar
     div class=headdivh1Títuloh1pCU-xx · subtítulopdiv …relojacciones…div
  4) Ir a #bandeja pone draft=null. Si la pantalla nueva usa un borrador propio,
     resetéalo de la misma forma.
- Pantallas pendientes (tal como están en SCREENS)
  stock     Stock diario   rol patio          CU-05
  confirmar Confirmar      rol patio          CU-06, CU-08, CU-13
  rutas     Asignar rutas  rol asis           CU-10
  hoja      Hoja de ruta   roles asis, patio  CU-11, CU-12, CU-14

## 6. Modelo de datos
Pedido (elemento de O)
{
  id number,                correlativo; uno nuevo = max(1000, ...ids) + 1 (nextId)
  cli string,               NOMBRE del cliente (no su id); debe existir en CLI
  ch 'portal''correo''wa''manual''tel',
  hr 'HHMM'  'ayer',      hora de llegada
  fecha 'YYYY-MM-DD',       fecha de ENTREGA
  st 'Recibido''Con faltante''Modificado''Confirmado''Despachado',
  ru 'Ruta N',              por defecto sale de rutaDe(cli)
  it [[familia, grado, cantidad], ...],
  raw string,              mensaje original del canal
  obs string,              observación interna
  dup number,              id del pedido del que es posible duplicado
  late 1,                  tardío  va en adenda
  _hist [...]              copia del historial para persistirlo
}
Historial HIST[id] = [[hora 'HHMM', texto, autor], ...]. Lo más nuevo va primero (unshift).
Si un pedido no tiene historial, se genera uno por defecto según su canal.

Ítem [familia, grado, cantidad]
- familia ∈ FAM pex (Plátano extra), pgr (Plátano granel), ded (Dedos), pina (Piña),
  barr (Barraganete).
- grado siempre es string. Plátanos y dedos usan '2'..'5' (Grado).
  Piña usa '6','7','8','10','12','14','16' (Calibre). Barraganete usa '' (no lleva grado).
- cantidad es un entero  0. En el borrador puede ser '' mientras el usuario escribe.

Reglas de producto (funciones de data.js, no duplicarlas)
- unidad(fam, grado, n) piña calibre 678 → 'bandeja(s)'; todo lo demás → 'caja(s)'.
- prod(fam, grado) Plátano extra grado 3, Piña calibre 6, Barraganete.
- medida(fam, grado, n) piña → n × calibre en unidades (u);
  el resto → n × FAM[fam].kg en kg (pex 19, pgr 22, ded 22, barr 21).
- Los kg y las unidades de piña se suman por separado. Nunca se mezclan.

Canales (CH) y estados (ST) traen su color como variable CSS. Usa siempre CH[k].c y ST[s];
no pongas colores fijos en el código.

## 7. Reloj, fechas y corte (srcapiclock.js)
- La demo usa tres días fijos DEMO_HOY 2026-11-30 (lun), DEMO_MANANA 2026-12-01 (mar),
  DEMO_PASADO 2026-12-02 (mié). La lista DIAS de app.js tiene sus etiquetas.
- El corte diario es a las 1630 (CORTE_MIN). pastCutoff() indica si ya pasó.
- La hora NO sale de Date(). Siempre usa getNow(), getNowMinutes(), getToday() y
  tomorrow(), porque la barra Modo demo (#democlock) la simula con setNow() y después
  vuelve a llamar a route().
- tomorrow() solo conoce los tres días de la demo. Si la fecha no está en la lista,
  devuelve DEMO_MANANA.
- Reiniciar datos borra bn_orders y recarga la página.

## 8. Reglas de negocio implementadas (mantenerlas)
- RN-01RN-02 Tardíoadenda un pedido NUEVO guardado después del corte con entrega
  mañana se marca late=1 (Tardío · adenda). Después del corte, el drawer no muestra
  Editar y avisa que los cambios se gestionan como adenda.
- RN-11 Duplicado existe otro pedido (id distinto) con el mismo cliente, la misma fecha
  de entrega, estado distinto de Despachado y al menos un (familia, grado) en común.
  Si hay duplicado, guardar queda BLOQUEADO (error '__DUP__') y el panel muestra un
  enlace al pedido original.
- Un pedido Despachado no se puede editar (el drawer no muestra el botón).
- Al editar un pedido Confirmado, vuelve a 'Recibido' para que el jefe de patio lo revise.
- Validaciones de CU-04 el cliente es obligatorio y debe estar en CLI; la fecha es
  obligatoria; debe haber al menos un ítem con cantidad entera  0; al EDITAR, el motivo
  es obligatorio.
- Un pedido nuevo solo puede tener canal 'manual' o 'tel'. Al editar, el canal queda
  bloqueado.
- La fecha de entrega por defecto de un pedido nuevo es la del día que se está viendo en
  la bandeja; si ese día es HOY, se usa mañana.
- Todo cambio deja historial [hora simulada, Campo antes → después,
  persona del rol +  ·  + motivo]. El texto sale de diffLines().
- Antes de guardar se abre un modal de confirmación con la tabla AntesDespués.
  Cancelar con cambios sin guardar (dirty()) pide confirmar el descarte.
- Después de guardar saveOrders() → ir a #bandeja → toast → abrir el drawer del pedido.

Reglas de negocio que sugieren los datos de ejemplo (usarlas en las pantallas pendientes)
- Stockfaltante (CU-0506) se compara el stock diario por (familia, grado) con lo
  asignado. Si falta, el pedido pasa a 'Con faltante', se reduce la cantidad y se deriva al
  asistente (ver HIST[1043]).
- Sustitución si el cliente la acepta, se cambia el calibre o el grado y el pedido queda
  'Modificado' (ver HIST[1045]).
- La hoja de ruta debe estar lista para las 700. Cada cliente tiene su ruta por defecto
  en CLI.
- Toda transición de estado debe dejar una entrada en el historial con autor y hora
  simulada.

## 9. Interfaz y CSS
- Paleta solo con variables --bg --ink --mut --line --panel --ban --banInk --leaf --red
  --blue --wa --amber. El tema clarooscuro se resuelve con light-dark(); no agregues
  colores fijos nuevos.
- Componentes que hay que reutilizar antes de crear otros
  .head (título + acciones), .cut (reloj de corte con .bar), .stats.stat (tira de cifras),
  .filters + .chip[aria-pressed] (filtros y botones secundarios), .btn (botón principal),
  .scroll  table.stack (tabla que en móvil se vuelve tarjetas; usa td.wide, td.r y data-l),
  .ch (punto de canal), .st (píldora de estado, color con style=color…),
  .flag (alerta roja), .flag.t (alerta ámbar), .raw (mensaje original, con --c),
  .kv (lista dtdd), .hist (historial), .soon (pantalla vacía), .formwrap.orderform.valid
  (formulario + validación en vivo), .itemrow (filas de producto), .dialog#modal, .toast.
- Táctil alto mínimo de 44px en .btn y 36px en .chip. Inputs de 16px para evitar el zoom
  en iOS. La pantalla del jefe de patio se usa en tablet.
- Puntos de quiebre 760px (login y formulario en una columna) y 640px (tabla → tarjetas).
- La barra #democlock queda fija abajo; main tiene padding-bottom de 64px para no taparla.

## 10. Deuda conocida (no la copies; corrígela solo si te lo piden)
- En app.js, kg = n18 no se usa. Usa medida().
- S.f.flag ('dup'  'late') filtra la bandeja, pero ningún control lo activa; solo existe
  el botón para quitarlo.
- Algunos valores entran a innerHTML sin esc() (o.ru, o.st, o.hr, CH[].n). Escápalos en
  el código nuevo.
- El comentario de commitSave dice que el duplicado es informativo, pero la validación
  bloquea el guardado.
- Los clientes se referencian por nombre, no por id. Si se agrega backend, migrar a CLI.id.

## 11. Forma de trabajar
- Cambios mínimos y en el estilo del archivo. No reestructures ni conviertas a framework
  sin que te lo pidan.
- Cada función nueva lleva su CU o RN en el banner o en un comentario.
- Prueba en el navegador con los dos roles, antes y después del corte (barra demo), en
  los tres días, en ancho móvil y con Reiniciar datos.
