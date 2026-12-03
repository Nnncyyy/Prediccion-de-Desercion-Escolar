# SIPDE · Datos sintéticos para la base local

Lote: **SIPDE-SIM-20261203-v1** · Fecha: 3 de diciembre de 2026.

Todos los expedientes son inventados para demostración y pruebas. No corresponden
a alumnos reales ni representan estadísticas de ESCOM. Los nombres llevan
`[SIMULADO]` y las matrículas comienzan con `SIM-ISI-20261203-`.

## Qué se agrega

| Elemento | Cantidad |
|---|---:|
| Estudiantes | 60 |
| Activos | 48 |
| Baja temporal | 6 |
| Baja definitiva | 3 |
| Egresados | 3 |
| Carreras de demostración | 3 |
| Materias de práctica | 12 |
| Periodos ficticios | 2 |
| Inscripciones | 420 |
| Calificaciones numéricas | 351 |
| Calificaciones pendientes | 69 |
| Evaluaciones de IA fabricadas | 0 |

Las carreras utilizan nombres de la oferta de ESCOM como contexto, con el prefijo
`[SIM]`. Los códigos, materias, créditos, fechas, expedientes y distribución de
resultados son de práctica; no se presentan como claves o calendarios oficiales.

El lote contiene 15 casos de alerta alta, 15 media, 15 baja y 15 sin datos.
Al considerar solo estudiantes activos, son **12 de cada nivel**. Las alertas
se comprobaron contra la función real `academic_alert` del backend.

## Método recomendado: cargar en tu base local desde el proyecto

El cargador utiliza la conexión de `backend/.env` y admite PostgreSQL o SQLite.
La primera ejecución solo consulta y muestra una vista previa. El guardado se
activa con `--aplicar`. Toda la carga se confirma en una sola transacción.

### 1. Colocar los archivos

1. Extrae el ZIP.
2. Copia la carpeta que contiene `cargar_sinteticos.py` y `datos.json` a la raíz de
   tu proyecto, al lado de `backend` y `frontend`.
3. Renombra esa carpeta a **`datos_sinteticos`**.

La estructura debe quedar así:

| Carpeta o archivo | Ubicación relativa a la raíz del proyecto |
|---|---|
| Backend existente | `backend/` |
| Frontend existente | `frontend/` |
| Cargador nuevo | `datos_sinteticos/cargar_sinteticos.py` |
| Datos nuevos | `datos_sinteticos/datos.json` |
| CSV | `datos_sinteticos/csv/` |

No reemplaces archivos del backend con el ZIP: el paquete contiene un cargador y
datos, no una nueva versión completa de SIPDE.

### 2. Confirmar qué base utilizarás

Abre `backend/.env` en tu equipo y revisa `DATABASE_URL` sin compartir la contraseña.

- Si usas PostgreSQL local, la conexión normalmente apunta a `localhost` o
  `127.0.0.1`. Su estructura con el controlador instalado en SIPDE es
  `postgresql+psycopg://USUARIO:CONTRASENA@localhost:5432/BASE`.
- Si usas SQLite, apunta al archivo existente. Las rutas relativas se resuelven
  desde `backend`, que es la carpeta de arranque indicada por el proyecto.
- Si tu archivo SQLite está en otra ubicación, configura una ruta absoluta
  correcta antes de ejecutar el cargador.
- Si `DATABASE_URL` apunta a Neon o a un servidor remoto, la utilidad se detendrá.
  Esta entrega está preparada para comenzar con tu base local.

Utiliza el mismo entorno virtual de Python con el que ejecutas el backend.
No cambies una conexión PostgreSQL que ya funciona por un ejemplo con nombres
de usuario o contraseñas de relleno.

Antes de una carga en una base que ya contiene trabajo, conserva un respaldo.
Las pruebas incluidas se hicieron en bases aisladas; tu base aún no ha sido
modificada desde este paquete.

### 3. Comprobar que existen las tablas

Si ya puedes iniciar sesión, registrar estudiantes y guardar calificaciones,
las tablas principales ya existen.

Si el cargador indica que faltan tablas, ejecuta las migraciones con el entorno
del backend. Desde una terminal ubicada en `backend`:

```powershell
python -m alembic upgrade head
```

Después regresa a la raíz del proyecto. No utilices `downgrade`, no borres tablas
y no vuelvas a crear una base vacía para resolver este aviso.

### 4. Ejecutar la vista previa

En VS Code abre una terminal en la **raíz del proyecto** y activa el entorno
virtual que ya utilizas para SIPDE. Ejecuta:

