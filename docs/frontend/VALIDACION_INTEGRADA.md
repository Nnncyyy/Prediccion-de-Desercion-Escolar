# Validación de la integración de INT_04 (frontend) e INT_02 (backend)

Ejecución del 26 de noviembre de 2026 (America/Mexico_City) con el commit base de INT_02 `d29567f6c96cc70771aef1a42589266e07598c4b`.

## Resultado

- Compilación TypeScript y Vite: aprobada.
- 23 comprobaciones automatizadas de navegador: aprobadas.
- La suite de INT_02 (backend) registró 310 pruebas aprobadas, 1 fallida y 2 advertencias.
- Falla: PT_11 del dashboard midió p95 = 1.2226 s, superior al límite exclusivo de 1.0 s. Las 100 solicitudes a cada una de las tres rutas medidas devolvieron HTTP 200.
- No se alteró la prueba, su umbral ni la implementación del backend.
- Se entrenó el modelo integrado en el backend para comprobar inferencia y persistencia.
- Se revisaron ocho capturas de esta versión.

## Comprobaciones del navegador

| Comprobación                                                | Estado   |
| ----------------------------------------------------------- | -------- |
| Login real y carga de más de 100 alumnos                    | Aprobada |
| Directorio paginado usa total y cambia de página            | Aprobada |
| Alta de alumno con carrera normalizada                      | Aprobada |
| Edición de alumno persiste                                  | Aprobada |
| Asignación de tutor funciona                                | Aprobada |
| Baja lógica y reactivación conservan alumno                 | Aprobada |
| Validación e importación CSV atómicas                       | Aprobada |
| Selector incluye alumnos posteriores a la página 100        | Aprobada |
| Registro de inscripción y alerta real                       | Aprobada |
| Edición de calificación y respuesta 204 al eliminar         | Aprobada |
| Seguimiento académico se guarda                             | Aprobada |
| Formulario lee 28 variables del servidor                    | Aprobada |
| Entradas faltantes no ejecutan inferencia                   | Aprobada |
| Inferencia real de dos clases queda vinculada al alumno     | Aprobada |
| Cambio de alumno limpia resultado y entradas                | Aprobada |
| Reporte utiliza API y descarga filtros actuales             | Aprobada |
| Historial ML exporta CSV desde el servidor                  | Aprobada |
| PDF omite navegación y sección de exportación ML            | Aprobada |
| Administrador crea catálogo y usuario                       | Aprobada |
| Móvil sin desbordamiento de página                          | Aprobada |
| Operador accede a captura y no a IA ni reportes             | Aprobada |
| Tutor solo ve alumnos asignados y no captura administrativa | Aprobada |
| Sin errores de ejecución en React                           | Aprobada |

## Entorno y límites

Se usaron Linux, Node.js 24.22.3, Python 3.12.14, Chromium en modo headless, una base SQLite temporal y los datos ficticios del seed de INT_02. Se agregaron alumnos ficticios para superar 100 registros y comprobar que los selectores no quedaran truncados. La inferencia usó el candidato entrenado con las funciones incluidas en el repositorio.

Las capturas de predicción utilizan un ejemplo de test del dataset de referencia, asociado a un expediente ficticio para demostrar guardado. Ese ejemplo no constituye una medición del alumno ficticio.

Esta ejecución no valida PostgreSQL, Docker, despliegue ni scripts ejecutados en Windows. Las guías de PowerShell son instrucciones para instalación local; los recorridos se probaron sobre los servicios ejecutándose en Linux. PT_12 requiere la aceptación de usabilidad del equipo.

## Evidencias

- `evidencias/pruebas_navegador.json`: resultados estructurados.
- `evidencias/pytest_backend_esta_integracion.txt`: salida de pytest; tokens temporales omitidos.
- `evidencias/rendimiento_backend_esta_integracion.json`: medición actual de PT_11.
- `capturas/`: ocho capturas nuevas.

Los informes de INT_02 en `docs/pruebas/` corresponden al commit base. Para la medición de esta integración, consulta `evidencias/rendimiento_backend_esta_integracion.json`.
