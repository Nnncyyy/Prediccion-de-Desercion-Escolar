# SIPDE — Implementación del frontend de Nancy

Este paquete continúa `SIPDE_Proyecto_Base_GitHub.zip`. Contiene el frontend completo, organizado por vistas, y las instrucciones para incorporarlo al repositorio. No contiene el backend ni modifica la llave JWT de Carlos.

## 1. Qué estás implementando

| ID de trabajo | Responsabilidad de Nancy                                    | Archivos principales                           |
| ------------- | ----------------------------------------------------------- | ---------------------------------------------- |
| FE_01         | Separar navegación, componentes, contextos y vistas         | `App.tsx`, `components/`, `context/`, `pages/` |
| FE_02         | Registrar y consultar estudiantes; preparar edición y bajas | `pages/StudentsPage.tsx`                       |
| FE_03         | Historial académico, materias, periodos y calificaciones    | `pages/AcademicsPage.tsx`                      |
| FE_04         | Captura completa de variables y resultados de IA            | `pages/PredictionPage.tsx`, `data/`            |
| FE_05         | Dashboard con indicadores, gráficas y filtros               | `pages/DashboardPage.tsx`                      |
| FE_06         | Reportes filtrados, CSV e impresión/PDF                     | `pages/ReportsPage.tsx`, `utils/reports.ts`    |
| FE_07         | Conexión con API, errores, sesión y permisos visuales       | `api/`, `context/AuthContext.tsx`              |
| FE_08         | Evidencias para manual y capítulo 6                         | `capturas/`, `docs/MANUAL_USUARIO.md`          |

Las gráficas se construyen con HTML y CSS. No necesitas instalar bibliotecas de gráficas ni servicios externos de fuentes.

## 2. Antes de copiar código

1. Reúnete con Carlos para identificar la versión actual del repositorio. Esta entrega se contrastó con el ZIP base; si Carlos cambió rutas o formatos, revisen `docs/CONTRATO_API_CARLOS.md` antes de integrar.
2. Abre en VS Code la carpeta raíz `SIPDE`, que contiene `frontend`, `backend`, `ml` y `docs`.
3. En una terminal de PowerShell, desde la raíz del repositorio, ejecuta:

```powershell
git status
git switch -c feature/nancy-frontend
```

Si `git status` muestra trabajo sin guardar en Git, revísalo y conserva esos cambios antes de reemplazar archivos. La rama nueva no crea por sí sola una copia de los cambios sin commit.

4. Respalda la carpeta `frontend` en una ubicación fuera del repositorio. Por ejemplo, desde `SIPDE`:

```powershell
Copy-Item .\frontend ..\frontend_respaldo_Nancy -Recurse
```

Usa otro nombre si esa copia ya existe.

## 3. Copiar el frontend

Descomprime este ZIP fuera del proyecto. Dentro encontrarás:

- `frontend/`: código que debes integrar.
- `docs/`: instrucciones, contrato de API y pruebas.
- `capturas/`: evidencias de la ejecución de prueba con alumnos ficticios.

Dentro del proyecto actual:

1. Sustituye la carpeta `frontend/src` por `frontend/src` de este paquete, después del respaldo.
2. Copia `frontend/package.json`, `package-lock.json`, `tsconfig.json`, `index.html` y `.gitignore`.
3. Copia `.env.example` como plantilla. Conserva tu `.env` existente y revisa sus valores.
4. No copies nada sobre `backend/`, `ml/` ni las secciones del documento de tus compañeros.
5. Si ya existe otro archivo de configuración de Vite, revísalo antes de eliminarlo. Este paquete funciona con la configuración por defecto de Vite.

Al sustituir `src`, se retiran el `App.tsx` monolítico y el antiguo `api.ts`; sus responsabilidades quedan repartidas en archivos pequeños.

## 4. Instalar dependencias

Abre una terminal en `SIPDE/frontend`:

```powershell
node --version
npm --version
npm ci
```

El proyecto base pide Node.js 20 o superior. `npm ci` utiliza el archivo de versiones exactas incluido. Si hay un servidor Vite anterior ejecutándose, deténlo con Ctrl+C antes de la instalación.

