# Manual de usuario — versión integrada

## Acceso

Abre SIPDE e inicia sesión con una cuenta existente. La sesión muestra tu rol. Al vencer vuelve al login. El menú se ajusta a permisos de administrador, operador o tutor.

## Estudiantes

Busca por nombre o matrícula y filtra por carrera o estado. Cambia de página con Anterior/Siguiente. Administrador y operador registran y editan alumnos. El administrador puede asignar tutor, registrar baja y reactivar. Los expedientes permanecen al dar de baja.

**Figura 1.** Directorio paginado y formulario de estudiantes. `capturas/02_estudiantes.png`.

## Historial académico y seguimiento

Selecciona un alumno. Consulta las materias por periodo. Captura inscripciones con periodo del catálogo o código textual; registra notas entre 0 y 10 o deja pendiente. Las cuentas de captura pueden editar notas y eliminar una inscripción tras confirmación. La alerta inferior considera todo el expediente. Administrador y tutor pueden guardar observaciones y acuerdos.

**Figura 2.** Historial, alerta por reglas y seguimiento académico. `capturas/03_historial_academico.png`.

## Dashboard

Las tarjetas y alertas se calculan en el servidor con el alcance de tu cuenta. Los filtros de distribución por semestre solo afectan la distribución y la lista de expedientes, como indica la pantalla. Actualizar indicadores vuelve a consultar la API.

**Figura 3.** Dashboard con indicadores agregados del backend. `capturas/01_dashboard.png`.

## Predicción

Selecciona un alumno, revisa su alerta y captura las variables que solicita el esquema activo del modelo. La casilla de vinculación guarda la evaluación en su expediente. Si no se vincula, queda como consulta independiente. Los ejemplos técnicos son filas del dataset de test y sirven para demostrar la integración con alumnos ficticios; no describen a esos alumnos. La salida muestra clase, probabilidades, categoría, versión e ID guardado. No_Dropout no equivale a graduación asegurada.

**Figura 4.** Formulario generado con el esquema del modelo. `capturas/04_prediccion.png`.

**Figura 5.** Resultado de inferencia real con identificador persistido. `capturas/05_resultado_ia.png`.

## CSV y reportes

Solo un administrador puede importar. Descarga la plantilla, selecciona el CSV, valida y revisa errores antes de confirmar la importación. Si hay errores no se aplica el lote.

Administrador y tutor pueden consultar reportes de su alcance. El CSV académico coincide con los filtros de la tabla. Para PDF utiliza el cuadro de impresión. La exportación de historial ML tiene sus propios filtros de alumno y fechas y se genera en el servidor.

**Figura 6.** Reporte académico y exportaciones. `capturas/06_reportes.png`.

## Mi sesión y administración

Mi sesión permite cambiar contraseña y cerrar sesión. El administrador encuentra ahí usuarios, roles, catálogos y bitácora. Se protege su propia cuenta frente a desactivación o cambio de rol desde esos controles. El servidor valida también las restricciones.

**Figura 7.** Administración de usuarios, catálogos y actividad. `capturas/08_administracion.png`.

## Móvil

Abre el menú con el icono superior. Las tablas se pueden desplazar horizontalmente dentro de su contenedor.

**Figura 8.** Interfaz de estudiantes adaptada a móvil. `capturas/07_movil.png`.

## Aportación al capítulo 6

Nancy documenta componentes, vistas, validación, cliente API, permisos visuales, formulario dinámico, paginación, reportes y evidencias. Carlos documenta servicios, persistencia, reglas y modelo. Ambos relacionan resultados con requisitos y guiones de prueba, distinguiendo datos ficticios de ejemplos originales del dataset.
