# Guía de usuario y capturas — aporte de Nancy

## Iniciar sesión

Abre la dirección de SIPDE y captura el correo y contraseña entregados por el administrador. Pulsa **Entrar a SIPDE**. Si la sesión vence, vuelve a autenticarte.

## Consultar estudiantes

En **Estudiantes**, busca por nombre o matrícula y utiliza filtros por carrera y estado. **Expediente** abre el historial del alumno. Las cuentas administradoras pueden registrar estudiantes; edición y baja dependen de las integraciones habilitadas.

Figura sugerida: **Directorio de estudiantes y formulario de registro de SIPDE.** Archivo `02_estudiantes.png`.

## Consultar historial académico

Selecciona al estudiante y revisa sus materias, periodos, notas y estados. El filtro de periodo solo modifica la tabla. La alerta inferior resume el expediente completo. Una nota vacía representa evaluación pendiente.

Figura sugerida: **Historial académico y alerta por reglas del estudiante seleccionado.** Archivo `03_historial_academico.png`.

## Revisar el panel principal

El dashboard presenta estudiantes registrados, actividad laboral y distribución de alertas y semestres. Utiliza filtros y **Actualizar indicadores**. Una alerta orienta la revisión del expediente; no equivale a una probabilidad ML.

Figura sugerida: **Panel de seguimiento con indicadores y distribución de alertas académicas.** Archivo `01_dashboard.png`.

## Consultar predicción

Las alertas del alumno se consultan en la parte superior. El formulario ML es independiente y exige las variables originales del modelo. Verifica el origen y escala de los datos antes de enviarlos. **Cargar ejemplo técnico** permite probar con una fila del dataset de referencia. La consulta base no guarda el resultado en el expediente.

Figura sugerida: **Captura de variables para consultar el modelo de predicción.** Archivo `04_prediccion.png`.

Figura sugerida: **Clase estimada y probabilidades devueltas por el modelo base.** Archivo `05_resultado_ia.png`.

## Generar reportes

En **Reportes**, selecciona filtros y descarga CSV o usa **Imprimir / guardar PDF**. El archivo corresponde a los registros visibles y a la fecha de consulta indicada. Revisa los avisos de datos parciales.

Figura sugerida: **Reporte académico con filtros y opciones de exportación.** Archivo `06_reportes.png`.

## Uso móvil y cierre

En una pantalla pequeña, pulsa **Abrir menú** para navegar. El botón de cerrar sesión está junto a los datos de la cuenta.

Figura sugerida: **Adaptación de la interfaz de estudiantes a una pantalla móvil.** Archivo `07_movil.png`.

## Para integrar el capítulo 6

Nancy aporta: descripción de las vistas, organización de componentes, captura/validación de formularios, manejo de sesión, conexión con API, presentación de resultados, reportes y evidencias. Carlos complementa servicios, BD, autorización e IA. Ambos deben distinguir funciones probadas, extensiones pendientes y limitaciones del dataset.
