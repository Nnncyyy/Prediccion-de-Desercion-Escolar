# Validación realizada — frontend de Nancy

Fecha de ejecución: 25 de noviembre de 2026 (America/Mexico_City).

## Resultado

- TypeScript y compilación de producción con `npm run build`: correctos.
- 20 comprobaciones automatizadas de navegador: aprobadas.
- 7 capturas tomadas de la aplicación ejecutándose.
- Sin errores de ejecución de React en el recorrido verificado.

## Entorno y alcance

Se utilizó el backend original de `SIPDE_Proyecto_Base_GitHub.zip`, una base SQLite temporal, una cuenta de prueba y tres alumnos ficticios. El script original de entrenamiento generó un modelo temporal para verificar la inferencia real desde el formulario. No se modificaron archivos del backend ni se entregan sus credenciales de prueba.

Las entradas del ejemplo ML corresponden a la primera fila del dataset base, no a los alumnos ficticios del sistema. La prueba confirma la conexión técnica y la presentación del resultado; Carlos debe evaluar el modelo definitivo y su pertinencia para el problema institucional.

La respuesta 503 de modelo ausente y el 401 durante una sesión se simularon interceptando solicitudes para verificar manejo de errores. El login correcto/incorrecto, altas, duplicados, calificaciones, consulta de alertas, inferencia, descarga e impresión se comprobaron contra la aplicación y la API reales del entorno de prueba.

## Comprobaciones

| Comprobación | Estado |
|---|---|
| Login rechaza credenciales incorrectas | Aprobada |
| Login real y dashboard vacío | Aprobada |
| Alta de alumno con persistencia real | Aprobada |
| Matrícula duplicada muestra 409 sin duplicar | Aprobada |
| Extensiones ausentes quedan deshabilitadas | Aprobada |
| Alumno sin notas se muestra sin datos | Aprobada |
| Alta de materia e inscripción con calificación | Aprobada |
| Inscripción duplicada muestra conflicto | Aprobada |
| Cambio rápido de alumno limpia el expediente anterior | Aprobada |
| Dashboard usa alertas reales y filtros | Aprobada |
| Predicción vacía muestra validación de 34 variables | Aprobada |
| Inferencia real del modelo y probabilidad por clase | Aprobada |
| Editar variables invalida resultado anterior | Aprobada |
| 503 modelo no disponible produce error visible | Aprobada |
| Filtros y descarga CSV de datos del servidor | Aprobada |
| CSV escapa comillas y evita fórmulas | Aprobada |
| Estilos de impresión generan PDF | Aprobada |
| 401 durante una sesión devuelve al login | Aprobada |
| Vista móvil no desborda horizontalmente | Aprobada |
| Sin errores de ejecución en React | Aprobada |

## Pendientes de validación conjunta

- PostgreSQL y migraciones.
- Rutas nuevas: edición/baja, catálogos, importación e historial de predicciones.
- Matriz de permisos adicional al administrador del backend base.
- Variables, codificación, evaluación e historial del modelo definitivo.
- Instalación desde cero en las computadoras de Nancy y Carlos.
- Documento extendido de PT_01–PT_14 a cargo de Leonardo.

El script auxiliar de control se ejecutó en el entorno de preparación. Los pasos manuales para repetir los casos sin instalar herramientas adicionales están en `PRUEBAS_FRONTEND.md`. Los resultados estructurados se incluyen en `resultado_pruebas.json`.
