proyecto_v1 — BananOS (Solemne 1, Grupo 04, 11-nov-2026)
Fuente: Solemne1_BananOS_Grupo04.docx.pdf (subido por Gabriel 8-dic-2026). PTEC105, docente Miguel Cochea.

Contexto
Dusal Fruits & Co. (1935) importa fruta verde de Ecuador, madura en 15 cámaras (Santiago) y distribuye. Productos: plátano (extra, granel, dedos), piña (calibres 6–16), barraganete. Clientes: ~50 locales supermercado, 5 CD, ~20 clientes La Vega/Lo Valledor; envíos a Copiapó, La Serena, Concepción, Temuco. ~20 internos + 15 externos; 7 camiones propios + 6 externos. 50–70 pedidos/día, 8 rutas desde 7:00. Usa ERP Softland (facturación), Excel, GPS en algunos camiones. Canales: portal web (3–4 variantes de archivo), correo (texto/PDF), WhatsApp (texto/fotos). Stock real en pizarra. Corte 16:30, con pedidos tardíos frecuentes. Problemas: transcripción manual, errores de producto/grado/cantidad, cambios sin trazabilidad; principal reclamo: fruta fuera de grado; faltas de kilos, atrasos.

Alcance / Límites
Dentro: captura automática 3 canales, formato estándar, validación y duplicados, ingreso manual/tardío, edición con historial, stock diario por producto y grado, confirmación en tablet con faltantes/sustitutos, asignación a rutas/choferes existentes, catálogos, hoja de ruta PDF (base + adendas), registro despacho, consulta/filtrado. Fuera: crear/optimizar rutas, facturación/precios (Softland, sin integración), negociación con cliente, inventario completo, control de cámaras, GPS, sucursales regionales, administración de canales.

Objetivos específicos
1 Analizar y modelar proceso + modelo estándar de pedido (cliente, canal, fecha/hora recepción, producto, grado, cant. pedida, cant. confirmada, sustituto, fecha entrega, ruta, chofer, estado, observaciones, historial). 2 Unificar recepción. 3 Gestionar cambios, stock y sustituciones. 4 Interfaz tablet y hoja de ruta. 5 Validar con pedidos reales e implementar.

Metodología
Scrum + Kanban (4,75) vs XP (3,80) vs Cascada (2,05). Scrum: análisis, diseño, desarrollo. Kanban: pruebas (Detectado→En corrección→En verificación→Cerrado), soporte, gestión, cambios urgentes (carril límite 1). Jira. EDT: Gestión; A1–A5; D1–D5 + prueba de concepto importación; DEV1 BD, DEV2 importación/captura, DEV3 modificaciones/tardíos/stock/sustitutos, DEV4 hoja de ruta, DEV5 interfaz tablet; P1–P3; IMP1 manuales, IMP2 despliegue, IMP3 soporte.

Actores
Jefe de patio (stock, confirma, despacho, genera hoja de ruta); Asistente comercial/operacional (revisa importados, ingresa/edita, catálogos, asigna rutas, adendas, gestiona faltantes derivados); Chofer; Portal web; Servicio de correo; WhatsApp Business; Cliente (no usa el sistema).

Reglas de negocio
RN-01 pedidos día siguiente hasta hora de corte. RN-02 post-corte = tardío, va en adenda. RN-03 estados: Recibido, Con faltante, Modificado, Confirmado, Despachado; solo Confirmado→Despachado. RN-04 Con faltante = mismo producto menor cantidad; Modificado = otro producto/calibre mismas unidades. RN-05 sustituto solo si cliente aceptó (gestiona asistente). RN-06 si falta stock, jefe de patio indica si llega en el día; si no, se deriva al asistente. RN-07 stock diario solo lo registra jefe de patio. RN-08 jefe de patio marca Despachado al salir (desde 7:00). RN-09 hoja base al corte; cambios posteriores como adendas numeradas. RN-10 solo rutas/choferes existentes. RN-11 sin duplicados (cliente+producto+grado+fecha entrega).

RF
RF-01 importación portal (3–4 variantes). RF-02 captura correo/WhatsApp. RF-03 ingreso manual/tardío. RF-04 validación (cliente, producto, grado, cantidad, fecha), consulta/filtro (cliente, canal, fecha, ruta, estado), duplicados, BD única. RF-05 modificación con historial (usuario, fecha/hora, valor anterior/nuevo). RF-06 stock diario por producto y grado. RF-07 confirmación, estados y despacho. RF-08 alerta y derivación de faltantes. RF-09 asignación a rutas y catálogos. RF-10 hoja de ruta y adendas PDF.

RNF (ISO 25010)
01 confirmar ≤3 toques en tablet. 02 70 pedidos/día (picos 100), 95% consultas <2 s. 03 login y roles, auditoría 100%. 04 disponible L–V 8–17, Sáb 8–13, respaldo diario, recuperación <4 h. 05 nueva variante portal = conector nuevo sin tocar otros módulos. 06 hoja de ruta <10 s con 70 pedidos. 07 aprende en <30 min. 08 HTTPS, Ley 19.628/21.719. 09 fallas de lectura a log + revisión manual sin bloquear. 10 Chrome/Safari, tablets Android/iOS, sin instalar.

Casos de uso
CU-01 importar portal; CU-02 capturar por mensaje (gen. CU-02.1 correo, CU-02.2 WhatsApp); CU-03 validar y almacenar (include de 01, 02, 04); CU-04 ingresar/editar (asistente); CU-05 stock diario (jefe patio); CU-06 confirmar (include CU-07 verificar stock y CU-09 cambio de estado; extend CU-08 sustituto y CU-13 derivar faltante); CU-10 asignar ruta/chofer; CU-11 generar hoja de ruta (extend CU-12 adenda); CU-14 registrar despacho (include CU-09); CU-15 consultar/filtrar. Ficha CU-06: lista pedidos día siguiente → cantidad confirmada/ajustes → verifica stock → Confirmado. Alt: falta stock → alerta, "Con faltante", ¿llega en el día? sí: espera; no: deriva al asistente; acordado: sustituto (Modificado) o menor cantidad (Con faltante) → confirma. Ficha CU-11: post-corte, fecha → reúne confirmados → agrupa por ruta/chofer → vista previa con totales → confirma → PDF base. Alt: sin confirmar/sin ruta se listan aparte; cambios post-corte → adenda (CU-12).