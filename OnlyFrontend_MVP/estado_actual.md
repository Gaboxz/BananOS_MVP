# Estado actual · BananOS · OnlyFrontend_MVP

Resumen de lo que hace hoy el prototipo. Para las reglas de construcción ver `../Claude.md`; para los
requerimientos del proyecto, `proyecto_v2.md`.

## 1. Cómo correrlo
- Solo HTML + CSS + JS vanilla (módulos ES), sin backend ni dependencias.
- Hay que servirlo por HTTP; con doble clic (`file://`) el navegador bloquea los módulos y no corre nada:
  `python -m http.server 8000` dentro de `OnlyFrontend_MVP` y abrir `http://localhost:8000`.
- Los datos se guardan en el navegador (localStorage). "Reiniciar datos" en la barra demo los borra y
  vuelve a los datos de ejemplo.

## 2. Ingreso
Usuario y contraseña se escriben a mano, y deben corresponder al rol elegido.

| Rol | Usuario | Contraseña |
|---|---|---|
| Asistente comercial | `gRojas` | `Rojas.2026` |
| Jefe de patio | `mTorres` | `Torres.2026` |

Solo demo: las contraseñas están en `js/data.js`; con backend la validación va en el servidor.

## 3. Pantallas por rol
| Pantalla | Asistente | Jefe de patio | Qué hace |
|---|---|---|---|
| Bandeja | sí | sí (solo consulta) | Lista de pedidos por día, resumen de producto, filtros (canal, estado, ruta, búsqueda, faltantes derivados) y detalle con historial |
| Ingresar pedido | sí | no | Crear y editar pedidos (canal manual o teléfono), con validación en vivo |
| Stock diario | no | sí | Stock por día, comparación con lo asignado, saldo al día siguiente, historial |
| Confirmar | no | sí | Verificar stock, confirmar, "Confirmar todo", flujo de faltante |
| Asignar rutas | sí | no | Chofer por ruta y día; mover pedidos entre rutas |
| Hoja de ruta | sí | sí | Versión base, adendas, despacho, imprimir / PDF. El jefe de patio genera la base y despacha; el asistente emite las adendas |

En el detalle de un pedido de la Bandeja, solo el asistente puede editar, reprogramar al día anterior o
siguiente, y anular. El jefe de patio solo ve la información.

En la Hoja de ruta cada acción depende del rol:
- **Jefe de patio:** generar versión base, Despachado, Despachar ruta completa y deshacer despacho. No ve "Emitir adenda".
- **Asistente:** ve la vista previa o la base, los pedidos que no entran y "Cambios después del corte", y emite "Adenda N°k". No ve generar base ni despacho. Si la base no existe, ve "La versión base la genera el jefe de patio al corte".
- **Ambos:** Imprimir / PDF e historial de versiones.
- En la Bandeja del asistente aparece "N cambios pendientes de adenda" con enlace a la Hoja cuando hay cambios sin emitir.

## 4. Estados del pedido
Recibido · Con faltante · Modificado · Confirmado · Despachado · Anulado.

Cómo se llega a cada uno:
- **Recibido:** al crear un pedido; al reprogramarlo; al editar uno Confirmado sin cambiar productos ni cantidades.
- **Con faltante:** al abrir un pedido sin stock suficiente (o sin stock ingresado, si ese día ya hay algún stock); al registrar menor cantidad; al editarlo con menos cantidad.
- **Modificado:** al registrar un sustituto; al editarlo con otro tipo de producto, grado o calibre.
- **Confirmado:** desde Recibido, Con faltante o Modificado, de a uno o con "Confirmar todo".
- **Despachado:** solo desde Confirmado, si está en la hoja de ruta, es de hoy y son las 07:00 o más. "Deshacer" lo devuelve a Confirmado el mismo día, con motivo.
- **Anulado:** con motivo, desde cualquier estado activo. Sale de stock, Confirmar, rutas y hoja.

## 5. Reglas que ya funcionan
**Corte y tardíos**
- Corte a las 16:30: el pedido de las 16:30 exactas entra en la base; es tardío desde las 16:31.
- Un pedido nuevo para mañana ingresado después del corte queda marcado "Tardío · adenda".
- Después del corte el asistente sí puede editar un pedido de mañana: el cambio queda marcado "Cambio post-corte · irá en adenda" y el asistente lo ve en "Cambios después del corte" de la Hoja de ruta y emite la adenda.

