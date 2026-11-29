# Contrato vigente de integración

Base: commit `d29567f6c96cc70771aef1a42589266e07598c4b`. Los contratos completos se conservan en `docs/contrato-api.md`, `docs/contrato-ml.md` y `docs/openapi.json`. Esta integración utiliza las rutas de esos documentos.

| Función              | Ruta y contrato                                                                      |
| -------------------- | ------------------------------------------------------------------------------------ |
| Listado paginado     | `GET /api/students?skip=0&limit=20`; total en `X-Total-Count`                        |
| Edición              | `PATCH /api/students/{id}`                                                           |
| Baja / reactivación  | `POST /api/students/{id}/deactivate` con `status` y `reason`; `/reactivate`          |
| Asignación           | `PUT /api/students/{id}/tutor` con `tutor_id`                                        |
| Catálogos            | `/api/careers`, `/api/periods`, `/api/subjects`                                      |
| Notas                | `POST /api/enrollments`; `PATCH` y `DELETE /api/enrollments/{id}`                    |
| Seguimiento          | `GET/POST /api/students/{id}/followups`                                              |
| Esquema y modelo     | `GET /api/ml/schema` y `/api/ml/model`                                               |
| Predicción           | `POST /api/ml/predict` con `features` y `student_id` opcional                        |
| Historial            | `GET /api/students/{id}/predictions?skip=0&limit=20`                                 |
| Dashboard            | `GET /api/dashboard`, indicadores agregados del backend                              |
| Reporte de alumnos   | `GET /api/reports/students` con filtros de carrera/estado/alerta                     |
| Exportación ML       | `GET /api/reports/predictions.csv` con alumno y fechas opcionales                    |
| Importación          | `POST /api/import/students` y `/api/import/enrollments`, multipart `file`, `dry_run` |
| Plantillas           | `GET /api/import/templates/{kind}`                                                   |
| Usuarios / auditoría | `/api/users`, `/api/audit`                                                           |

## Modelo

El formulario se construye con `schema.columns`, sin asumir un número fijo de entradas. La configuración incluida por Carlos tiene 28 campos y clases `Dropout` y `No_Dropout`. Los ejemplos de frontend se copiaron de sus ejemplos oficiales de test. Solo se cargan si sus nombres de columnas coinciden con el esquema activo. Las probabilidades se obtienen de la API, no del JSON de ejemplo.

`PredictionRecord` usa `predicted_class`, `probability_dropout`, `risk_category`, `model_version` y `created_at`. La inferencia nueva devuelve `prediction_id`, `clase_predicha`, `probabilidades`, `modelo` y los demás campos del contrato.

## Roles

| Rol      | Interfaz                                                                        |
| -------- | ------------------------------------------------------------------------------- |
| admin    | Gestión completa, usuarios, catálogos, CSV, auditoría, IA y reportes            |
| operador | Captura/edición de alumnos e inscripciones; consulta de expedientes y dashboard |
| tutor    | Consulta de alumnos asignados, seguimiento, IA y reportes de su alcance         |

La API sigue siendo la autoridad para permisos y alcance. Los filtros y las opciones del menú no sustituyen esa validación.

## Notas de integración

- El directorio usa paginación real. Los selectores recorren las páginas de alumnos, por lo que no se truncan en los primeros 100. Para volúmenes institucionales mayores conviene sustituir esos selectores completos por búsqueda remota.
- El dashboard consulta un endpoint agregado: se eliminó el recorrido de peticiones de alerta por cada estudiante.
- El CSV académico se construye a partir de las filas reales de la API de reportes e incluye todos los filtros visibles. El historial ML se descarga directamente del servidor.
- Se procesa correctamente `204 No Content` al eliminar inscripciones.
- La importación distingue validación sin guardar de aplicación y respeta su comportamiento atómico.
- Los errores 422 de ML se muestran con sus campos y problemas.
