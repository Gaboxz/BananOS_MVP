# REGLAS DEL PROYECTO · BananOS · OnlyFrontend_MVP

Fuente funcional: `OnlyFrontend_MVP/proyecto_v2.md` (Solemne 1 + Control 3 + Control 4).
Este archivo describe cómo está construido el MVP y las reglas que hay que respetar al agregar
funciones. Si algo de aquí contradice `proyecto_v2.md`, la sección 10 explica la diferencia.

## 1. Qué es
Prototipo solo frontend (sin backend) de BananOS para Dusal Fruits & Co. Productos: plátano
(extra, granel, dedos), piña (calibres 6–16) y barraganete. Volumen real: 50–70 pedidos/día
(picos de 100), 8 rutas que salen a las 07:00 y corte de pedidos a las 16:30.
Los pedidos llegan por portal (3–4 variantes de archivo), correo y WhatsApp, o se ingresan a mano
o por teléfono, y todos se ven en una bandeja única. Herramienta interna, sobria y densa, en
español de Chile.
Roles del MVP: Asistente comercial (`asis`) y Jefe de patio (`patio`). El chofer y el cliente
no usan el sistema en el MVP. "Jefe de despacho" = Jefe de patio.
Fuera de alcance: crear u optimizar rutas, facturación, negociación con el cliente, inventario
completo, GPS.

## 2. Stack y restricciones técnicas
- HTML + CSS + JavaScript vanilla con ES Modules (`<script type="module">`). Sin framework,
  bundler, npm ni build. NO agregues dependencias ni librerías. La única externa es la fuente
  Schibsted Grotesk (Google Fonts).
- Se sirve por HTTP (`python -m http.server` o Live Server). Abierto como `file://` el navegador
  bloquea los módulos y no corre nada del JS.
- Arquitectura objetivo (Control 3): monolito modular en capas, FastAPI + PostgreSQL. Por eso las
  reglas y datos van en `src/api/*.js`, con funciones que imitan una API y se reemplazarán por
  `fetch()` al backend.
- Persistencia demo en localStorage, siempre dentro de try/catch y con prefijo `bn_`:
  - `bn_role`   rol elegido en el login
  - `bn_orders` arreglo completo de pedidos (O), con su historial en `o._hist`
  - `bn_stock`  stock por día `{fecha:{items, hr, autor, hist}}`
  - `bn_asig`   chofer por ruta y día `{fecha:{'Ruta N':choferId}}`
  - `bn_hojas`  hoja de ruta por día `{fecha:{base, adendas}}`
  "Reiniciar datos" borra bn_orders, bn_stock, bn_asig y bn_hojas y recarga.

