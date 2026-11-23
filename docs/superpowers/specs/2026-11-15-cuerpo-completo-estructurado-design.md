# Diseño: cuerpo completo y estructurado de las noticias

**Fecha:** 2026-11-15
**Estado:** En pausa, no aprobado. El 15-11-2026 el usuario entregó la base de datos de su profesor guía (`db_export_ezquiel/db.sqlite3`) y pidió que el resultado siga esa estructura con una tabla nueva para el cuerpo. La parte de extracción (secciones 5.1 y 5.3) sigue siendo válida; la parte de almacenamiento, API y frontend (secciones 5.2, 5.5 y 5.6) debe replantearse sobre esa estructura.
**Documentos base:** [AGENTS.md](../../../AGENTS.md), [especificación funcional](2026-09-06-uninews-python-openrouter.md), [roles de agentes](2026-09-06-agent-roles.md).
**Proyecto hermano, fuera de este documento:** cobertura de las 21 universidades leyendo cada portal oficial. Se diseña después de este, para validar las fuentes nuevas una sola vez con el extractor definitivo.

Este documento es también la **propuesta de cambio de contrato** que exige la regla de colaboración 3 de `AGENTS.md` antes de modificar `shared/` y de agregar una migración.

---

## 1. Intención

El usuario pidió: "que se extraiga todo, toda la noticia, pero en especial el cuerpo". Quiere que una noticia leída en UniNews sea la noticia completa del sitio de la universidad, no una versión aplanada.

### Qué pasa hoy (medido el 15-11-2026 sobre 68 documentos guardados en `data/collector-datoslab/collector.db`)

- El texto del cuerpo se captura casi completo: entre 96 % y 100 % del texto del contenedor en las 11 fuentes activas.
- De 43 entregas, en 35 el modelo seleccionó el 100 % de los bloques del cuerpo y en 8 su respuesta fue rechazada (`invalid_output`); esas 8 quedaron en revisión sin categoría ni fecha.
- Se pierde la **estructura**: `collector/documents.py` recoge `p, h2, h3, li, blockquote, figcaption` como bloques de texto plano y `shared/validation.py:select_body` los une con dos saltos de línea. Subtítulos, listas y citas llegan como párrafos iguales; negritas y enlaces desaparecen. En el corpus hay 75 subtítulos `h2`/`h3`, 105 ítems de lista, 481 enlaces y 459 negritas.
- Se pierde algo de **texto**: 24 subtítulos `h4`/`h5`, 2 tablas y texto suelto dentro de `div` sin `<p>` (18 casos).
- Hay **texto duplicado**: cuando un bloque capturado está dentro de otro (por ejemplo `h3` dentro de `li`, `p` dentro de `p`), el texto entra dos veces. Son 8.152 caracteres repetidos en 11 documentos de UCSC, UdeC, UCT y ULagos.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**

1. El cuerpo publicado contiene todo el texto editorial del contenedor del artículo, sin duplicados.
2. Cada noticia nueva guarda además una versión estructurada del cuerpo: subtítulos, listas ordenadas y no ordenadas, citas, pies de foto, tablas, enlaces, negritas y cursivas.
3. El lector del portal y el lector del chat muestran esa estructura. Las noticias ya publicadas se ven exactamente igual que hoy.
4. Los documentos descargados que todavía no se han entregado se reconstruyen con el parser nuevo, sin volver a descargar.

**No-objetivos**

- Reprocesar las noticias y revisiones ya entregadas (ver decisión abierta en la sección 8).
- Imágenes del cuerpo y galerías: etapa siguiente acordada con el usuario. La imagen principal no cambia.
- Videos e `iframe` incrustados.
- Autor, etiquetas y otros metadatos nuevos.
- Ajustar el contenedor (`content_selector`) de cada universidad o excluir bloques de "noticias relacionadas": pertenece al proyecto de las 21 universidades.
- Cambiar el modelo, el prompt o el presupuesto del LLM, o investigar la tasa de `invalid_output`.

