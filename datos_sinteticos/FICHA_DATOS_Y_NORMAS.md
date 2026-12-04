# Ficha técnica y criterios de calidad de los datos sintéticos

**Identificador:** SIPDE-SIM-20261203-v1. **Fecha:** 3 de diciembre de 2026.

## Procedencia y uso previsto

El lote se generó mediante reglas y selección pseudoaleatoria con semilla
`20261203`. Ningún expediente procede de SAES, listas de grupo, expedientes
institucionales, redes sociales o una base de estudiantes reales. La etiqueta
`[SIMULADO]` y las matrículas `SIM-ISI-20261203-...` permiten reconocer los casos.
No es un conjunto de personas reales anonimizado.

Sirve para demostrar directorio, filtros, paginación, historial, notas pendientes,
reglas académicas, estados y reportes. Los conteos y las distribuciones se
diseñaron para cubrir escenarios de prueba. No estiman tasas de reprobación,
abandono, trabajo o egreso de ESCOM. Un nombre generado puede coincidir
casualmente con el de una persona, pero no representa su expediente.

Las denominaciones de las tres carreras se toman como contexto de la oferta
publicada por ESCOM [1]. Las materias, sus códigos y créditos, fechas de periodos
y matrículas son de práctica y se identifican como simulados.

## Reglas de aceptación del proyecto

| ID | Regla adoptada | Evidencia prevista |
|---|---|---|
| DS-01 | Matrícula ficticia única, de hasta 40 caracteres. | Clave única y prefijo reservado del lote. |
| DS-02 | Nombre de 2 a 160 caracteres, marcado `[SIMULADO]`. | Validación del contrato del backend. |
| DS-03 | Semestre entero de 1 a 20. | Contrato y restricciones de base. |
| DS-04 | Horas enteras de 0 a 100; cero si no trabaja. | Validación del lote y columna laboral coherente. |
| DS-05 | Nota entre 0 y 10 o nula; 0 es una calificación. | Contrato y restricción de base. |
| DS-06 | Nota 6 aprobatoria; nota inferior a 6 reprobatoria. | Comparación con `academic_alert`. |
| DS-07 | Una inscripción por estudiante, materia y periodo. | Clave única compuesta. |
| DS-08 | Carreras, materias y periodos deben existir y corresponder a los códigos del lote. | Relaciones y validación de claves. |
| DS-09 | `active` debe coincidir con `status == activo`. | Validación antes de cargar. |
| DS-10 | Si el lote coincide con datos existentes, se reutilizan; ante diferencias se cancela. | Prueba de repetición y prueba de conflicto. |
| DS-11 | Un fallo en el cargador o SQL revierte las altas del lote. | Prueba de fallo inducido después de insertar. |
| DS-12 | Las acciones de carga dejan trazabilidad de lote, origen y responsable técnico. | Bitácora y manifiesto. |
| DS-13 | No crear contraseñas, usuarios ni permisos de demostración arbitrarios. | Revisión de tablas afectadas. |
| DS-14 | No inventar salidas de IA ni etiquetas observadas de deserción. | Cero filas nuevas de `prediction_logs` en las pruebas. |

Los CSV operativos contienen únicamente columnas admitidas por el importador.
La referencia de alertas es un archivo externo de comprobación: no se añade una
columna de «riesgo esperado» a `students`. Se conserva el esquema existente con
catálogos y claves foráneas. Esta entrega no modifica la normalización del modelo
ni afirma una evaluación formal de tercera forma normal.

## Normas utilizadas como referencia

### ISO/IEC 25012:2008 — calidad de datos

La norma ofrece un modelo para establecer y evaluar requisitos de calidad de
datos estructurados [2]. Como decisiones del proyecto se revisan campos
obligatorios, rangos, coherencia entre estado y actividad, claves únicas y
relaciones válidas. En estos datos, la comprobación evalúa conformidad con las
reglas declaradas; no demuestra veracidad respecto de alumnos reales.

### ISO/IEC 25010:2023 — calidad del producto

La norma proporciona un modelo de calidad para especificar y evaluar productos
de software [3]. En esta entrega se relacionan adecuación funcional y fiabilidad
con cargas verificables, repetición sin duplicados y reversión ante fallos. El
respeto de perfiles debe probarse en la interfaz; el script de carga es una
operación administrativa de BD, no una prueba del control de acceso web.

### ISO/IEC 5259-2:2024 — datos para analítica y aprendizaje automático

Esta parte de la serie aborda medidas de calidad para datos de analítica y ML
[4]. El lote documenta procedencia artificial, propósito y limitaciones. Sus
alertas esperadas verifican reglas académicas; no son resultados observados de
deserción. El material no permite demostrar representatividad ni validar el
modelo para ESCOM. No se incorpora al entrenamiento ni al conjunto de evaluación.

