# Guiones de comprobación de Nancy

Usa `INICIAR_AQUI_NANCY.md`, sección 8, para el recorrido manual. Registra por caso: fecha, commit, cuenta/rol, entrada, resultado esperado, resultado observado y captura.

| Área           | Casos mínimos                                                                                            |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| Sesión         | Login válido/inválido, cierre, sesión vencida y cambio de contraseña                                     |
| Alumnos        | Alta, duplicado, edición, búsqueda, filtros, paginación, baja y reactivación                             |
| Tutor          | Asignar y retirar; confirmar alcance con las dos cuentas de tutor                                        |
| Historial      | Nota válida/fuera de rango, pendiente, duplicada, edición, eliminación y cambio de alumno                |
| Seguimiento    | Guardar observación/acuerdo y consultar persistencia                                                     |
| IA             | Esquema de servidor, faltantes/sobrantes/rangos, inferencia, versión, guardado vinculado e independiente |
| Reportes       | Filtros, ausencia de notas, CSV coincidente, historial ML por fechas e impresión                         |
| CSV            | Plantilla, dry_run sin cambios, aplicación, errores y lote atómico                                       |
| Administración | Crear usuario/catálogo, cambiar rol/estado y consultar bitácora                                          |
| Roles          | Operador sin IA/reportes; tutor sin captura administrativa ni alumnos ajenos                             |
| Presentación   | Móvil, teclado, avisos y estados de carga/error                                                          |

El plan PT_01–PT_14 vigente de Carlos se conserva en `docs/pruebas.md`. Estas comprobaciones complementan su suite y no sustituyen PT_12 de usabilidad. Los 23 casos automatizados ejecutados están enumerados en `VALIDACION_INTEGRADA.md`; los casos manuales adicionales no se declaran aprobados sin ejecutarlos.