## 5. Configurar tu conexión

Si no tienes `frontend/.env`:

```powershell
Copy-Item .env.example .env
```

Contenido inicial:

```dotenv
VITE_API_URL=http://localhost:8000
VITE_ENABLE_STUDENT_EDIT=false
VITE_ENABLE_STUDENT_DEACTIVATE=false
VITE_ENABLE_PREDICTION_HISTORY=false
VITE_ENABLE_CATALOGS=false
VITE_ENABLE_CSV_IMPORT=false
```

La dirección es la del backend; el cliente agrega `/api`. Ninguna variable `VITE_` debe contener contraseñas, `JWT_SECRET` ni secretos: se incluyen en el código que recibe el navegador.

- Si ejecutas el backend en tu computadora: usa `http://localhost:8000`.
- Si Carlos lo ejecuta en otra computadora de la misma red: utiliza la dirección que él te entregue. `localhost` siempre se refiere a la computadora donde corre tu navegador. Carlos debe habilitar el acceso de red y el origen de tu frontend en CORS.
- Conserva los indicadores en `false` hasta que la extensión correspondiente esté implementada. `true` no crea rutas en el backend.
- Reinicia `npm run dev` cada vez que cambies `.env`.

## 6. Ejecutar

El backend debe estar encendido. Como la llave ya está resuelta, conserva su configuración actual. Si tú ejecutas una copia local del backend base, abre otra terminal:

```powershell
cd backend
.\.venv\Scripts\Activate.ps1
uvicorn app.main:app --reload
```

Ese comando supone que el entorno virtual y las dependencias del backend ya están instalados. Si usas el backend remoto de Carlos, no arranques un servidor local adicional.

En la terminal de `frontend`:

```powershell
npm run dev -- --port 5173 --strictPort
```

Abre `http://localhost:5173`. Inicia sesión con la cuenta configurada en el backend. El paquete no incluye una contraseña predeterminada.

Comprueba también `http://localhost:8000/api/health` y `http://localhost:8000/docs`, o esas mismas rutas sobre el servidor que Carlos te indique.

## 7. Recorrido que debes realizar primero

### A. Estudiantes

1. Entra en **Estudiantes**.
2. Registra `DEMO-001`, `Estudiante ficticio 01`, una carrera y semestre.
3. Marca actividad laboral y captura horas si corresponde. Si desmarcas la casilla, se envían cero horas.
4. Guarda. Verifica que la fila aparezca en el directorio.
5. Recarga el navegador y comprueba que permanece.
6. Prueba búsqueda por matrícula y filtros por carrera/estado.

Los botones de editar y dar de baja están preparados y permanecen deshabilitados mientras Carlos no entregue sus rutas. No se simulan cambios con almacenamiento del navegador.

### B. Historial académico

1. Pulsa **Expediente** en la fila del alumno o entra a **Historial académico** y selecciónalo.
2. Registra una materia de prueba con código único.
3. Selecciona la materia y escribe un periodo, por ejemplo `2026-2`.
4. Captura una nota entre 0 y 10 y guarda. Dejar la nota vacía registra una inscripción pendiente de evaluación.
5. Comprueba la tabla y cambia el filtro de periodo.
6. Selecciona otro alumno y verifica que desaparezcan las notas del anterior.

La alerta inferior consulta todo el expediente, no solo el periodo filtrado. El umbral ilustrativo de aprobación del backend base es 6. La edición de notas existentes requiere una extensión de API que Carlos todavía debe acordar e implementar; este paquete conserva el alta del backend base.

### C. Dashboard

1. Consulta las tarjetas de estudiantes y actividad laboral.
2. Espera a que termine la carga de alertas.
3. Revisa las distribuciones por alerta y semestre.
4. Prueba los filtros por carrera y semestre.
5. Pulsa **Actualizar indicadores** después de cambios externos. Los datos locales del catálogo se recargan al actualizar la página.

Los indicadores se calculan a partir de respuestas de la API. Si alguna consulta falla, se advierte que son parciales. No se considera automáticamente de riesgo bajo a un estudiante sin notas.

### D. Predicción