## 3. Estructura de archivos y responsabilidades
- `index.html`: marcado estático: #login (tarjetas de rol, #lgUser, #lgPass, #lgMsg), #app
  (header.top con #tabs, main#view), #scrim y aside#drawer. El resto lo dibuja el JS.
- `css/styles.css`: todos los estilos en secciones numeradas 1–18. Las nuevas siguen desde la 19,
  con el mismo formato de banner. Sin estilos inline nuevos en el HTML.
- `js/data.js`: datos de ejemplo, catálogos y funciones puras del dominio (`prod`, `unidad`,
  `medida`, `rutaDe`, `histDe`). No toca el DOM.
- `js/app.js`: estado de UI, ruteo, render de pantallas, eventos, modales, toast, barra demo.
- `src/api/` (capa de aplicación; cada módulo calza con un componente del Control 3):
  - `clock.js`: reloj simulado (día y hora), corte, `tomorrow`, `yesterday`.
  - `stock.js`: Stock diario: agrupación, guardado, asignado y saldo al día siguiente.
  - `confirmar.js`: disponible, verificación de stock por pedido, plan de "Confirmar todo".
  - `rutas.js`: chofer por ruta y día, mover pedido de ruta, marca post-corte.
  - `hoja.js`: hoja de ruta base, adendas, cambios pendientes, despacho y deshacer despacho.
  - `pedidos.js`: ciclo de vida: activo, duplicado (`esDuplicado`, se rechaza), anular, reprogramar, estado tras edición.
- Regla: las funciones de `src/api` que cambian pedidos dejan historial, pero NO persisten;
  quien llama en `app.js` guarda con `saveOrders()`. Un módulo de `src/api` nunca importa `app.js`.

## 4. Convenciones de código
- Comentarios en español. Cada bloque grande lleva banner:
  ```
  // =====================================================================
  // TÍTULO EN MAYÚSCULAS (CU-xx / RN-xx)
  // =====================================================================
  ```
- Los códigos CU-xx, RF-xx y RN-xx van SOLO en comentarios del código. NUNCA en textos visibles
  de la interfaz (títulos, subtítulos, avisos, modales).
- Estilo compacto: funciones cortas, muchas en una línea, nombres breves.
- Nombres globales fijos (no renombrar): ROLES, SCREENS, CH, ST, FAM, CLI, RUTAS, CHOFERES, O,
  HIST, SIM_PORTAL, S (estado UI), draft (formulario), sk (stock), cfs (confirmar), rs (rutas),
  hs (hoja).
- Utilidades de `app.js` a reutilizar: `$(id)`, `esc(s)`, `tot(o)`, `fechaLabel(iso)`,
  `diaCorto(iso)`, `DIAS`, `toast(msg)`, `openModal(title, html, okLabel, onOk)`,
  `openMotivo(title, html, okLabel, onOk(motivo))` (motivo obligatorio),
  `openMensaje(title, html, label, placeholder, okLabel, onOk(texto))` (textarea obligatorio), `closeModal()`,
  `openOrder(id)`, `closeDr()`, `hpush(o, texto)`, `saveOrders()`, `nextId()`, `ruTot(lista)`.
- Render con template strings en innerHTML y eventos con `.onclick = …` después de pintar.
- SEGURIDAD: todo valor dinámico en innerHTML pasa por `esc()`.
- Accesibilidad: aria-pressed en chips y tarjetas, aria-current en pestaña y elemento activo,
  aria-label en botones de solo ícono, role=dialog + aria-modal en drawer y modal, role=alert en
  mensajes de error. Escape cierra el drawer.
- Fechas ISO 'YYYY-MM-DD'; números con `toLocaleString('es-CL')`.

## 5. Ruteo, pantallas y roles
- Ruteo por hash. `route()` corre en cada hashchange si #app está visible; resetea el estado de
  la pantalla que se deja (draft, sk, cfs, rs, hs).
- SCREENS `{id, label, roles, cu, ready}`. Sin acceso → bloque .soon "Sin acceso".
  | id | Pantalla | Roles |
  |---|---|---|
  | bandeja | Bandeja | asis, patio |
  | nuevo | Ingresar pedido | asis |
  | stock | Stock diario | patio |
  | confirmar | Confirmar pedidos | patio |
  | rutas | Asignar rutas | asis |
  | hoja | Hoja de ruta | asis, patio |
- Hoja de ruta la ven asis y patio (una sola pantalla; las acciones se muestran u ocultan con `S.role`).
  Acciones por constante en `data.js`: `GENERADOR_BASE='patio'` (genera la base), `EMISOR_ADENDA='asis'`
  (emite la adenda) y `DESPACHADOR='patio'` (Despachado, "Despachar ruta completa", deshacer despacho).
  Las acciones no permitidas al rol no se muestran. Imprimir / PDF e historial de versiones: ambos roles.
- Nueva pantalla: `ready:true` en SCREENS, rama en `route()`, función de render con banner y
  cabecera estándar `.head` (h1 + p con el día; sin códigos CU en el texto).

## 6. Modelo de datos
Pedido (elemento de O):
```
{
  id,                         // correlativo; nuevo = max(1000, ids) + 1
  cli,                        // NOMBRE del cliente (debe existir en CLI)
  ch,                         // 'portal' | 'correo' | 'wa' | 'manual' | 'tel'
  oc?,                        // N° de orden de compra, 10 dígitos. OBLIGATORIA si ch='portal'; opcional en correo
  hr,                         // hora de llegada 'HH:MM' (o 'ayer')
  fecha,                      // fecha de ENTREGA ISO
  st,                         // ver estados abajo
  ru,                         // 'Ruta N'; por defecto rutaDe(cli), se puede reasignar
  it: [[familia, grado, cantidad], …],
  cf?,                        // cantidad confirmada por línea (mismo orden que it); si no hay = pedida
  falta?,                     // 'espera' | 'derivado' | 'respondido' (faltante sin resolver)
  deriv?, resp?,              // {msg, hr, autor}: mensaje del jefe al derivar / respuesta del asistente
  lin?,                       // {índice de línea: 'sust'|'menor'}: no mezclar ambas en una línea
  esp?,                       // {clave de stock: 1}: productos para los que "llega fruta hoy"
  raw?, obs?,                 // mensaje original / observación interna
  late?,                      // 1 = tardío, va en adenda
  postCorte?,                 // 1 = cambiado post-corte en Asignar rutas, irá en adenda
  sim?,                       // 1 = creado por "Simulación ingreso portal"
  _hist                       // historial persistido
}
```
- Historial: `HIST[id] = [[hora simulada, texto, persona del rol (· motivo)], …]`, lo más nuevo
  primero. Toda transición de estado deja una entrada.
- Estados (`ST`, color por variable CSS): Recibido, Con faltante, Modificado, Confirmado,
  Despachado, Anulado. "Activo" = ni Despachado ni Anulado (`activo(o)` en pedidos.js).
- Ítem: familia ∈ FAM (pex, pgr, ded, pina, barr); grado string ('2'..'5' plátanos y dedos;
  '6','7','8','10','12','14','16' piña; '' barraganete); cantidad entera ≥ 1.
- Reglas de producto (no duplicarlas): `unidad()` piña 6/7/8 → bandejas, resto cajas;
  `prod()` nombre legible; `medida()` kg (pex 19, pgr 22, ded 22, barr 21) o unidades de piña
  (cantidad × calibre). Kg y unidades de piña nunca se mezclan.
- Catálogos: CLI (15 clientes; un cliente llega por portal O por correo, nunca por ambos),
  RUTAS (8, id 'Ruta 1'..'Ruta 8' con zona), CHOFERES (13: 7 propios, 6 externos, con patente),
  SIM_PORTAL (6 pedidos de la simulación), ROLES (user y pass de demo distintos por usuario).

## 7. Reloj, días y barra demo
- Tres días fijos: DEMO_HOY 2026-11-30 (lun), DEMO_MANANA 2026-12-01 (mar), DEMO_PASADO
  2026-12-02 (mié). Las etiquetas de DIAS ("Hoy", "Mañana", …) se calculan según el día simulado.
- La hora y el día NUNCA salen de Date(): usar `getNow()`, `getNowMinutes()`, `getToday()`,
  `tomorrow()`, `yesterday()`, `pastCutoff()`. Corte 16:30 (`CORTE_MIN`); salida 07:00
  (`SALIDA_MIN`).
- Barra demo (#democlock), solo después del login: día simulado, hora simulada, "Simulación
  ingreso portal" (una sola vez hasta reiniciar) y "Reiniciar datos". Al cambiar día u hora se
  vuelve a llamar a `route()`.

## 8. Reglas de negocio implementadas (mantenerlas)
Login
- Usuario y contraseña se escriben a mano (nada se autocompleta). Cada usuario tiene su
  contraseña y debe corresponder al rol elegido; si no, mensaje en #lgMsg. Solo demo: en
  producción la validación va en el backend.

Ingresar / editar pedido (CU-04)
- Obligatorios: cliente del catálogo, fecha, al menos una línea con cantidad entera ≥ 1. Al
  editar, motivo obligatorio. Canal de un pedido nuevo: solo manual o teléfono.
- Tardío (RN-01/02): nuevo, para mañana, guardado después del corte → `late=1`.
- Edición después del corte (RN-09): se permite; si el pedido es de mañana (`postCorte(fecha)`) el cambio
  se marca `postCorte=1` y "Cambio post-corte · irá en adenda" en el historial, el formulario y el modal.
  No hay un botón aparte: la Hoja de ruta detecta el cambio sola (`cambiosPendientes`). Editar un Confirmado
  que ya está en la base lo devuelve a Recibido y aparece como "sale de la hoja"; conviene reconfirmarlo
  antes de emitir la adenda, para que salga como un solo cambio.
- Estado tras editar (pedidos.js `estadoTrasEdicion`):
  - aparece otro tipo de producto (otra familia o grado/calibre) → Modificado
  - mismo producto con menos cantidad, o se quita un producto → Con faltante
  - si no, Confirmado vuelve a Recibido; los demás quedan igual
  El modal avisa el cambio de estado y el historial registra "Estado: X → Y".
- La ruta solo vuelve a la del cliente si cambia el cliente (no deshace un "Mover").

Duplicado (RN-11, RF-04.2; Solemne 2, D1): SE RECHAZA, no se guarda
- Una sola función, `esDuplicado(pedido)` en pedidos.js, devuelve `{id, motivo}` o `null`. Compara solo
  contra OTROS pedidos activos (ni Anulado ni Despachado). Es duplicado si se cumple CUALQUIERA de:
  - a) RN-11: mismo cliente, misma fecha de entrega y al menos una línea con el mismo producto y grado
    (familia + grado; piña por calibre; barraganete sin grado). La cantidad no influye.
    Motivo: "mismo cliente, producto, grado y fecha de entrega · RN-11".
  - b) Misma OC: mismo cliente y misma OC, solo si ambos pedidos traen OC (portal o correo).
    Motivo: "misma OC del cliente".
