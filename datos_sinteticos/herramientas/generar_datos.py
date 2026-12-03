from pathlib import Path
from collections import Counter
from decimal import Decimal
import csv
import hashlib
import json
import random

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / 'csv'
DATA.mkdir(parents=True, exist_ok=True)
SQL = ROOT / 'sql'
SQL.mkdir(exist_ok=True)
BATCH = 'SIPDE-SIM-20261203-v1'
PREFIX = 'SIM-ISI-20261203-'
SOURCE_COMMIT = '09a382f2302c072c5f3b1768e23c78e204381e8f'
rng = random.Random(20261203)

def csv_write(name, fields, rows):
    with (DATA / name).open('w', encoding='utf-8-sig', newline='') as file:
        writer = csv.DictWriter(file, fieldnames=fields)
        writer.writeheader()
        writer.writerows(rows)

careers = [
    dict(code='SIMISI-IIA', name='[SIM] Ingeniería en Inteligencia Artificial', active=True),
    dict(code='SIMISI-ISC', name='[SIM] Ingeniería en Sistemas Computacionales', active=True),
    dict(code='SIMISI-LCD', name='[SIM] Licenciatura en Ciencia de Datos', active=True),
]
periods = [
    dict(code='SIM-2026-1', name='[SIM] Periodo de práctica 2026-1', start_date='2026-01-19', end_date='2026-06-30', active=True),
    dict(code='SIM-2026-2', name='[SIM] Periodo de práctica 2026-2', start_date='2026-07-27', end_date='2026-12-18', active=True),
]
subject_names = ['Fundamentos de programación', 'Matemáticas para cómputo', 'Lógica computacional',
                 'Comunicación técnica', 'Estructuras de datos', 'Probabilidad aplicada',
                 'Fundamentos de bases de datos', 'Modelado computacional', 'Introducción a IA',
                 'Análisis exploratorio', 'Redes y servicios', 'Proyecto de software']
subjects = [dict(code=f'SIMISI-M{i+1:02d}', name='[SIM] '+name, credits=[6,6,4,4][i % 4], active=True)
            for i, name in enumerate(subject_names)]
first = ['Ana', 'Luis', 'Mariana', 'Diego', 'Valeria', 'Mateo', 'Sofía', 'Daniel', 'Camila', 'Andrés',
         'Lucía', 'Emiliano', 'Renata', 'Pablo', 'Elena', 'Javier', 'Paula', 'Gabriel', 'Natalia', 'Iván']
last = ['Robles', 'Méndez', 'Salgado', 'Fuentes', 'Ríos', 'Cortés', 'Vega', 'Navarro', 'Luna', 'Campos',
        'Serrano', 'Molina', 'Acosta', 'Pineda', 'Delgado', 'Castro', 'Ortega', 'Soto', 'Flores', 'Herrera']
