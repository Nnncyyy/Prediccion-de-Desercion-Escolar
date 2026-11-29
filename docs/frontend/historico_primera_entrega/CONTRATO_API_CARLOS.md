# Contrato frontend ↔ backend — Nancy y Carlos

## A. Compatibilidad verificada con el ZIP base

Todas las rutas de esta tabla existen en el backend base. La URL configurada no incluye `/api`; el cliente lo agrega.

| Método | Ruta                             | Uso                                                        |
| ------ | -------------------------------- | ---------------------------------------------------------- |
| POST   | `/api/auth/login`                | JSON `{email,password}` → `{access_token,token_type,role}` |
| GET    | `/api/students`                  | Lista JSON de alumnos                                      |
| POST   | `/api/students`                  | JSON `StudentInput` → alumno creado                        |
| GET    | `/api/subjects`                  | Lista de materias                                          |
| POST   | `/api/subjects`                  | `{code,name,credits}` → materia                            |
| GET    | `/api/students/{id}/enrollments` | Lista de inscripciones                                     |
| POST   | `/api/enrollments`               | `{student_id,subject_id,term,grade}` → inscripción         |
| GET    | `/api/students/{id}/alert`       | Alerta por reglas                                          |
| POST   | `/api/ml/predict`                | `{features:{...}}` → clase/probabilidades/modelo           |

Salvo login, las consultas usan `Authorization: Bearer <token>`. El cliente no envía cookies de sesión.

### Alumno

```json
{
  "id": 1,
  "enrollment_number": "DEMO-001",
  "full_name": "Estudiante ficticio 01",
  "program": "Ingeniería en Inteligencia Artificial",
  "semester": 6,
  "employed": true,
  "work_hours_weekly": 32
}
```

En altas se omite `id`. La extensión de bajas agrega `active: boolean`. No se cambian silenciosamente `program` o `term` a identificadores: si Carlos normaliza esas relaciones, debe adaptar la respuesta o acordar con Nancy el cambio en `types.ts` y formularios.

### Alerta

```json
{
  "student_id": 1,
  "level": "alta",
  "average": 4,
  "failed_subjects": 1,
  "evaluated_subjects": 1,
  "reasons": [
    "Promedio inferior a 6",
    "Jornada laboral de 30+ horas combinada con reprobación"
  ],
  "method": "Reglas orientativas; no es una predicción ML"
}
```

Niveles esperados: `alta`, `media`, `baja`, `sin_datos`. El promedio puede ser `null`.

### IA

`features` debe contener los 34 nombres exactos definidos en `frontend/src/data/mlFields.json`, sin `Target`. No enviar nombres traducidos. El JSON de ejemplo se puede exportar desde el formulario.

```json
{
  "predicted_class": "Dropout",
  "probabilities": { "Dropout": 0.7, "Enrolled": 0.2, "Graduate": 0.1 },
  "model_name": "identificador-del-modelo",
  "note": "Probabilidades de clases académicas."
}
```

Ese JSON es ilustrativo del contrato, no una métrica ni una predicción obtenida durante las pruebas. Las probabilidades son fracciones entre 0 y 1. El endpoint original no recibe `student_id`; no permite afirmar que se guardó una evaluación del alumno.

## B. Extensiones propuestas: todavía no existen en el backend base

Implementar y probar cada una antes de habilitar su indicador.

| Indicador `.env`                 | Contrato propuesto                                                                                          |
| -------------------------------- | ----------------------------------------------------------------------------------------------------------- |
| `VITE_ENABLE_STUDENT_EDIT`       | `PATCH /api/students/{id}` recibe campos de `StudentInput` y devuelve el alumno actualizado                 |
| `VITE_ENABLE_STUDENT_DEACTIVATE` | `PATCH /api/students/{id}` recibe `{active:false}` y devuelve alumno con `active:false`; conserva historial |
| `VITE_ENABLE_PREDICTION_HISTORY` | `GET /api/students/{id}/predictions` devuelve lista de registros, aunque esté vacía                         |
| `VITE_ENABLE_CATALOGS`           | `GET /api/programs` y `GET /api/terms` devuelven listas `[{id,name}]`                                       |
| `VITE_ENABLE_CSV_IMPORT`         | `POST /api/students/import`, multipart con campo `file`; devuelve resultado de importación                  |

Las respuestas de edición/baja deben ser JSON, no un éxito ficticio del navegador. Una baja no elimina filas de otras tablas. El listado de alumnos debe permitir recuperar inactivos para que el filtro de estado pueda mostrarlos.

### Historial

```json
[
  {
    "id": 1,
    "student_id": 1,
    "kind": "ml",
    "result": "Dropout",
    "created_at": "2026-11-25T18:00:00Z",
    "model_name": "modelo-version"
  }
]
```

`created_at` debe contener zona horaria. `model_name` es opcional en la vista. La tabla `PredictionLog` del ZIP no basta por sí sola para registrar entradas, versión del modelo y probabilidades. Carlos debe definir el almacenamiento apropiado.

Para asociar nuevas predicciones con alumnos hará falta acordar una extensión de la solicitud ML que incluya `student_id`, el origen de las variables y el guardado en una transacción. Esta entrega **no envía** ese campo porque la API base no lo admite como parte de su contrato funcional. Activar el historial solo habilita lectura; no añade guardado a `/ml/predict`.

### Importación

CSV propuesto, UTF-8, una fila por alumno:

```csv
enrollment_number,full_name,program,semester,employed,work_hours_weekly
DEMO-010,Estudiante ficticio 10,Ingeniería en Inteligencia Artificial,2,false,0
```

Validar todas las columnas en el backend; documentar duplicados y si la importación es parcial. La interfaz espera:

```json
{
  "created": 1,
  "rejected": 1,
  "errors": [{ "row": 3, "message": "Matrícula duplicada" }]
}
```

## C. Seguridad, errores y coordinación

- 401: sesión inválida/expirada; el frontend vuelve al login.
- 403: cuenta autenticada sin permiso; muestra el error y conserva la sesión.
- 409: conflicto, por ejemplo matrícula o inscripción repetida.
- 422: error de validación, con el formato `detail` de FastAPI.
- 503: modelo/servicio no disponible.
- CORS debe permitir exactamente el origen usado por Nancy, por ejemplo `http://localhost:5173`.
- La interfaz solo presenta formularios administrativos a `role: "admin"`. La API debe aplicar los permisos en cada ruta; ocultar un botón no es autorización.
- El dashboard usa consultas individuales con concurrencia máxima de cuatro alumnos. Para conjuntos grandes conviene que Carlos entregue una ruta agregada con filtros/paginación; eso requiere otra integración acordada.
- Si Carlos altera nombres, tipos, etiquetas o columnas del modelo, revisar en conjunto servicios, tipos y campos antes de fusionar.

## D. Evidencia que Carlos debe entregar a Nancy

1. Respuesta real de cada ruta nueva con datos de prueba.
2. Permisos por rol y códigos de error.
3. Variables, codificación, escalas, versión del modelo y métricas.
4. Resultado de probar PostgreSQL e instalación desde cero.
5. Confirmación de qué solicitudes escriben historial y cuáles solo consultan.
