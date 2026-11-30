# Guiones de comprobación de INT_04 (frontend)

Sigue el [manual de usuario](MANUAL_USUARIO.md) para el recorrido manual y consulta el [contrato HTTP](../contrato-api.md) para comprobar las respuestas de la API. Registra la fecha, el commit, la cuenta y su rol, la entrada, el resultado esperado, el resultado observado y la captura de cada caso.

| Área           | Casos mínimos                                                                                            |
| -------------- | -------------------------------------------------------------------------------------------------------- |
| Sesión         | Login válido/inválido, cierre, sesión vencida y cambio de contraseña                                     |
| Alumnos        | Alta, duplicado, edición, búsqueda, filtros, paginación, baja y reactivación                             |
| Tutor          | Asignar y retirar; confirmar alcance con las dos cuentas de tutor                                        |
| Historial      | Nota válida/fuera de rango, pendiente, duplicada, edición, eliminación y cambio de alumno                |
| Seguimiento    | Guardar observación/acuerdo y consultar persistencia                                                     |
| IA             | Esquema de servidor, faltantes/sobrantes/rangos, inferencia, versión, guardado vinculado e independiente |
| Reportes       | Filtros, ausencia de notas, CSV coincidente, historial ML por fechas e impresión                         |
| CSV            | Plantillas de estudiantes e inscripciones en Administración, dry_run sin cambios, aplicación, errores y lote atómico |
| Administración | Crear usuario/catálogo, cambiar rol/estado y consultar bitácora                                          |
| Roles          | Mi sesión para los tres roles, Administración solo para admin, operador sin IA ni reportes, tutor con acceso solo a sus alumnos |
| Presentación   | Móvil, teclado, avisos y estados de carga/error                                                          |

El [plan PT_01–PT_14](../pruebas.md) incluye la suite de INT_02 (backend) y la prueba de usabilidad PT_12. La [validación integrada](VALIDACION_INTEGRADA.md) enumera los 23 casos automatizados ejecutados. Cada caso manual adicional requiere su propia ejecución.