students = []
enrollments = []
reference = []
for idx in range(60):
    group, position = divmod(idx, 15)
    profile = ['alta', 'media', 'baja', 'sin_datos'][group]
    career = careers[idx % 3]
    state = 'activo'
    if position >= 12:
        state = ['baja_temporal', 'baja_definitiva', 'egresado', 'baja_temporal'][group]
    semester = 8 if state == 'egresado' else (1 if group == 3 else 2 + idx % 5)
    employed = idx % 2 == 0
    hours = [10,20,30,40][(idx // 2) % 4] if employed else 0
    student = dict(enrollment_number=f'{PREFIX}{idx+1:03d}',
                   full_name=f'[SIMULADO] {first[idx%20]} {last[idx//20]} {last[(idx*7+5)%20]}',
                   semester=semester, career_code=career['code'], program=career['name'],
                   employed='si' if employed else 'no', work_hours_weekly=hours, status=state,
                   tutor_email='')
    students.append(student)
    if group == 0:
        grades = [rng.choice([3.5,4.0,4.5,5.0,5.5]) for _ in range(8)]
        grades[4] = 6.0
        if idx == 0: grades[0] = 0.0
        if position % 3 == 0: grades[-1] = None
    elif group == 1:
        grades = [rng.choice([6.0,7.0,8.0,8.5,9.0,10.0]) for _ in range(8)]
        grades[0] = rng.choice([4.0,5.0,5.9])
    elif group == 2:
        grades = [rng.choice([6.0,7.0,8.0,8.5,9.0,9.5,10.0]) for _ in range(8)]
        if position == 0: grades[0], grades[1] = 6.0, 10.0
        if position % 4 == 0: grades[-1] = None
    else:
        grades = [None]*4
    rows = []
    for g, grade in enumerate(grades):
        period = periods[1] if group == 3 or g >= 4 else periods[0]
        # Cada carrera usa un subconjunto distinto, pero los nombres son de práctica.
        subject = subjects[(g % 4 + (idx % 3)*4)]
        row = dict(enrollment_number=student['enrollment_number'], subject_code=subject['code'],
                   term=period['code'], grade='' if grade is None else grade)
        rows.append(row)
    enrollments.extend(rows)
    values = [g for g in grades if g is not None]
    avg = round(sum(values)/len(values),2) if values else None
    failed = sum(g < 6 for g in values)
    reasons = []
    if failed >= 2: reasons.append('RA_01_R1')
    if avg is not None and avg < 6: reasons.append('RA_01_R2')
    if employed and hours >= 30 and failed >= 1: reasons.append('RA_01_R3')
    level = 'sin_datos' if not values else 'alta' if len(reasons)>=2 else 'media' if reasons or failed==1 else 'baja'
    assert level == profile
    reference.append(dict(enrollment_number=student['enrollment_number'], full_name=student['full_name'],
                          status=state, expected_alert=level, average='' if avg is None else avg,
                          failed_subjects=failed, evaluated_subjects=len(values),
                          pending_subjects=len(grades)-len(values), reasons=';'.join(reasons)))

student_fields = ['enrollment_number','full_name','semester','career_code','program','employed','work_hours_weekly','status','tutor_email']
csv_write('00_carreras.csv',list(careers[0]),careers)
csv_write('00_periodos.csv',list(periods[0]),periods)
csv_write('00_materias.csv',list(subjects[0]),subjects)
csv_write('01_estudiantes_activos.csv',student_fields,[dict(s,status='activo') for s in students])
csv_write('02_inscripciones.csv',['enrollment_number','subject_code','term','grade'],enrollments)
csv_write('03_estados_finales.csv',student_fields,students)
csv_write('04_alertas_esperadas_NO_IMPORTAR.csv',list(reference[0]),reference)

dataset = dict(batch_id=BATCH, source_commit=SOURCE_COMMIT, seed=20261203, prefix=PREFIX,
               notice='Datos totalmente ficticios de demostración. No son registros oficiales de IPN/ESCOM.',
               careers=careers, periods=periods, subjects=subjects, students=students,
               enrollments=enrollments, expected_alerts=reference)
(ROOT/'datos.json').write_text(json.dumps(dataset,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')

def literal(value):
    if value is None or value == '': return 'NULL'
    if isinstance(value,bool): return 'TRUE' if value else 'FALSE'
    if isinstance(value,(int,float)): return str(value)
    return "'"+str(value).replace("'","''")+"'"

def values_sql(table, columns, rows):
    values = ',\n'.join('  ('+', '.join(literal(r[c]) for c in columns)+')' for r in rows)
    return f"INSERT INTO {table} ({', '.join(columns)}) VALUES\n{values};\n"

staging_catalogs = '''CREATE TEMP TABLE sim_careers (code text PRIMARY KEY, name text NOT NULL UNIQUE, active boolean NOT NULL) ON COMMIT DROP;
CREATE TEMP TABLE sim_periods (code text PRIMARY KEY, name text NOT NULL, start_date date, end_date date, active boolean NOT NULL) ON COMMIT DROP;
CREATE TEMP TABLE sim_subjects (code text PRIMARY KEY, name text NOT NULL, credits integer NOT NULL, active boolean NOT NULL) ON COMMIT DROP;
'''
for name,rows in [('careers',careers),('periods',periods),('subjects',subjects)]:
    staging_catalogs += values_sql('sim_'+name,list(rows[0]),rows)

catalog_checks = '''
DO $check$
BEGIN
  IF EXISTS (SELECT 1 FROM careers c JOIN sim_careers x USING(code)
    WHERE (c.name,c.active) IS DISTINCT FROM (x.name,x.active))
    OR EXISTS (SELECT 1 FROM careers c JOIN sim_careers x ON c.name=x.name WHERE c.code<>x.code)
    THEN RAISE EXCEPTION 'Conflicto en carreras SIM. No se sobrescribió ningún registro.'; END IF;
  IF EXISTS (SELECT 1 FROM periods p JOIN sim_periods x USING(code)
    WHERE (p.name,p.start_date,p.end_date,p.active) IS DISTINCT FROM (x.name,x.start_date,x.end_date,x.active))
    THEN RAISE EXCEPTION 'Conflicto en periodos SIM. No se sobrescribió ningún registro.'; END IF;
  IF EXISTS (SELECT 1 FROM subjects s JOIN sim_subjects x USING(code)
    WHERE (s.name,s.credits,s.active) IS DISTINCT FROM (x.name,x.credits,x.active))
    THEN RAISE EXCEPTION 'Conflicto en materias SIM. No se sobrescribió ningún registro.'; END IF;
END $check$;
'''
catalog_apply = '''
INSERT INTO careers(code,name,active) SELECT code,name,active FROM sim_careers ON CONFLICT(code) DO NOTHING;
INSERT INTO periods(code,name,start_date,end_date,active) SELECT code,name,start_date,end_date,active FROM sim_periods ON CONFLICT(code) DO NOTHING;
INSERT INTO subjects(code,name,credits,active) SELECT code,name,credits,active FROM sim_subjects ON CONFLICT(code) DO NOTHING;
'''

def start(required):
    array = ','.join(literal('public.'+x) for x in required)
    return f'''-- {BATCH} | datos ficticios | esquema {SOURCE_COMMIT[:7]}
-- Ejecutar el archivo completo en la base del backend. Las migraciones deben existir.
-- El lote es aditivo y transaccional; se cancela ante conflictos de contenido.
BEGIN;
SET LOCAL search_path TO public, pg_temp;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
SELECT pg_advisory_xact_lock(hashtext('{BATCH}'));
DO $preflight$
DECLARE missing text;
BEGIN
  SELECT string_agg(name, ', ') INTO missing FROM unnest(ARRAY[{array}]) AS t(name)
  WHERE to_regclass(name) IS NULL;
  IF missing IS NOT NULL THEN
    RAISE EXCEPTION 'Faltan tablas: %. Carlos debe ejecutar alembic upgrade head primero.', missing;
  END IF;
END $preflight$;
'''

def audit(phase, counts):
    detail = json.dumps(dict(batch_id=BATCH, phase=phase, synthetic=True, actor='SQL/current_user',
                             source_commit=SOURCE_COMMIT, counts=counts), ensure_ascii=False)
    return f'''
INSERT INTO audit_logs(user_id,action,entity,entity_id,detail,created_at)
SELECT NULL,'importar','datos_sinteticos',0,{literal(detail)}::jsonb || jsonb_build_object('db_role',current_user),CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM audit_logs WHERE entity='datos_sinteticos'
  AND detail::jsonb->>'batch_id'='{BATCH}' AND detail::jsonb->>'phase'='{phase}');
'''

catalog_sql = start(['careers','periods','subjects','audit_logs']) + staging_catalogs + catalog_checks + catalog_apply
catalog_sql += audit('catalogos',dict(careers=3,periods=2,subjects=12))
catalog_sql += "COMMIT;\nSELECT 'Catálogos SIM disponibles' AS resultado;\n"
(SQL/'00_catalogos_para_importacion_csv.sql').write_text(catalog_sql,encoding='utf-8')

seed = start(['careers','periods','subjects','students','enrollments','audit_logs'])
seed += staging_catalogs
seed += '''CREATE TEMP TABLE sim_students (
  enrollment_number text PRIMARY KEY, full_name text NOT NULL, program text NOT NULL,
  career_code text NOT NULL REFERENCES sim_careers(code), semester integer NOT NULL CHECK(semester BETWEEN 1 AND 20),
  employed boolean NOT NULL, work_hours_weekly integer NOT NULL CHECK(work_hours_weekly BETWEEN 0 AND 100),
  active boolean NOT NULL, status text NOT NULL CHECK(status IN ('activo','baja_temporal','baja_definitiva','egresado')),
  CHECK(active=(status='activo')), CHECK(employed OR work_hours_weekly=0)
) ON COMMIT DROP;
CREATE TEMP TABLE sim_enrollments (
  enrollment_number text NOT NULL REFERENCES sim_students(enrollment_number),
  subject_code text NOT NULL REFERENCES sim_subjects(code), term text NOT NULL REFERENCES sim_periods(code),
  grade double precision CHECK(grade BETWEEN 0 AND 10),
  PRIMARY KEY(enrollment_number,subject_code,term)
) ON COMMIT DROP;
'''
student_sql_rows = [dict(enrollment_number=s['enrollment_number'],full_name=s['full_name'],program=s['program'],
                         career_code=s['career_code'],semester=s['semester'],employed=s['employed']=='si',
                         work_hours_weekly=s['work_hours_weekly'],active=s['status']=='activo',status=s['status']) for s in students]
seed += values_sql('sim_students',list(student_sql_rows[0]),student_sql_rows)
seed += values_sql('sim_enrollments',list(enrollments[0]),enrollments)
seed += catalog_checks
student_conflicts = '''
DO $conflicts$
BEGIN
  IF EXISTS (SELECT 1 FROM students s JOIN sim_students x USING(enrollment_number)
    LEFT JOIN careers c ON c.id=s.career_id
    WHERE (s.full_name,s.program,c.code,s.semester,s.employed,s.work_hours_weekly,s.active,s.status)
      IS DISTINCT FROM (x.full_name,x.program,x.career_code,x.semester,x.employed,x.work_hours_weekly,x.active,x.status))
    THEN RAISE EXCEPTION 'Hay una matrícula del lote con contenido diferente. Se cancela para preservar los datos.'; END IF;
  IF EXISTS (SELECT 1 FROM enrollments e JOIN students s ON s.id=e.student_id
    JOIN subjects m ON m.id=e.subject_id
    JOIN sim_enrollments x ON x.enrollment_number=s.enrollment_number AND x.subject_code=m.code AND x.term=e.term
    LEFT JOIN periods p ON p.id=e.period_id
    WHERE e.grade IS DISTINCT FROM x.grade OR p.code IS DISTINCT FROM x.term)
    THEN RAISE EXCEPTION 'Hay una inscripción SIM con contenido diferente. Se cancela para preservar los datos.'; END IF;
END $conflicts$;
'''
seed += student_conflicts + catalog_apply
seed += '''
INSERT INTO students(enrollment_number,full_name,program,career_id,tutor_id,semester,employed,work_hours_weekly,active,status,created_at,updated_at)
SELECT x.enrollment_number,x.full_name,x.program,c.id,NULL,x.semester,x.employed,x.work_hours_weekly,x.active,x.status,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP
FROM sim_students x JOIN careers c ON c.code=x.career_code
ON CONFLICT(enrollment_number) DO NOTHING;
INSERT INTO enrollments(student_id,subject_id,term,period_id,grade,updated_at)
SELECT s.id,m.id,x.term,p.id,x.grade,CURRENT_TIMESTAMP FROM sim_enrollments x
JOIN students s ON s.enrollment_number=x.enrollment_number JOIN subjects m ON m.code=x.subject_code
JOIN periods p ON p.code=x.term ON CONFLICT(student_id,subject_id,term) DO NOTHING;
'''
# La misma comprobación después de insertar cubre colisiones concurrentes sin actualizar datos existentes.
seed += catalog_checks + student_conflicts
seed += '''
DO $counts$
BEGIN
  IF (SELECT count(*) FROM students s JOIN sim_students x USING(enrollment_number))<>60
  OR (SELECT count(*) FROM enrollments e JOIN students s ON s.id=e.student_id
      JOIN subjects m ON m.id=e.subject_id JOIN sim_enrollments x ON x.enrollment_number=s.enrollment_number
      AND x.subject_code=m.code AND x.term=e.term)<>420
  THEN RAISE EXCEPTION 'La carga no coincide con el tamaño esperado. Se revierte el lote.'; END IF;
END $counts$;
'''
seed += audit('completo',dict(careers=3,periods=2,subjects=12,students=60,enrollments=420))
seed += '''COMMIT;
SELECT 'Lote sintético confirmado. Ejecuta 02_verificar_neon.sql.' AS resultado;
'''
(SQL/'01_cargar_neon.sql').write_text(seed,encoding='utf-8')

verify = f'''-- SOLO LECTURA. Recuentos limitados a las matrículas de este lote.
SELECT count(*) AS estudiantes_simulados, count(*) FILTER(WHERE active) AS activos,
count(*) FILTER(WHERE status='baja_temporal') AS baja_temporal,
count(*) FILTER(WHERE status='baja_definitiva') AS baja_definitiva,
count(*) FILTER(WHERE status='egresado') AS egresados
FROM students WHERE enrollment_number LIKE '{PREFIX}%';

SELECT count(*) AS inscripciones, count(e.grade) AS evaluadas,
count(*) FILTER(WHERE e.grade IS NULL) AS pendientes
FROM enrollments e JOIN students s ON s.id=e.student_id
WHERE s.enrollment_number LIKE '{PREFIX}%';

WITH resumen AS (
 SELECT s.id,s.enrollment_number,s.full_name,s.active,s.employed,s.work_hours_weekly,s.status,
 count(e.grade) AS evaluadas, count(e.grade) FILTER(WHERE e.grade<6) AS reprobadas,
 round(avg(e.grade)::numeric,2) AS promedio
 FROM students s LEFT JOIN enrollments e ON e.student_id=s.id
 WHERE s.enrollment_number LIKE '{PREFIX}%'
 GROUP BY s.id,s.enrollment_number,s.full_name,s.active,s.employed,s.work_hours_weekly,s.status
), razones AS (
 SELECT *, (CASE WHEN reprobadas>=2 THEN 1 ELSE 0 END + CASE WHEN promedio<6 THEN 1 ELSE 0 END
 + CASE WHEN employed AND work_hours_weekly>=30 AND reprobadas>=1 THEN 1 ELSE 0 END) AS numero_razones FROM resumen
), niveles AS (
 SELECT *,CASE WHEN evaluadas=0 THEN 'sin_datos' WHEN numero_razones>=2 THEN 'alta'
 WHEN numero_razones>=1 OR reprobadas=1 THEN 'media' ELSE 'baja' END AS alerta FROM razones
)
SELECT alerta,count(*) AS todos,count(*) FILTER(WHERE active) AS activos
FROM niveles GROUP BY alerta ORDER BY alerta;

-- Debe devolver cero filas.
SELECT s.enrollment_number,e.id AS inscripcion FROM enrollments e JOIN students s ON s.id=e.student_id
LEFT JOIN subjects m ON m.id=e.subject_id LEFT JOIN periods p ON p.id=e.period_id
WHERE s.enrollment_number LIKE '{PREFIX}%'
AND (m.id IS NULL OR p.id IS NULL OR p.code<>e.term OR e.grade NOT BETWEEN 0 AND 10);

SELECT id,action,entity,created_at,detail FROM audit_logs
WHERE entity='datos_sinteticos' AND detail::jsonb->>'batch_id'='{BATCH}' ORDER BY id;
'''
(SQL/'02_verificar_neon.sql').write_text(verify,encoding='utf-8')

counts=dict(students=60,careers=3,subjects=12,periods=2,enrollments=len(enrollments),
            evaluated=sum(e['grade']!='' for e in enrollments), pending=sum(e['grade']=='' for e in enrollments),
            status=dict(Counter(s['status'] for s in students)),
            alerts_all=dict(Counter(r['expected_alert'] for r in reference)),
            alerts_active=dict(Counter(r['expected_alert'] for r in reference if r['status']=='activo')))
(ROOT/'resumen.json').write_text(json.dumps(dict(batch_id=BATCH,synthetic=True,counts=counts),ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps(counts,ensure_ascii=False))