1. En la primera sección selecciona un estudiante para consultar sus alertas por reglas.
2. Baja al formulario de IA. Es una consulta independiente del alumno seleccionado.
3. Pulsa **Cargar ejemplo técnico** para completar los 34 campos con la primera fila del CSV de referencia. Es un registro de ese dataset, no un alumno ficticio creado en el sistema.
4. Pulsa **Calcular predicción**.
5. Si Carlos ya entrenó y configuró el modelo compatible, aparecerán clase, nombre del modelo y probabilidades.
6. Si el servidor devuelve 503, entrégale a Carlos el mensaje: el frontend no entrena ni sustituye el modelo.
7. Cambia un dato y verifica que el resultado anterior desaparezca antes de volver a evaluar.
8. **Exportar entradas JSON** permite compartir la estructura técnica de entrada, sin incluir la sesión.

El conjunto base usa una codificación y escalas propias. No conviertas las notas 0–10 del expediente a esas variables por intuición. Los códigos del formulario son valores observados; todavía se necesita el diccionario validado por Carlos para captura institucional. Empleo y horas de trabajo alimentan reglas del backend base y no son entradas del modelo de 34 variables.

El endpoint base recibe solo `{features: {...}}`: no guarda ni asocia la respuesta con un alumno. Por eso el formulario no ofrece un botón que anuncie un guardado inexistente. La integración posterior debe acordar asociación, captura de variables e historial de forma conjunta.

### E. Reportes

1. Entra en **Reportes**.
2. Filtra por carrera, semestre, nivel de alerta y búsqueda.
3. Pulsa **Descargar CSV**; abre el archivo y verifica que coincida con las filas visibles.
4. Pulsa **Imprimir / guardar PDF** y elige el destino de PDF del navegador.

El PDF usa el cuadro de impresión del navegador. No es un servicio de PDF del backend. El CSV incluye fecha de consulta y estado de consulta; los campos de texto se protegen contra interpretación como fórmulas al abrir hojas de cálculo.

## 8. Conectar las extensiones de Carlos

Revisen `docs/CONTRATO_API_CARLOS.md`. Activen una sola bandera después de probar la ruta en `/docs`:

```dotenv
VITE_ENABLE_STUDENT_EDIT=true
```

Reinicia Vite, edita un alumno, guarda y recarga. Solo entonces marquen esa integración como terminada. Repite por separado para bajas, historial, catálogos e importación.

Si el modelo de Carlos cambia de columnas, actualiza `src/data/mlFields.json` y el ejemplo en la misma entrega. No basta con cambiar los textos visibles; `name` debe coincidir exactamente con la variable del entrenamiento.

## 9. Qué hace cada archivo

| Archivo/carpeta           | Función                                                                |
| ------------------------- | ---------------------------------------------------------------------- |
| `main.tsx`                | Monta React y carga los estilos                                        |
| `App.tsx`                 | Decide entre login y espacio autenticado; mantiene selección de alumno |
| `components/Layout.tsx`   | Menú, cabecera, sesión y adaptación móvil                              |
| `components/UI.tsx`       | Avisos accesibles, carga, paneles y selector de alumno                 |
| `context/AuthContext.tsx` | Inicia/cierra sesión y responde a 401                                  |
| `context/DataContext.tsx` | Comparte alumnos, materias e indicadores; invalida caché tras cambios  |
| `api/client.ts`           | URL, cabeceras, errores 401/403/409/422/503 y límite de espera         |
| `api/services.ts`         | Único lugar para cambiar rutas y cuerpos de las peticiones             |
| `config.ts`               | Lee la URL y los indicadores de integración                            |
| `types.ts`                | Contratos TypeScript de los datos                                      |
| `pages/`                  | Una vista por módulo                                                   |
| `data/mlFields.json`      | Nombres originales, etiquetas y rangos de las 34 entradas              |
| `utils/reports.ts`        | Filtrado, CSV y descarga                                               |
| `styles.css`              | Diseño, móviles e impresión                                            |

Para trabajar una pantalla, modifica su archivo en `pages/`. Para adaptar el backend de Carlos, empieza en `api/services.ts` y `types.ts`. No vuelvas a concentrar todas las pantallas en `App.tsx`.