**Anti-objetivos** (harían fracasar el trabajo aunque "funcione")

- Que el modelo o el parser redacten, resuman o reordenen el cuerpo. El texto sigue siendo el original (regla de producto 5).
- Mostrar HTML de terceros en el portal o abrir una vía de inyección de scripts o de enlaces `javascript:`.
- Invalidar las revisiones, entregas y noticias ya almacenadas, o cambiar sus hashes.
- Empeorar la búsqueda, el chat o la analítica metiendo marcadores y URLs en el texto que consumen.
- Publicar automáticamente algo que hoy iría a revisión editorial.

## 3. Restricciones

- Modelo fijo `nvidia/nemotron-3.5-super-vl:free` con precio máximo cero (regla de producto 2).
- El recolector solo importa `shared/`, nunca `backend/`.
- Una sola migración, aditiva y con columna anulable, ensayada sobre una copia (regla de colaboración 9).
- Pruebas con fixtures y `MockTransport`; la suite habitual no toca universidades ni OpenRouter (regla de colaboración 7).
- El usuario sube los cambios a Git manualmente: no se hacen commits, push ni PR.
- No se agregan dependencias nuevas de Python ni de npm.
- El trabajo parte del árbol actual, no de `HEAD`: hay cambios sin commit en `collector/openrouter.py`, `collector/pipeline.py`, `src/components/ChatInterface.tsx` y `tests/unit/test_openrouter_extraction.py`, y `collector/prompts/extract-v2.txt` está sin seguimiento.

## 4. Enfoques considerados

| Enfoque | Qué es | Ventajas | Costos |
| :--- | :--- | :--- | :--- |
| **A. Versión estructurada en un campo aparte** (elegido) | `content` sigue siendo texto plano. Un campo nuevo, `content_markdown`, guarda el mismo cuerpo con Markdown ligero y solo lo usan los lectores. | Búsqueda, chat, analítica y evaluación no cambian; las noticias antiguas no pasan por el renderizador; no hay que escapar nada para los consumidores de texto. | Una migración aditiva y un campo nuevo en la API. |
| B. Markdown dentro de `content` | Reemplazar el texto plano por Markdown. | Sin migración. | Mete URLs y marcadores en la búsqueda (`LIKE` sobre `content`), en el contexto recortado del chat y en BigQuery; una frase que cruce una negrita deja de encontrarse; un texto antiguo con `*` o `-` se dibujaría mal. |
| C. Bloques estructurados en la API | Columna JSON con bloques tipados que el lector dibuja uno a uno. | Separación limpia. | Cambio mayor de `NewsResponse` y del panel de revisión. |
| D. HTML saneado | Guardar el HTML original filtrado. | Máxima fidelidad visual. | Superficie de inyección, dependencia nueva y rompe el modelo de bloques de evidencia. |

El usuario delegó la elección ("la mejor opción"). Se elige **A**. La primera versión de este documento elegía B; la revisión independiente mostró que B degradaba la búsqueda, el chat y la analítica, y por eso se cambió. Es una decisión del diseñador, no una preferencia expresada por el usuario.

## 5. Diseño

### 5.1 Parser `blocks-v2` (`collector/documents.py`)

Recorre el contenedor en orden de documento y emite **un bloque por unidad editorial hoja**:

| Rol | Origen | Notas |
| :--- | :--- | :--- |
| `paragraph` | `p`, y texto suelto directo en `div`, `section`, `dd`, `dt` | El texto suelto solo se emite si tiene 40 caracteres o más, para no capturar fechas, etiquetas o botones. |
| `heading` | `h2` a `h6` | Guarda el nivel original. |
| `list_item` | `li` | Guarda si la lista es ordenada. Las listas anidadas se aplanan en orden. |
| `quote` | párrafos dentro de `blockquote` | Un bloque por párrafo citado. |
| `caption` | `figcaption` | |
| `table` | `table` | Siempre un solo bloque atómico: nunca se descompone, aunque sus celdas tengan `<p>` u otros bloques. El contenido de cada celda se aplana a texto, sin umbral de longitud. |