```powershell
python .\datos_sinteticos\cargar_sinteticos.py --proyecto .
```

La respuesta debe tener `"applied": false`. En `destination` se informa el motor,
el host y el nombre o archivo de base, sin imprimir la contraseña.

Para una base sin este lote, `por_crear` debe indicar:

| Tabla | Por crear |
|---|---:|
| `careers` | 3 |
| `periods` | 2 |
| `subjects` | 12 |
| `students` | 60 |
| `enrollments` | 420 |

La vista previa también verifica las alertas previstas. No guarda catálogos,
estudiantes, inscripciones ni eventos de bitácora.

### 5. Guardar los datos

Comprueba que la vista previa corresponda a tu base local. Ejecuta:

```powershell
python .\datos_sinteticos\cargar_sinteticos.py --proyecto . --aplicar
```

La carga se atribuye a la cuenta administradora existente indicada por
`ADMIN_EMAIL` en la configuración. Si necesitas indicar otra cuenta administradora
activa de esa misma base:

```powershell
python .\datos_sinteticos\cargar_sinteticos.py --proyecto . --aplicar --admin-email "CORREO_DEL_ADMIN_EXISTENTE"
```

Sustituye el marcador por el correo de una cuenta existente. El cargador no crea
cuentas, contraseñas ni permisos nuevos. Comprueba `"applied": true` y el mensaje
`Carga confirmada.`.

Si cualquier validación o inserción falla, la transacción se revierte. Si un
registro de este lote ya existe con el mismo contenido, se reutiliza. Si existe
con contenido diferente, se cancela para conservarlo. Una segunda ejecución
inmediata y sin cambios no duplica filas ni el evento de auditoría.

Los alumnos inactivos se cargan con un historial de demostración ya existente
en el lote. Esto representa información histórica: no habilita nuevas capturas
en la interfaz para estudiantes inactivos.

### 6. Verificar desde la interfaz

1. Mantén el backend conectado a la misma base local usada por el cargador.
2. Inicia sesión como **administrador** y recarga la página.
3. En **Estudiantes**, escribe `SIM-ISI-20261203-` en Buscar y selecciona
   **Estado: Todos**. Deben encontrarse 60 expedientes del lote, repartidos en
   tres páginas si la vista muestra 20 por página.
4. Entra al expediente de cada ejemplo de la tabla inferior.
5. Revisa ambos periodos de práctica; el grupo sin datos solo tiene inscripciones
   pendientes en `SIM-2026-2`.
6. En **Panel principal**, pulsa **Actualizar indicadores**. Este lote aporta
   48 activos y 12 alertas altas de estudiantes activos. Los totales también
   incluyen los registros anteriores de tu base.
7. En **Reportes**, busca la matrícula o filtra una carrera `[SIM]` y descarga un CSV.
8. En **Administración / Bitácora de actividad**, localiza la entidad `datos_sinteticos` y la acción
   `importar`. El detalle contiene el identificador del lote y el usuario de la carga.

| Matrícula de ejemplo | Qué debe permitir comprobar |
|---|---|
| `SIM-ISI-20261203-001` | Alerta alta y una calificación de **0**, que no es una nota pendiente. |
| `SIM-ISI-20261203-016` | Alerta media y una sola materia reprobada. |
| `SIM-ISI-20261203-031` | Alerta baja, nota **6 aprobatoria** y una nota de 10. |
| `SIM-ISI-20261203-046` | Sin datos: sus cuatro notas están pendientes. |
| `SIM-ISI-20261203-043` | Estado egresado dentro de un escenario ficticio. |

Los tutores no verán estos estudiantes hasta que un administrador les asigne
expedientes desde la columna Tutor. El lote deja esa asignación vacía para no
vincular registros a personas o cuentas elegidas arbitrariamente.

### 7. Predicciones de IA

La carga añade expedientes y calificaciones; no genera probabilidades ni filas
de `prediction_logs`. Para una demostración, selecciona un estudiante ficticio
en **Predicción y alertas**, revisa el modelo y utiliza un ejemplo técnico
compatible o entradas verificadas. Después calcula y guarda la evaluación.

Las notas del historial no se convierten automáticamente al esquema del modelo
portugués. El nivel de alerta académica no es una etiqueta observada de deserción.
Este lote no sirve para afirmar precisión del modelo en ESCOM ni para entrenarlo
y evaluarlo con etiquetas fabricadas a partir de las mismas reglas.

## Alternativa: importar los CSV desde SIPDE

Utiliza este método en lugar del cargador si prefieres trabajar con la interfaz.