- Ingresar / editar pedido: el panel de validación muestra en rojo "Duplicado de #id (motivo)" con
  enlace al pedido, y Guardar queda deshabilitado hasta corregir cliente, fecha, producto/grado u OC, o
  editar/anular el original. `commitSave` vuelve a validar antes de guardar. El formulario tiene el campo
  "N° de orden de compra (opcional)" (10 dígitos).
- Simulación de portal: un pedido duplicado NO se guarda; toast "N pedidos importados · M duplicados no
  se guardaron". Los datos de ejemplo no contienen duplicados.
- Reprogramar valida `esDuplicado` con la nueva fecha; si lo es, muestra el error y no reprograma.
- Ya no existen pedidos duplicados guardados: no hay campo `dup`, marca en la Bandeja ni "No es duplicado".

Editar, anular y reprogramar (drawer de la Bandeja, solo asis, motivo obligatorio; el jefe de patio
ve la Bandeja y el detalle del pedido solo para consulta, sin esos botones)
- Anular: pedido activo → Anulado; se borran falta, deriv, resp y lin. No usa stock, no se confirma, no
  entra en la hoja; si estaba en la base, sale por adenda ("anulado").
- Reprogramar: solo al día anterior o al siguiente (dentro de los 3 días), a cualquier hora.
  Vuelve a Recibido y se borran cf, falta, deriv, resp y lin.