## 10. Verificar antes de compartir

Desde `frontend`:

```powershell
npm run build
```

Debe terminar sin errores de TypeScript y generar `dist/`. Después realiza el recorrido manual de `docs/PRUEBAS_FRONTEND.md` y guarda las evidencias. La compilación por sí sola no confirma las integraciones remotas.

Los controles de escritura se muestran para `role: "admin"`, que es el rol del backend base. Otros roles ven información pero no formularios administrativos. Si Carlos incorpora tutor, coordinador u otros permisos, acuerden el mapa de permisos antes de cambiar esa condición. El frontend nunca sustituye la autorización de la API.

## 11. Capturas para tu entrega

El paquete incluye capturas reales de una ejecución controlada con alumnos ficticios. Úsalas como referencia de encuadre y reemplázalas por evidencias de la versión final del equipo:

1. `01_dashboard.png`: tarjetas, filtros y distribución.
2. `02_estudiantes.png`: registro y directorio.
3. `03_historial_academico.png`: notas y alerta.
4. `04_prediccion.png`: formulario completo.
5. `05_resultado_ia.png`: salida de una inferencia real del modelo base.
6. `06_reportes.png`: tabla exportable.
7. `07_movil.png`: adaptación a pantalla móvil.

No captures `.env`, tokens, contraseñas ni datos personales reales. Los pies sugeridos están en `docs/MANUAL_USUARIO.md`.

## 12. Entregar tu avance en Git

Desde la raíz del repositorio:

```powershell
git status
git diff --stat
git add frontend/src frontend/index.html frontend/package.json frontend/package-lock.json frontend/tsconfig.json frontend/.env.example frontend/.gitignore
git diff --cached --stat
git commit -m "feat(frontend): separa vistas y conecta modulos SIPDE"
git push -u origin feature/nancy-frontend
```

Revisa el contenido preparado antes del commit. No uses `git add .` sin revisar. No subas `.env`, `node_modules`, bases locales ni el modelo entrenado. Abre una solicitud de revisión para Carlos y adjunta los resultados de compilación y pruebas. Los documentos del paquete pueden copiarse a una carpeta acordada con Omar para no sobrescribir capítulos en edición.

## 13. Problemas frecuentes

| Síntoma                                   | Qué revisar                                                                        |
| ----------------------------------------- | ---------------------------------------------------------------------------------- |
| No conecta con la API                     | Backend encendido, URL correcta, puerto y CORS                                     |
| El login rechaza la cuenta                | Credenciales existentes en el backend; no se incluyen credenciales en este paquete |
| Te devuelve al login                      | API respondió 401; vuelve a autenticarte                                           |
| Error 403                                 | Permisos de tu usuario, revisados por Carlos                                       |
| Matrícula duplicada                       | Cambia la matrícula o consulta el registro existente                               |
| Inscripción duplicada                     | Ya existe el mismo alumno, materia y periodo; editar exige la ruta correspondiente |
| Error 422                                 | Revisa los campos y el detalle del mensaje                                         |
| Modelo no entrenado (503)                 | Carlos debe entrenar, guardar y configurar el archivo compatible                   |
| Ruta no disponible (404)                  | Bandera activada antes de que se implemente la ruta o contrato distinto            |
| Cambié `.env` y no se aplica              | Detén y reinicia Vite                                                              |
| Puerto 5173 ocupado                       | Cierra el servidor anterior; no cambies el puerto sin actualizar CORS              |
| Los códigos de IA no corresponden a ESCOM | El esquema pertenece al dataset original; requiere adaptación validada             |

## 14. Límite de esta entrega

Se completa el trabajo de interfaz y su conexión con la API base disponible. Quedan sujetos al backend de Carlos los permisos adicionales, edición/bajas, catálogos, importación, guardado de predicciones y un modelo institucional con variables apropiadas. No se alteró su código ni se publicaron cambios en GitHub.

La revisión automatizada se describe en `docs/VALIDACION_REALIZADA.md`. El backend de prueba utilizó SQLite y el modelo base para comprobar integración; la migración y validación de PostgreSQL siguen a cargo de Carlos.
