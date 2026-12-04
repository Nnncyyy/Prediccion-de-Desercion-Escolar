# SIPDE · Transferir la base SQLite actual a Neon

Este paquete prepara la transferencia de tu `sipde.db` actual a PostgreSQL,
conservando los datos que ya capturaste y las asignaciones de tutor. No contiene
una copia de tu base ni datos que debas sustituir en ella: debes ejecutar el
exportador en tu equipo para obtener la transferencia de tu archivo real.

## Qué se conserva

| Información | Tratamiento |
|---|---|
| Usuarios y roles | Se conservan sus IDs, correo, nombre, rol y estado. |
| Contraseñas | Se conservan los hashes que utiliza el backend. No se recuperan ni generan contraseñas en texto claro. |
| Carreras, materias y periodos | Se conservan códigos, nombres, créditos, fechas y relaciones. |
| Estudiantes | Se conservan matrículas, datos laborales, estado y carrera. |
| Asignaciones de tutor | Se mantienen los `tutor_id` que existen en tu base local. |
| Inscripciones y notas | Se conservan IDs, materias, periodos, notas de 0 a 10 y pendientes. |
| Seguimientos | Se conservan observaciones, acuerdos y tutores registrados. |
| Predicciones existentes | Se conservan las respuestas guardadas, variables, probabilidades, modelo y versión. No se calculan ni inventan nuevas evaluaciones. |
| Bitácora | Se copian los eventos existentes y se añade un evento de migración. |

La herramienta convierte booleanos, fechas, JSON y referencias al formato de
PostgreSQL. Reajusta las secuencias para que los próximos registros reciban IDs
nuevos. Las fechas SQLite sin zona se interpretan como UTC, siguiendo el tipo
`FechaUTC` del backend revisado.

## Antes de empezar

1. Termina las asignaciones de los tutores y los cambios que deseas llevar a Neon.
2. Detén el backend local con **Ctrl+C** en la terminal donde corre Uvicorn, para
   evitar capturas nuevas después del respaldo.
3. Conserva por ahora `DATABASE_URL=sqlite:///./sipde.db` en `backend/.env`.
4. Utiliza una base de destino vacía para SIPDE. Puede estar sin tablas o tener
   el esquema inicial vacío. Si ya contiene usuarios o registros, la importación
   se cancela y no reemplaza filas.

Si Carlos ya conectó su backend a Neon, es posible que se haya creado un
administrador. Coordinen el destino: pueden utilizar otra base vacía dentro del
proyecto Neon. No borres tablas ni usuarios para forzar la carga.

## Paso 1. Colocar la herramienta

Extrae el ZIP. Copia la carpeta que contiene `exportar_sqlite_neon.py` junto a
`backend` y `frontend`, dentro del proyecto. Renómbrala **`migracion_neon`**.

| Archivo | Ubicación desde la raíz de tu proyecto |
|---|---|
| Tu base existente | `backend/sipde.db` |
| Exportador | `migracion_neon/exportar_sqlite_neon.py` |
| Importador | `migracion_neon/importar_neon.py` |
| Contrato de esquema | `migracion_neon/contrato_esquema.json` |
| Esquema PostgreSQL de referencia | `migracion_neon/esquema_neon.sql` |

Mantén juntos los cuatro archivos. El exportador utiliza la biblioteca estándar
de Python; el importador utiliza `psycopg`, dependencia del backend de SIPDE.

## Paso 2. Exportar el archivo actual

En VS Code abre una terminal **PowerShell en la raíz del proyecto**, donde están
`backend` y `frontend`. Puedes utilizar el mismo entorno virtual del backend.

Ejecuta:

```powershell
python .\migracion_neon\exportar_sqlite_neon.py --sqlite .\backend\sipde.db --salida "$env:USERPROFILE\Downloads\SIPDE_Transferencia"
```

El archivo de origen debe existir; la utilidad no crea una base vacía si la ruta
es incorrecta. Si tu `sipde.db` está en otra carpeta, sustituye solamente el valor
de `--sqlite` por su ruta real, entre comillas.

Se creará una carpeta nueva en Descargas, dentro de `SIPDE_Transferencia`, con un
nombre que comienza por `SIPDE-MIG-`. La terminal mostrará esa ruta y los conteos
de registros por tabla, tutores y alumnos asignados.

El exportador no modifica SQLite ni se conecta a Neon. Cada ejecución genera
otra carpeta de salida, sin reemplazar los respaldos anteriores.

## Paso 3. Revisar la exportación

En la carpeta de salida encontrarás:

| Archivo | Uso |
|---|---|
| `respaldo_sqlite.db` | Copia consistente de tu base local. Incluye el contenido confirmado que pudiera estar en el archivo WAL de SQLite. |
| `01_importar_neon.sql` | Esquema y datos convertidos para PostgreSQL. Es el archivo que se carga. |
| `02_verificar_neon.sql` | Consultas de solo lectura con los conteos esperados. |
| `resumen_exportacion.json` | Conteos, huellas SHA-256 e identificador de la transferencia. |
| `03_comandos_powershell.txt` | Los dos comandos siguientes ya escritos con las rutas reales de tu equipo. |

Comprueba que `students` coincida con lo que tienes en SIPDE. Si conservaste al
estudiante anterior y cargaste los 60 simulados, puede haber **61**, no solamente
60. También deben aparecer los tutores y las asignaciones que ya realizaste.

La cantidad de usuarios depende de las cuentas que existen en tu equipo. No se
espera un número fijo de tutores o usuarios. El exportador tampoco asigna alumnos
que todavía estén «Sin tutor».

Los archivos SQL y el respaldo contienen información de cuentas y hashes. Guarda
esa carpeta fuera del repositorio, como hace el comando de ejemplo. No publiques
estos archivos en GitHub ni los pegues en un chat. El SQL usa texto codificado
en hexadecimal para preservar caracteres; esa codificación es reversible y no
equivale a anonimización ni cifrado.

## Paso 4. Obtener la conexión directa de Neon

1. En Neon entra a tu proyecto `sipde` y pulsa **Connect**.
2. Selecciona la rama y la base vacía que utilizarás.
3. Desactiva **Connection pooling**.
4. Copia la cadena completa. Debe contener la contraseña real y conservar
   `sslmode=require` y los demás parámetros proporcionados por Neon.

El importador acepta tanto `postgresql://` como `postgresql+psycopg://` y adapta
el prefijo internamente al controlador. Copia únicamente la URL, sin `psql` ni
comillas externas.

La conexión se solicita de forma oculta en la terminal. No se guarda en los
archivos de transferencia ni en `backend/.env`. No aparecerán caracteres al
pegarla: presiona Enter después de pegarla.

## Paso 5. Revisar Neon sin escribir

Abre `03_comandos_powershell.txt` de tu carpeta de salida. Copia y ejecuta
**únicamente el primer comando**, marcado como vista previa.

Su estructura es:

```powershell
python "RUTA_DEL_PROYECTO\migracion_neon\importar_neon.py" --carpeta "RUTA_DE_LA_CARPETA_SIPDE-MIG"
```

Las rutas del archivo generado ya son las correctas: no necesitas escribir los
marcadores del ejemplo. Pega la conexión de Neon cuando se solicite.

La herramienta consulta el destino dentro de una transacción de solo lectura.
Debe mostrar las nueve tablas con conteo cero y el mensaje:

```text
Vista previa terminada. Neon está vacío para estas tablas. No se guardaron cambios.
```

Si informa que el destino contiene datos, se detiene. Si la carga se había
ejecutado previamente y hubo una desconexión, utiliza la verificación antes de
repetirla. Si son datos de otra instalación, acuerda con Carlos una base vacía
distinta; esta utilidad no fusiona bases ni sustituye usuarios existentes.

Si aparece que falta `psycopg`, activa el entorno virtual del backend. Si todavía
no está instalado en ese entorno, utiliza su mismo Python:

```powershell
python -m pip install "psycopg[binary]>=3.2,<4"
```

## Paso 6. Aplicar la transferencia

Después de comprobar el destino vacío, ejecuta el **segundo comando** de
`03_comandos_powershell.txt`, que termina en `--aplicar`.

Pega otra vez la conexión directa de Neon cuando se solicite. Al completarse,
debe aparecer:

```text
Importación confirmada y conteos verificados. La base SQLite local permanece intacta.
```

La carga crea el esquema inicial si falta, copia las filas manteniendo sus IDs,
registra la revisión `0001_esquema_inicial`, añade un evento de migración y
reajusta las secuencias dentro de la misma transacción. También comprueba que
las columnas existentes coincidan con el contrato.

Si un fallo del SQL ocurre antes de confirmar, las inserciones y los reinicios
de secuencia se revierten. Si se pierde la conexión, el cliente podría no saber
si el servidor alcanzó a confirmar: revisa la verificación antes de repetir la
carga. No se realizan reintentos automáticos.

Una segunda importación sobre la base ya cargada se rechaza por destino ocupado.
Esto evita duplicar registros o sobrescribir modificaciones posteriores.

## Paso 7. Comprobar desde Neon