Stock diario (CU-05, solo patio)
- Agrupación: plátanos por familia sin grado ('pex', 'pgr', 'ded'); piña por calibre
  ('pina|6'); barraganete 'barr'.
- Se corrige todo el día; cada guardado deja historial. Solo informa: no cambia estados.
- Asignado = pedidos del día que no están anulados. Los despachados SÍ cuentan (esa fruta salió).
- Saldo: lo que sobra (stock − asignado) pasa al día siguiente para los productos sin valor
  guardado ese día (`arrastre`, `stockEfectivo`).

Confirmar (CU-06/07/08/13, solo patio)
- Disponible = stock efectivo − cantidades confirmadas de pedidos Confirmados o Despachados.
- Flujo normal en 3 toques (RNF-01): pedido → Confirmar pedido → Confirmar.
- Faltante (RN-06, RF-08): al abrir el detalle, un Recibido con una línea sin stock suficiente O SIN
  STOCK INGRESADO pasa a Con faltante (excepto si ese día aún no hay ningún stock, ni ingresado ni
  saldo del día anterior: primero se ingresa en Stock diario). Ambos casos cuentan como faltante y preguntan
  "¿Llega fruta en el día?" POR PRODUCTO (clave de stock): que llegue uno no significa que lleguen todos.
  - Sí (por producto) → `esp[clave]=1`; `falta='espera'` cuando todos los faltantes están cubiertos.
    Al corregir el stock se vuelve a verificar. "Ya no llega" revierte la respuesta.
  - No (en algún producto) o todos en espera → "Derivar al asistente" con mensaje OBLIGATORIO (sustituto propuesto o cantidad posible):
    `falta='derivado'`, `deriv={msg,hr,autor}`. Mientras está derivado no se puede confirmar
    (tampoco con "Confirmar todo").
  - El asistente SOLO responde (textarea obligatorio, en el drawer de la Bandeja): `falta='respondido'`,
    `resp={msg,hr,autor}`. No cambia cantidades, productos ni estados (RN-05). No existe "Marcar
    acuerdo listo".
  - Con `falta='respondido'` el jefe de patio registra (una acción por vez, sin mezclar en una línea):
    - sustituto (RN-04, RN-05): por cada línea con faltante, otro grado/calibre u otro producto con
      las MISMAS unidades, misma cantidad → Modificado; el original queda en el historial.
    - menor cantidad (RN-04): entera, ≥ 1 y < pedida, mismo producto → Con faltante.
    Luego se vuelve a verificar el stock y, si alcanza, Confirmar pedido → Confirmado, y se borran
    falta, deriv, resp y lin (queda todo en el historial).
  - Transiciones (State, C3): Recibido → Confirmado | Con faltante; Con faltante → Confirmado |
    Modificado; Modificado → Confirmado. Un derivado se atiende también después del corte.
