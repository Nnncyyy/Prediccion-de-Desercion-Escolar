# Pruebas de aceptación del frontend

Estos casos son auxiliares de Nancy. Leonardo debe relacionarlos con los PT_01–PT_14 del documento oficial; no se renumeran ni se dan por aprobados aquellos guiones sin consultar sus especificaciones.

| Caso auxiliar | Acción                                  | Resultado esperado                                     |
| ------------- | --------------------------------------- | ------------------------------------------------------ |
| FE_PT_01      | Login correcto e incorrecto             | Entra con cuenta válida; muestra error con la inválida |
| FE_PT_02      | Cerrar sesión / recibir 401             | Elimina sesión de la pestaña y vuelve al login         |
| FE_PT_03      | Alta y recarga de alumno                | El alumno permanece porque se guarda en backend        |
| FE_PT_04      | Repetir matrícula                       | Muestra conflicto y no duplica                         |
| FE_PT_05      | Búsqueda y filtros                      | Tabla coincide con nombre, matrícula, carrera y estado |
| FE_PT_06      | Registrar materia y nota                | Se muestran materia, periodo, nota y estado            |
| FE_PT_07      | Cambiar de alumno o limpiar selector    | No conserva notas ni alertas del alumno anterior       |
| FE_PT_08      | Alumno sin notas                        | Alerta `sin_datos`; no se presenta como bajo riesgo    |
| FE_PT_09      | Predicción con campos incompletos       | Muestra variables pendientes sin enviar inferencia     |
| FE_PT_10      | Predicción con ejemplo y modelo real    | Muestra clase y tres probabilidades del backend        |
| FE_PT_11      | Cambiar entradas / modelo no disponible | Invalida resultado anterior; muestra el error 503      |
| FE_PT_12      | Reporte con filtros y CSV               | Descarga solo las filas filtradas; texto escapado      |
| FE_PT_13      | Impresión y móvil                       | PDF legible; sin menú impreso; no desborda a 390 px    |
| FE_PT_14      | Backend apagado o error de consulta     | Muestra error y permite reintentar; no inventa valores |

## Pendientes de prueba conjunta con Carlos

- Edición, baja lógica y consulta de inactivos.
- Catálogos de carreras y periodos.
- Importación CSV, filas inválidas, duplicados y resultado parcial.
- Lectura y persistencia del historial de predicciones.
- Permisos reales de cada rol y rechazo desde la API.
- PostgreSQL, migraciones y despliegue del equipo.
- Esquema/variables del modelo definitivo y escalas institucionales.

Registrar por ejecución: caso, versión/commit, fecha, responsable, datos de entrada, resultado esperado, resultado observado, captura e incidencia. Las capturas de referencia del paquete no sustituyen los resultados de la versión final.

## Correspondencia con el plan encontrado en el ZIP base

El archivo `docs/pruebas.md` del ZIP base enumera PT_01–PT_09. En la organización actual del equipo se mencionan PT_01–PT_14; Leonardo debe completar o aportar esa versión extendida. No se inventan aquí las cinco especificaciones ausentes.

| Plan base | Cobertura frontend relacionada |
|---|---|
| PT_01 Login | FE_PT_01 y FE_PT_02 |
| PT_02 Alumnos | FE_PT_03 y FE_PT_04 |
| PT_03 Calificaciones | FE_PT_06; completar fuera de rango en API |
| PT_04 IA | FE_PT_10 para inferencia; Carlos documenta entrenamiento y métricas |
| PT_05 Alertas | FE_PT_08 e indicadores; Carlos prueba reglas |
| PT_06 Dashboard | FE_PT_12 y verificación de indicadores contra BD |
| PT_07 Seguridad | FE_PT_02; Carlos prueba autorización de endpoints |
| PT_08 Integración | FE_PT_03, FE_PT_06 y FE_PT_10 |
| PT_09 Instalación | Procedimiento de LEEME_PRIMERO y manual de Carlos |