Reglas:

- **Sin duplicados por anidamiento:** salvo las tablas, si un elemento de bloque contiene otros elementos de bloque no se emite como unidad; se emiten sus hijos y, si corresponde, su texto directo. Ningún texto entra dos veces.
- **Deduplicación:** solo contra los bloques de título y fecha, para que el titular no se repita en el cuerpo. Ya no se descartan párrafos por ser iguales a otro párrafo.
- **Exclusiones:** `script, style, noscript, nav, footer, form` (como hoy), más `button` y comentarios HTML.
- **Formato en línea:** dentro de cada bloque, `a[href]` con URL absoluta `http`/`https` (resuelta contra la URL del artículo) se conserva como enlace; `strong`/`b` como negrita; `em`/`i` como cursiva. Los enlaces con otros esquemas se dejan como texto.
- El documento se marca con `parser_version="blocks-v2"`.

### 5.2 Contrato (`shared/contracts.py`)

`TextBlock` gana campos opcionales, con valor por defecto `None`:

- `role`: `"paragraph" | "heading" | "list_item" | "quote" | "caption" | "table"`.
- `level`: entero 2–6, solo para `heading`.
- `ordered`: booleano, solo para `list_item`.
- `markdown`: el bloque con su formato en línea. `text` sigue siendo el texto plano y es la evidencia que ve el modelo.

`ArticleFields` gana `content_markdown: str | None = None`.

Compatibilidad obligatoria:

- **Los campos nuevos se omiten de la serialización cuando valen `None`**, tanto en `TextBlock` como en `ArticleFields`. Así no cambian `document_digest`, `payload_digest` (idempotencia en `backend/services/ingestion.py` y en el `outbox` del recolector) ni el payload del LLM para ningún documento o entrega `blocks-v1` existente. Sin esto, reintentar una entrega antigua daría `409 delivery_id_content_collision`.
- Un documento `blocks-v1` sigue validando y se materializa exactamente como hoy, con `content_markdown` ausente.
- La API debe desplegarse con este contrato antes de que un recolector actualizado le entregue documentos `blocks-v2`, porque los modelos son estrictos. Si el orden se invierte, el recolector recibe 422, lo trata como `api_unavailable` y reintenta cada 5 minutos sin perder datos.

### 5.3 Materialización (`shared/validation.py`)

`materialize` produce dos versiones del cuerpo a partir de los mismos bloques seleccionados:

- **`content`:** texto plano, igual que hoy: los `text` de los bloques unidos con una línea en blanco. El `text` de una tabla son sus filas en líneas separadas, con las celdas separadas por ` | `.
- **`content_markdown`:** solo cuando el documento es `blocks-v2`:
  - `heading` → `## `, `### ` o `#### ` (nivel 2, 3, y 4 o superior).
  - `list_item` → `- ` o `1. `; los ítems consecutivos de una misma lista van en líneas seguidas.
  - `quote` → `> `.
  - `caption` → párrafo en cursiva.
  - `table` → tabla Markdown.
  - `paragraph` → su `markdown`.
  - Los bloques se separan con una línea en blanco.

**Escapado:** al generar `markdown` y al anteponer marcadores, se escapa con barra invertida el texto original que por sí mismo parecería Markdown.

**Propiedad que debe cumplirse y probarse:** al quitar el marcado de `content_markdown` se obtienen, en el mismo orden, exactamente los `text` de los bloques seleccionados; es decir, el mismo texto que `content`.

`validate_article` extiende `selection_text_mismatch` a `content_markdown`. `collector/documents.py:baseline_extract` (camino cuando el LLM rechaza) usa la misma materialización.

### 5.4 LLM (`collector/openrouter.py`)