- "Confirmar todo" confirma solo los pendientes del día con stock suficiente y que no estén
  derivados; el resto queda pendiente y se lista el motivo.

Asignar rutas (CU-10, solo asis; RN-10: no se crean ni optimizan rutas)
- Un chofer por ruta y día; un chofer no puede estar en dos rutas el mismo día.
- Mover pedido de ruta con motivo obligatorio. Después del corte, cambio de chofer o de ruta se
  marca "Cambio post-corte · irá en adenda" (RN-09).

Hoja de ruta (CU-11/12/14, solo patio)
- Base: solo después del corte y una vez por día; reúne los Confirmados en rutas con chofer;
  antes es vista previa. Los que no entran se listan con motivo. La base no se modifica nunca.
- Adendas numeradas con los cambios pendientes: confirmado nuevo o tardío, cantidad distinta,
  cambio de ruta, pedido que sale de la hoja.
- Despachado (RN-03/08): solo Confirmados que están en la base o en una adenda, de hoy y desde
  las 07:00; también "Despachar ruta completa". Deshacer despacho: mismo día y con motivo,
  vuelve a Confirmado.
- Permisos por rol dentro de la misma pantalla:
  - Jefe de patio: "Generar versión base", "Despachado", "Despachar ruta completa", "Deshacer despacho".
    NO ve "Emitir adenda" (ve la lista de cambios y la nota "La adenda la emite el asistente").
  - Asistente: vista previa / base, pedidos que no entran, "Cambios después del corte" y "Emitir adenda
    N°k" (CU-12). NO ve generar base ni despacho. Sin base ve "La versión base la genera el jefe de patio
    al corte".
  - Ambos: Imprimir / PDF e historial de versiones.