1. Como administrador, crea los catálogos con los códigos y nombres exactos de
   `00_carreras.csv`, `00_periodos.csv` y `00_materias.csv` desde
   **Administración / Catálogos académicos**. Estos tres archivos son referencias:
   SIPDE no tiene un importador CSV de catálogos.
2. En **Estudiantes / Importar estudiantes CSV**, selecciona
   `01_estudiantes_activos.csv`, pulsa **Validar CSV**, revisa 60 filas sin errores
   y después **Importar CSV**.
3. En **Historial académico / Importar inscripciones CSV**, valida e importa
   `02_inscripciones.csv`: 420 filas.
4. Vuelve al importador de estudiantes y carga `03_estados_finales.csv` para dejar
   los estados definitivos del lote. Es normal que indique 60 actualizaciones.
5. Comprueba los resultados como en el paso 6 del método recomendado.

El orden es importante: la API requiere un estudiante activo para crear una
inscripción nueva. Cada archivo se valida y confirma por separado; el flujo CSV
completo no es una única transacción. Si un archivo falla, corrígelo y vuelve a
validarlo antes de continuar.

**No importes `04_alertas_esperadas_NO_IMPORTAR.csv`.** Es una referencia de pruebas:
las alertas se calculan, no se capturan manualmente.

En la versión anterior del frontend, los paneles de administración estaban dentro
de **Mi sesión**. Si todavía utilizas esa versión local, encontrarás allí los
catálogos y la bitácora.

## SQL de PostgreSQL: uso posterior con Carlos o Neon

En `sql/` se incluye una alternativa para un administrador de BD:

- `01_cargar_neon.sql`: carga completa en una transacción de PostgreSQL.
- `02_verificar_neon.sql`: consultas de solo lectura para revisar los resultados.
- `00_catalogos_para_importacion_csv.sql`: crea solo los catálogos de práctica,
  como preparación opcional para el método CSV.

Los scripts requieren que Carlos haya aplicado primero las migraciones de SIPDE
en la base elegida. No crean el esquema ni las cuentas. El guion SQL registra al
rol de base de datos mediante `current_user`, con `user_id` nulo, en la bitácora;
no atribuye esa operación a una cuenta web que no la realizó.

Estos archivos son para **PostgreSQL**, no para el editor SQLite. Para la base
local utiliza preferentemente `cargar_sinteticos.py`, que selecciona el motor
desde la configuración y evita usar un servidor remoto por accidente.

## Errores frecuentes

| Mensaje o situación | Solución |
|---|---|
| No encuentra `backend/app/models.py` | Abre la terminal en la raíz correcta o indica la ruta correcta en `--proyecto`. |
| Faltan dependencias | Activa el entorno virtual que utiliza el backend. Si falta una dependencia, instala la lista de instalación del proyecto con ese mismo Python. |
| No existe el archivo SQLite | Revisa la ruta de tu base existente. Las rutas relativas se resuelven desde `backend`. |
| Faltan tablas | Ejecuta `python -m alembic upgrade head` desde `backend` con la conexión local correcta. |
| No encuentra administrador activo | Indica `--admin-email` con una cuenta administradora de esa base. |
| Destino remoto | Revisa `DATABASE_URL`: para esta carga local debe apuntar a tu base local. |
| Conflicto en un registro SIM | La clave ya existe con contenido diferente. Revisa ese expediente; la utilidad lo conserva y cancela la operación. |
| `OperationalError` o `InterfaceError` | Comprueba que PostgreSQL esté iniciado, la conexión y sus credenciales. La herramienta oculta detalles de conexión para no imprimir contraseñas. |
| El frontend no muestra el lote | Revisa que backend y cargador usen la misma base, el rol de la cuenta y los filtros. |
| Un tutor ve cero estudiantes | Asigna estudiantes ficticios a ese tutor con una cuenta administradora. |

## Archivos de respaldo técnico

- `FICHA_DATOS_Y_NORMAS.md`: propósito, límites y criterios de calidad.
- `DICCIONARIO_DATOS.md`: columnas y relaciones utilizadas.
- `resumen.json`: conteos esperados.
- `EVIDENCIA_VALIDACION.json`: comprobaciones realizadas en bases aisladas.
- `SHA256SUMS.txt`: huellas de los archivos entregados.

La referencia de esquema es el commit `09a382f2302c072c5f3b1768e23c78e204381e8f`
de `feature/nancy-frontend`. Si Carlos cambia el esquema, revisen primero su
compatibilidad. El paquete no instala herramientas Neon ni cambia el despliegue
de Azure.
