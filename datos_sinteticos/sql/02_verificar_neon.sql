-- SOLO LECTURA. Recuentos limitados a las matrículas de este lote.
SELECT count(*) AS estudiantes_simulados, count(*) FILTER(WHERE active) AS activos,
count(*) FILTER(WHERE status='baja_temporal') AS baja_temporal,
count(*) FILTER(WHERE status='baja_definitiva') AS baja_definitiva,
count(*) FILTER(WHERE status='egresado') AS egresados
FROM students WHERE enrollment_number LIKE 'SIM-ISI-20261203-%';

SELECT count(*) AS inscripciones, count(e.grade) AS evaluadas,
count(*) FILTER(WHERE e.grade IS NULL) AS pendientes
FROM enrollments e JOIN students s ON s.id=e.student_id
WHERE s.enrollment_number LIKE 'SIM-ISI-20261203-%';

WITH resumen AS (
 SELECT s.id,s.enrollment_number,s.full_name,s.active,s.employed,s.work_hours_weekly,s.status,
 count(e.grade) AS evaluadas, count(e.grade) FILTER(WHERE e.grade<6) AS reprobadas,
 round(avg(e.grade)::numeric,2) AS promedio
 FROM students s LEFT JOIN enrollments e ON e.student_id=s.id
 WHERE s.enrollment_number LIKE 'SIM-ISI-20261203-%'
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
WHERE s.enrollment_number LIKE 'SIM-ISI-20261203-%'
AND (m.id IS NULL OR p.id IS NULL OR p.code<>e.term OR e.grade NOT BETWEEN 0 AND 10);

SELECT id,action,entity,created_at,detail FROM audit_logs
WHERE entity='datos_sinteticos' AND detail::jsonb->>'batch_id'='SIPDE-SIM-20261203-v1' ORDER BY id;