- Bandeja del asistente: aviso "N cambios pendientes de adenda" con enlace a #hoja cuando hay cambios
  después del corte sin emitir.
- Imprimir / PDF con @media print: solo la hoja de la ruta seleccionada, en blanco y negro.

## 9. Interfaz y CSS
- Paleta solo con variables: --bg --ink --mut --line --panel --ban --banInk --leaf --red --blue
  --wa --amber; tema claro/oscuro con light-dark(). Sin colores fijos nuevos (la única excepción
  es redefinir variables dentro de @media print).
- Componentes a reutilizar: .head, .stats/.stat (también como botón filtro), .filters + .chip,
  .btn, .scroll > table.stack (td.wide, td.r, data-l), .ch, .st, .flag, .flag.t, .flag.blk,
  .note, .note.err, .raw, .kv, .hist, .soon, .formwrap/.orderform/.valid, .itemrow, .skN,
  .cfit, .rcard/.rlist, .hjru/.hjdoc, .dialog/#modal, .toast.
- Táctil: .btn ≥ 44px, .chip ≥ 36px (44px en pantallas de patio), inputs de 16px.
- Puntos de quiebre: 1100px (Hoja de ruta), 760px (una columna), 640px (tabla → tarjetas).
  Sin scroll horizontal: min-width:0 en hijos de grid.

## 10. Diferencias del MVP con proyecto_v2.md
- Duplicado: alineado con la Solemne 2 (D1). Se rechaza por RN-11 (cliente+producto+grado+fecha) o por
  misma OC del cliente; la regla de OC es una mejora documentada.
- Estados: v2 (State, C3) tiene 5 estados y transiciones cerradas. El MVP agrega Anulado,
  Reprogramar, Deshacer despacho y Confirmado → Recibido / Modificado / Con faltante al editar.
- Stock: RF-06 ya está alineado con el MVP (plátano por familia sin grado, piña por calibre,
  barraganete; corregible todo el día). No hay diferencia pendiente.
- Adendas: alineado con la Solemne 2 (D2). El asistente emite la adenda (CU-12); el jefe de patio
  genera la base y despacha.
- Edición post-corte: alineada con v2 (C4 CP-04, RN-09); el MVP la permite y el cambio entra por adenda.
- Corte: alineado con v2 (C4, DEF-01 corregido). `pastCutoff()` usa `>`: a las 16:30 exactas el
  pedido aún entra en la base; es tardío y la base se puede generar desde las 16:31.
- Arquitectura objetivo FastAPI/PostgreSQL (C3) vs MVP solo frontend.

## 11. Deuda conocida (no copiarla; corregir solo si se pide)
- `kg = n*18` en app.js no se usa (usar `medida()`).
- S.f.flag 'dup' y 'late' filtran la Bandeja, pero ningún control los activa (solo 'derivado').
- Código antiguo con valores sin `esc()` (o.ru, o.st, o.hr, CH[].n). En código nuevo, escapar todo.
- Clientes referenciados por nombre, no por id; con backend migrar a CLI.id.
- Contraseñas de demo en `data.js`; con backend, validación en servidor y contraseñas cifradas.
- El campo `cu` de SCREENS ya no se muestra; queda como referencia.

## 12. Forma de trabajar
- Cambios mínimos y en el estilo del archivo. No reestructurar ni pasar a framework sin pedirlo.
- Cada función nueva lleva su CU/RN en el banner o en un comentario (no en la interfaz).
- Probar sirviendo por HTTP, con los dos roles, los tres días, antes y después del corte (barra
  demo), en ancho móvil y después de "Reiniciar datos".
