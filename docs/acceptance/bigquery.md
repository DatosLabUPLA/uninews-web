# Aceptación de BigQuery y Analítica

Estado: `not_executed` (preparación local completada, pendiente de carga real por decisión del operador).

El estado `not_executed` se refiere al flujo analítico de la aplicación (outbox, lotes y merge). La carga descrita en la sección siguiente es otro flujo, independiente, y sí se ejecutó.

## Carga de la base DatosLab adaptada (ejecutada el 15-11-2026)

Se cargaron en BigQuery las tres tablas de noticias de `data/datoslab/db.sqlite3`: la estructura de la base DatosLab, con el cuerpo de la noticia como columna opcional `cuerpo` al final de `news_noticia`.

La primera carga del día usó una tabla aparte, `news_cuerpo`. A pedido del usuario se reemplazó por la columna: los 23 cuerpos se movieron, la tabla se eliminó en la base local (con respaldo en `data/datoslab/respaldos/`) y en BigQuery. La evidencia de abajo corresponde al estado final.

- **Destino:** dataset `uninews`, región `southamerica-west1`, en el proyecto de Google Cloud del usuario. El dataset no existía y se creó para esta carga.
- **Método:** `python -m analytics.datoslab` genera un NDJSON y un esquema por tabla; `bq load --replace` carga cada uno directamente desde el archivo local, sin bucket. Repetir la carga reemplaza las tablas y no duplica filas.
- **Excluido a propósito:** las tablas de Django con correos, usuario y sesiones (`core_email`, `auth_*`, `django_*`).

Evidencia observada:

- [x] El dataset tiene exactamente tres tablas: `news_region`, `news_universidad` y `news_noticia`.
- [x] `news_noticia` tiene 14 columnas en BigQuery: las 13 originales en el mismo orden y `cuerpo` (`STRING`, opcional) al final.
- [x] Las 13 columnas originales de las 88.997 noticias locales son idénticas a las de la base de origen.
- [x] Conteos en BigQuery iguales a los locales: `news_region` 16, `news_universidad` 22, `news_noticia` 88.997, de las cuales 23 tienen cuerpo.
- [x] Contenido igual en ambos lados: fechas de 2017-04-26 a 2026-11-10, ninguna noticia sin fecha, 19.140.636 caracteres de bajada y 91.868 de cuerpo.
- [x] Primera tanda del scraper (500 noticias más recientes, 15-11-2026): 499 cuerpos guardados y 1 enlace caído, en 14 minutos. Tras recargar, BigQuery y la base local coinciden en 522 noticias con cuerpo y 1.977.619 caracteres.
- [ ] Faltan 88.455 noticias por intentar. Se continúa con `backend/scripts/news_bodies.py fill` por tandas y repitiendo la carga.

Para repetir la carga, desde la raíz y con sesión iniciada en `gcloud`:

```powershell
Remove-Item data/datoslab/bigquery -Recurse
.\.venv\Scripts\python.exe -m analytics.datoslab --db data/datoslab/db.sqlite3 --output data/datoslab/bigquery
foreach ($t in 'news_region','news_universidad','news_noticia') {
  bq --project_id=<ID del proyecto> --location=southamerica-west1 load --replace --source_format=NEWLINE_DELIMITED_JSON "uninews.$t" "data/datoslab/bigquery/$t.ndjson" "data/datoslab/bigquery/$t.schema.json"
}
```

## Resumen

- Contratos analíticos y esquema NDJSON: implementados y verificados con tests (`NEWS_COLUMNS`).
- Generador de lotes inmutables y manifiesto: implementado en `analytics/exporter.py`.
- Integración transaccional con eventos (`AnalyticsOutbox`): verificado en migraciones `0004_analytics.py`.
- Sink y adaptador BigQuery: `analytics/bigquery_sink.py` implementa `render_merge_sql` y verificación de precedencia por `record_version`.
- La carga real requiere recursos GCP activos (dataset BigQuery y bucket GCS) configurados por el administrador.