- `extraction_payload` envía por bloque **explícitamente** solo `id`, `kind` y `text`, en lugar de volcar el bloque completo. El modelo no recibe formato y su tarea no cambia.
- `PROMPT_VERSION` se mantiene en `extract-v2` y el archivo de prompt no cambia.
- La validación existente sigue exigiendo que el modelo seleccione todos los bloques esperados (`body_coverage_mismatch`).
- `max_tokens` sigue en 512. Hoy el documento más largo tiene 41 bloques de cuerpo y cabe. El constructor repite la medición con el parser nuevo sobre el corpus guardado y solo sube el límite si algún documento real no cabe, dejando la medición en la entrega.

### 5.5 Backend

- **Migración `0007`:** agrega `news.content_markdown`, texto anulable. `downgrade` la elimina. Se ensaya sobre una copia de `data/backend/university_news.db` con `backup_sqlite`.
- **Ingesta (`backend/services/ingestion.py`):** al publicar o aprobar, copia `content_markdown` junto con `content`.
- **Edición editorial:** si el cuerpo aprobado o editado difiere del `content` de la revisión, `content_markdown` se guarda como `NULL` y el lector muestra el texto editado en plano. Lo mismo al crear o editar una noticia manual desde el panel.
- **API:** `NewsResponse` expone `content_markdown` como campo opcional. No cambian rutas ni otros campos.
- Búsqueda, chat (`backend/rag/news_assistant.py`), analítica y `evaluation/` siguen usando `content` y no se tocan.

### 5.6 Frontend (`src/`)

- El lector de `src/components/NewsPage.tsx` y el panel de artículo de `src/components/ChatInterface.tsx` dibujan `content_markdown` cuando existe. Cuando no existe, conservan el camino actual de párrafos planos sin pasar por el renderizador, de modo que las noticias antiguas no cambian.
- El renderizador de `src/components/MarkdownMessage.tsx` gana un modo artículo que:
  - dibuja tablas y respeta los escapes con barra invertida;
  - admite formato anidado, por ejemplo un enlace dentro de una negrita;
  - **no** convierte un párrafo enteramente en negrita en un encabezado en mayúsculas, como hace hoy para el chat (el corpus tiene 121 párrafos así);
  - limita los enlaces a `http`/`https` con `rel="noopener noreferrer nofollow"`;
  - dibuja los subtítulos del cuerpo por debajo del título de la noticia, visual y semánticamente.
- El comportamiento del renderizador en los mensajes del chat no cambia.
- El panel de revisión sigue editando `content` en texto plano.
- Ningún listado muestra `content` (las tarjetas usan `summary`), así que no hay extractos que limpiar.

### 5.7 Reconstruir lo descargado y no entregado (`collector/__main__.py`, `collector/store.py`)

Nuevo comando `python -m collector reparse --backup <ruta>`:

1. Crea un respaldo verificado de `collector.db` (el destino no debe existir), igual que `reprocess-model-failures`.
2. Para cada ítem que tiene HTML guardado y **nunca fue entregado**, reconstruye el documento con el parser nuevo y lo deja en espera del LLM. Hoy son 25 ítems, que ya estaban en esa espera.
3. Usa la configuración de fuente que está en `source_cache` y estampa su revisión; omite e informa los ítems cuya fuente no está en caché.
4. No descarga nada y no altera el presupuesto ni el orden de la cola.

Los ítems ya entregados no se tocan. Motivos: `outbox.item_id` es único y `save_delivery` ignora una segunda entrega del mismo ítem; cada revisión pendiente recibiría una segunda pendiente para la misma noticia; y una aprobación manual bloquea la noticia.

El comando se implementa y se prueba con fixtures. **Ejecutarlo sobre los datos reales es una acción aparte que decide el usuario.**

## 6. Pruebas y aceptación

**Pruebas automáticas (fixtures)**