**Duplicados** (se rechazan: no se guardan)
- Un pedido es duplicado de otro activo (ni Anulado ni Despachado) si cumple cualquiera de dos reglas: (a) RN-11: mismo cliente, misma fecha de entrega y al menos una línea con el mismo producto y grado, sin importar la cantidad; (b) misma OC: mismo cliente y misma OC, si ambos traen OC.
- Al ingresar o editar, el panel muestra en rojo "Duplicado de #id (motivo)" con enlace al pedido y Guardar queda deshabilitado hasta corregir el dato (cliente, fecha, producto/grado u OC) o editar o anular el original.
- La simulación de portal no guarda los duplicados y avisa "N pedidos importados · M duplicados no se guardaron".
- Reprogramar un pedido también valida duplicado y no lo reprograma si lo es.
- Ya no existen pedidos duplicados guardados: no hay marca en la Bandeja ni "No es duplicado".

**Stock**
- Plátano por familia (extra, granel, dedos) sin grado; piña por calibre; barraganete.
- Lo que sobra un día pasa al siguiente si ese día no tiene valor guardado.
- Los pedidos despachados cuentan como fruta usada; los anulados no.

**Faltante**
- Se pregunta "¿Llega fruta en el día?" por cada producto sin stock (que llegue uno no significa que lleguen todos).
- "Derivar al asistente" lleva un mensaje obligatorio. El asistente solo responde (texto obligatorio) y no cambia nada del pedido.
- El jefe de patio registra después un sustituto (mismas unidades, misma cantidad) o una menor cantidad (≥ 1 y menor que lo pedido), sin mezclarlos en una línea.
- Un pedido derivado no se confirma hasta que haya respuesta, tampoco con "Confirmar todo".

**Rutas y hoja de ruta**
- Un chofer por ruta y día, y no puede repetirse el mismo día.
- La versión base se genera una sola vez, desde las 16:31, con los Confirmados de rutas con chofer; los demás se listan con el motivo.
- Los cambios posteriores (nuevo, cantidad distinta, cambio de ruta, salida de la hoja) se emiten en adendas numeradas, y las emite el asistente.
- Imprimir / PDF muestra solo la hoja de la ruta seleccionada, en blanco y negro.

## 6. Barra demo (abajo, solo dentro de la app)
- **Día simulado** (lunes 30-11, martes 01-12, miércoles 02-12) y **hora simulada**. Las etiquetas "Hoy / Mañana / Pasado" se calculan según el día elegido.
- **Simulación ingreso portal:** importa 6 pedidos por portal (3 para mañana y 3 para pasado) con la hora de la demo y una OC aleatoria de 10 dígitos. 2 de los 6 son duplicados a propósito (uno por RN-11 y otro por misma OC) y no se guardan: se guardan 4. Se puede usar una vez hasta reiniciar.
- **Reiniciar datos:** borra pedidos, stock, rutas y hojas.

## 7. Datos de ejemplo
- 23 pedidos iniciales, todos en Recibido, sin tardíos, faltantes ni duplicados; entregas para los tres días.
- 15 clientes (un cliente llega por portal o por correo, nunca por ambos); los 7 pedidos de portal traen OC de 10 dígitos.
- 8 rutas con su zona y 13 choferes (7 propios, 6 externos).

## 8. Archivos
| Archivo | Responsabilidad |
|---|---|
| `index.html` | Marcado: login, app, panel lateral |
| `css/styles.css` | Estilos, secciones 1 a 19 |
| `js/data.js` | Catálogos, datos de ejemplo y funciones de producto |
| `js/app.js` | Interfaz: ruteo, pantallas, modales, barra demo |
| `src/api/clock.js` | Día y hora simulados, corte |
| `src/api/stock.js` | Stock diario y saldo al día siguiente |
| `src/api/confirmar.js` | Verificación de stock y "Confirmar todo" |
| `src/api/rutas.js` | Chofer por ruta y mover pedidos |
| `src/api/hoja.js` | Hoja de ruta, adendas y despacho |
| `src/api/pedidos.js` | Anular, reprogramar, duplicados y estado tras editar |

## 9. Diferencias con proyecto_v2.md
- El duplicado se rechaza (RF-04.2), como dice v2, y además por misma OC del cliente (mejora documentada).
- La adenda la emite el asistente y la base la genera el jefe de patio (Solemne 2, D2), como en v2.
- Hay estados y acciones que v2 no contempla: Anulado, reprogramar, deshacer despacho, y Confirmado → Recibido / Modificado / Con faltante al editar.
- Es solo frontend; la arquitectura objetivo es FastAPI + PostgreSQL.

## 10. Pendiente o por decidir
- Estados posteriores al despacho (entregado, entrega parcial, rechazado) si entran al MVP.
- Importación real de portal, correo y WhatsApp: hoy solo existen en los datos de ejemplo y en la simulación de portal.
- Deuda menor: código antiguo con valores sin escapar en algunos textos; clientes referenciados por nombre y no por id.
- No se ha probado en un navegador automatizado: las pruebas son manuales con la barra demo.