### Protección de datos personales

Para un eventual uso institucional de información de personas identificadas o
identificables, la LGPDPPSO aporta el marco de protección de datos de sujetos
obligados [5]. Este lote se construye sin expedientes reales y evita CURP,
domicilios, teléfonos, correos personales y datos de salud. Los principios de
finalidad, calidad y proporcionalidad orientan esa minimización. Las cuentas y
los registros reales que ya existan en el sistema requieren su propia revisión.

### Alcance de estas referencias

Se adoptan criterios del proyecto tomando como referencia los alcances públicos
de las normas y la legislación citada. Este paquete no es una certificación ISO,
un dictamen jurídico ni una prueba de cumplimiento integral de SIPDE. Las medidas
y umbrales de aceptación de la tabla DS son decisiones verificables del equipo.

## Escenarios y resultados esperados

| Escenario | Total | Activos | Condición de prueba |
|---|---:|---:|---|
| Alerta alta | 15 | 12 | Promedio inferior a 6 y dos o más reprobadas; algunos casos laborales agregan otra razón. |
| Alerta media | 15 | 12 | Una reprobada y promedio de al menos 6. |
| Alerta baja | 15 | 12 | Calificaciones aprobatorias, con casos en el límite de 6. |
| Sin datos | 15 | 12 | Cuatro inscripciones pendientes, sin notas numéricas. |

Los 45 expedientes con evaluaciones tienen ocho inscripciones en dos periodos.
Los 15 sin datos tienen cuatro inscripciones pendientes en el segundo periodo.
En total hay 420 inscripciones, 351 notas numéricas y 69 pendientes.

El estado «egresado» es una condición ficticia de prueba. Los historiales de este
lote son parciales y no pretenden acreditar un plan de estudios completo.

## Separación y trazabilidad

- Los nombres y códigos SIM permiten filtrar las demostraciones y evitar
  presentarlas como registros oficiales.
- No se cambia `ml/data/dataset.csv` ni el esquema de variables del modelo.
- El cargador local usa una cuenta administradora existente para atribuir la
  operación, valida su estado y añade un evento del lote.
- El SQL registra el rol de base que lo ejecutó. No atribuye la carga a una
  cuenta web ficticia.
- La carga no elimina filas ni sobrescribe diferencias en registros existentes.
- No se incluyen cadenas de conexión, claves JWT ni contraseñas en el paquete.
- La evidencia adjunta corresponde a bases temporales de prueba, no a una
  ejecución en el equipo de Nancy, Azure o Neon.

## Texto que puede incorporarse al documento del proyecto

### Leyenda para una demostración

> Base de demostración con datos sintéticos. Los expedientes no corresponden a
> alumnos reales ni representan registros o estadísticas oficiales del IPN/ESCOM.

### Descripción para el desarrollo y las pruebas

Para las pruebas funcionales de SIPDE se elaboró un lote de datos sintéticos
compuesto por 60 expedientes y 420 inscripciones. Las identidades, matrículas y
registros académicos se generaron de forma artificial y se señalaron con
identificadores de simulación. Se verificaron los contratos de entrada, la
unicidad de claves, la integridad referencial y la coherencia entre estado,
actividad y condición laboral. Se incluyeron escenarios de alerta alta, media,
baja y ausencia de calificaciones, contrastados con las reglas implementadas.
El lote se destinó a demostrar el funcionamiento de la aplicación y no a
representar estadísticas institucionales ni evaluar la capacidad predictiva del
modelo con población de ESCOM. Los criterios de calidad se documentaron tomando
como referencia ISO/IEC 25012, ISO/IEC 25010 e ISO/IEC 5259-2; estas referencias no
constituyen una certificación del sistema.

## Referencias

[1] Escuela Superior de Cómputo, IPN, «Oferta educativa», consulta: 3 de diciembre de 2026. https://www.escom.ipn.mx/

[2] ISO, «ISO/IEC 25012:2008 — Data quality model», consulta: 3 de diciembre de 2026. https://www.iso.org/standard/35736.html

[3] ISO, «ISO/IEC 25010:2023 — Product quality model», consulta: 3 de diciembre de 2026. https://www.iso.org/standard/78176.html

[4] ISO, «ISO/IEC 5259-2:2024 — Data quality measures», consulta: 3 de diciembre de 2026. https://www.iso.org/standard/81860.html

[5] Cámara de Diputados, «Ley General de Protección de Datos Personales en Posesión de Sujetos Obligados», texto consultado con última reforma DOF 14-11-2025; consulta: 3 de diciembre de 2026. https://www.diputados.gob.mx/LeyesBiblio/pdf/LGPDPPSO.pdf