- Parser: un caso por estructura (subtítulos `h2`–`h6`, listas ordenadas y no ordenadas, cita con varios párrafos, tabla con `<p>` en las celdas, pie de foto, texto suelto en `div` por encima y por debajo del umbral, bloques anidados, enlaces relativos y absolutos, negritas y cursivas, esquemas de enlace no permitidos).
- Contrato: un documento y una entrega `blocks-v1` conservan `document_digest`, `payload_digest` y su materialización.
- Materialización: la propiedad de la sección 5.3, incluido texto con caracteres Markdown.
- LLM: el payload contiene solo `id`, `kind` y `text` por bloque.
- Pipeline: una entrega `blocks-v2` de extremo a extremo con `MockTransport`, y el camino de rechazo del LLM.
- Backend: migración `0007` arriba y abajo; publicar, aprobar sin editar (conserva `content_markdown`) y aprobar editando (lo deja en `NULL`).
- Reconstrucción: `reparse` sobre una cola de prueba, con respaldo, sin red, sin tocar ítems entregados.
- Frontend: la spec e2e del lector comprueba subtítulo, lista, cita, tabla y enlace dibujados, y que una noticia sin `content_markdown` se ve como antes. Las e2e se ejecutan con `npx playwright test`.

**Criterios de aceptación sobre el corpus guardado** (medición de solo lectura sobre una copia de los 68 documentos)

1. Cero caracteres duplicados por anidamiento (hoy 8.152).
2. Todo subtítulo, ítem de lista, cita, pie de foto y tabla del contenedor aparece en un bloque con su rol.
3. El texto capturado por documento no baja respecto del parser actual, descontando los duplicados eliminados.
4. La entrega incluye la lista de bloques de texto suelto nuevos, para revisar que no entra ruido.

**Comprobaciones finales:** `pytest -q`, `npm run lint`, `npm run typecheck`, `npm run build` y las e2e, informando lo que pasó y lo que no pudo verificarse. Hay una e2e que ya falla antes de este trabajo (`tests/e2e/admin-collection.spec.ts:54`, mensaje de clave inválida desactualizado); no es parte de este alcance.

## 7. Qué queda a criterio de quien construye

- La forma interna del recorrido del árbol HTML y de las funciones auxiliares.
- El algoritmo exacto de escapado, mientras se cumpla la propiedad de la sección 5.3.
- Si el modo artículo vive dentro de `MarkdownMessage.tsx` o se extrae una pieza compartida.
- Los nombres de las pruebas y de los fixtures.
- El detalle de estados de la cola que usa `reparse`, siguiendo el patrón de `requeue_model_failures`.

## 8. Decisiones

**Tomadas por el diseñador, para que el usuario las revise**

1. Enfoque A: versión estructurada en `content_markdown`, con `content` en texto plano.
2. Umbral de 40 caracteres para capturar texto suelto fuera de párrafos.
3. Una tabla es un solo bloque atómico.
4. El modelo no recibe el formato; sigue seleccionando sobre texto plano y no cambia la versión de prompt.
5. Una edición editorial del cuerpo descarta la versión estructurada de esa noticia.
6. Las listas anidadas se aplanan.
7. `reparse` se entrega como comando, pero no se ejecuta sobre los datos reales sin indicación del usuario.

**Abierta, del usuario**

- **Noticias ya entregadas:** este diseño no las reprocesa; las 16 publicadas quedan en texto plano, como se ven hoy, y la estructura aplica a todo lo que se recoja desde ahora. Reprocesarlas también es posible, pero duplicaría las 26 revisiones pendientes y exige cambiar cómo el backend reemplaza revisiones.

## 9. Riesgos conocidos

- **Rechazos del modelo:** 8 de 43 entregas terminaron en `invalid_output`. Este diseño no cambia esa tasa; conviene investigarla aparte, porque cada rechazo deja una noticia sin categoría ni fecha en revisión.
- **Ruido en contenedores amplios:** las fuentes que usan `main` como contenedor (UCSC, UdeC, UTA) incluyen listas de noticias relacionadas. Este diseño no las quita; las mostrará como listas. Se corrige al ajustar cada fuente en el proyecto de universidades.
- **Panel de revisión:** `src/components/admin/ReviewPanel.tsx` lee `doc.url`, que no existe (el campo es `canonical_url`), y por eso muestra siempre "Origen no informado". Es un defecto previo, fuera de este alcance.
- **Base de producción:** la ausencia de patrones Markdown en noticias antiguas se comprobó solo en la base local.
