# Diccionario del lote sintético SIPDE

## Estudiantes

| Columna en JSON/CSV | Destino o interpretación | Regla |
|---|---|---|
| `enrollment_number` | `students.enrollment_number` | Matrícula SIM única; 1–40 caracteres. |
| `full_name` | `students.full_name` | Nombre inventado con marca `[SIMULADO]`; 2–160 caracteres. |
| `semester` | `students.semester` | Entero 1–20. |
| `career_code` | Se resuelve a `students.career_id` | Código del catálogo SIM, no una clave oficial IPN. |
| `program` | `students.program` | Nombre del programa SIM, hasta 100 caracteres. |
| `employed` | `students.employed` | `si`/`no` en CSV; se transforma a booleano. |
| `work_hours_weekly` | `students.work_hours_weekly` | Entero 0–100; cero cuando no trabaja. |
| `status` | `students.status` | `activo`, `baja_temporal`, `baja_definitiva`, `egresado`. |
| `tutor_email` | Asignación opcional por importador | Vacío en este lote; no se inventan cuentas de tutor. |
| Estado activo | `students.active` | Derivado de `status == activo`. |

La utilidad no modifica el tutor asignado de un estudiante que ya coincida con
el lote. Las claves internas `id` y las fechas de alta/actualización se generan
por el sistema; no se fuerzan números que puedan colisionar con datos existentes.

## Inscripciones

| Columna | Destino o interpretación | Regla |
|---|---|---|
| `enrollment_number` | Se resuelve a `enrollments.student_id` | Estudiante del lote. |
| `subject_code` | Se resuelve a `enrollments.subject_id` | Materia SIM existente. |
| `term` | `enrollments.term` y referencia `period_id` | Periodo SIM existente o creado previamente. |
| `grade` | `enrollments.grade` | Número 0–10 o vacío/nulo si está pendiente. |

La combinación estudiante, materia y periodo es única. Un alumno puede cursar
una materia en periodos diferentes sin generar una inscripción duplicada.

## Catálogos

- Carreras: código, nombre y estado activo. Se usa el prefijo `SIMISI-`.
- Materias: código, nombre, créditos y estado. Los créditos son de práctica.
- Periodos: código, nombre, fecha inicial, fecha final y estado. Los códigos
  `SIM-2026-1` y `SIM-2026-2` identifican periodos ficticios.

## Referencia de alertas, solo para comprobar

El archivo `04_alertas_esperadas_NO_IMPORTAR.csv` contiene la matrícula, el estado,
el nivel esperado, el promedio, las reprobadas, las evaluadas, las pendientes y
las razones RA aplicables. No es un archivo de importación ni una tabla nueva de
la base. Los niveles se vuelven a calcular desde las notas y la condición laboral.

`sin_datos` significa ausencia de notas numéricas; una nota de cero sí participa
en el promedio y en el conteo de reprobadas. La alerta considera todos los periodos.

## Contenido excluido

No se añaden CURP, direcciones, teléfonos, correos de alumnos, variables médicas,
usuarios, contraseñas, seguimientos atribuidos a tutores ni predicciones
fabricadas. Las observaciones y evaluaciones se deben generar desde los módulos
correspondientes cuando se prueben sus funciones.