En la consola de Neon selecciona **Postgres database / SQL Editor**, la misma
rama y base donde importaste. Abre o copia el contenido de
`02_verificar_neon.sql` y ejecútalo completo.

- Cada tabla debe mostrar `coincide = true`.
- `audit_logs` tendrá **un registro adicional** respecto de SQLite, por el evento
  de migración. El conteo esperado del archivo ya contempla ese evento.
- El total de tutores y de estudiantes con tutor debe coincidir con el resumen.
- Debe existir un evento `importar`, entidad `migracion_sqlite`, con el identificador
  de esta transferencia.

## Paso 8. Conectar el backend publicado

Entrega a Carlos por el medio privado acordado la conexión de **esa base Neon**.
En la configuración de su backend en Azure debe utilizar:

```text
DATABASE_URL=postgresql+psycopg://[CONEXION_COMPLETA_DE_NEON]
AUTO_CREATE_TABLES=false
```

Debe conservar los demás parámetros de autenticación, CORS y modelo configurados
para ese despliegue. La URL completa es una variable del backend, no del frontend.

El administrador configurado en `ADMIN_EMAIL` debería ser una cuenta que ya esté
en la base transferida. El arranque de SIPDE puede crear otro administrador si
ese correo no existe. `ADMIN_PASSWORD` no cambia automáticamente la contraseña
de una cuenta existente: se utilizará la contraseña que esa cuenta tenía localmente.

Para desplegar una versión compatible del proyecto, el comando habitual de
migraciones podrá revisar `alembic upgrade head`; esta exportación deja registrada
la revisión inicial soportada. Si Carlos tiene revisiones posteriores, debe
revisarlas y aplicarlas con su versión del backend.

Después, publica o actualiza el frontend con `VITE_API_URL` apuntando al backend
de Azure y configura `CORS_ORIGINS` con el dominio público del frontend.

## Paso 9. Prueba final de la aplicación

1. Inicia sesión en el sistema publicado con una cuenta transferida.
2. Comprueba los estudiantes y abre varios expedientes.
3. Revisa que los tutores conserven sus asignaciones y su alcance.
4. Consulta notas, seguimientos, predicciones anteriores y reportes.
5. Registra un dato ficticio nuevo para comprobar que los IDs continúan sin
   colisión, y verifica su persistencia tras volver a iniciar sesión.

El archivo del modelo entrenado y el código del sistema no se transfieren con la
base de datos. Carlos debe incluir o generar el modelo en su despliegue, como
parte de la preparación del backend.

## Errores y alcance

| Situación | Qué hacer |
|---|---|
| No encuentra `sipde.db` | Confirma dónde está el archivo que usa el backend. Indica esa ruta en `--sqlite`. |
| Faltan tablas o sobran columnas | La versión local difiere del esquema revisado. Conserva el respaldo y revisa el mensaje con Carlos; no borres columnas. |
| Fallo de integridad o referencias | Corrige la base local antes de exportar de nuevo. No se omiten filas inválidas silenciosamente. |
| Base Neon ocupada | Usa la verificación si ya migraste; si contiene otros datos, utiliza una base vacía distinta. |
| Cadena de conexión rechazada | Copia la URL completa, con contraseña, SSL y pooling desactivado. |
| El importador no permite entrada oculta | Ejecútalo desde una terminal interactiva de PowerShell en VS Code. |
| Error de red o autenticación | Revisa que la conexión corresponda al proyecto, la base y el rol correctos. No pegues la contraseña en capturas. |

La herramienta admite el esquema inicial de nueve tablas de SIPDE, correspondiente
al commit de referencia `09a382f2302c072c5f3b1768e23c78e204381e8f`. No es un conversor
universal de cualquier SQLite. Se detiene ante tablas de aplicación desconocidas,
columnas distintas, referencias inválidas o revisiones Alembic no soportadas.

La evidencia incluida corresponde a datos ficticios de QA y PostgreSQL 16.2 en
modo monousuario. No se ha accedido a la base del equipo de Nancy ni a Neon/Azure.
La conexión de red debe comprobarse desde la terminal del usuario.

## Referencias técnicas

- Python, `sqlite3`: respaldo consistente mediante `Connection.backup`.
  https://docs.python.org/3.12/library/sqlite3.html
- PostgreSQL, `ALTER SEQUENCE`: reinicio transaccional de secuencias.
  https://www.postgresql.org/docs/16/sql-altersequence.html
- Psycopg 3, control de preparación de sentencias.
  https://www.psycopg.org/psycopg3/docs/advanced/prepare.html
- Neon, uso de SQL Editor.
  https://neon.com/docs/get-started/query-with-neon-sql-editor
