-- SIPDE-SIM-20261203-v1 | datos ficticios | esquema 09a382f
-- Ejecutar el archivo completo en la base del backend. Las migraciones deben existir.
-- El lote es aditivo y transaccional; se cancela ante conflictos de contenido.
BEGIN;
SET LOCAL search_path TO public, pg_temp;
SET LOCAL lock_timeout = '5s';
SET LOCAL statement_timeout = '120s';
SELECT pg_advisory_xact_lock(hashtext('SIPDE-SIM-20261203-v1'));
DO $preflight$
DECLARE missing text;
BEGIN
  SELECT string_agg(name, ', ') INTO missing FROM unnest(ARRAY['public.careers','public.periods','public.subjects','public.audit_logs']) AS t(name)
  WHERE to_regclass(name) IS NULL;
  IF missing IS NOT NULL THEN
    RAISE EXCEPTION 'Faltan tablas: %. Carlos debe ejecutar alembic upgrade head primero.', missing;
  END IF;
END $preflight$;
CREATE TEMP TABLE sim_careers (code text PRIMARY KEY, name text NOT NULL UNIQUE, active boolean NOT NULL) ON COMMIT DROP;
CREATE TEMP TABLE sim_periods (code text PRIMARY KEY, name text NOT NULL, start_date date, end_date date, active boolean NOT NULL) ON COMMIT DROP;
CREATE TEMP TABLE sim_subjects (code text PRIMARY KEY, name text NOT NULL, credits integer NOT NULL, active boolean NOT NULL) ON COMMIT DROP;
INSERT INTO sim_careers (code, name, active) VALUES
  ('SIMISI-IIA', '[SIM] Ingeniería en Inteligencia Artificial', TRUE),
  ('SIMISI-ISC', '[SIM] Ingeniería en Sistemas Computacionales', TRUE),
  ('SIMISI-LCD', '[SIM] Licenciatura en Ciencia de Datos', TRUE);
INSERT INTO sim_periods (code, name, start_date, end_date, active) VALUES
  ('SIM-2026-1', '[SIM] Periodo de práctica 2026-1', '2026-01-19', '2026-06-30', TRUE),
  ('SIM-2026-2', '[SIM] Periodo de práctica 2026-2', '2026-07-27', '2026-12-18', TRUE);
INSERT INTO sim_subjects (code, name, credits, active) VALUES
  ('SIMISI-M01', '[SIM] Fundamentos de programación', 6, TRUE),
  ('SIMISI-M02', '[SIM] Matemáticas para cómputo', 6, TRUE),
  ('SIMISI-M03', '[SIM] Lógica computacional', 4, TRUE),
  ('SIMISI-M04', '[SIM] Comunicación técnica', 4, TRUE),
  ('SIMISI-M05', '[SIM] Estructuras de datos', 6, TRUE),
  ('SIMISI-M06', '[SIM] Probabilidad aplicada', 6, TRUE),
  ('SIMISI-M07', '[SIM] Fundamentos de bases de datos', 4, TRUE),
  ('SIMISI-M08', '[SIM] Modelado computacional', 4, TRUE),
  ('SIMISI-M09', '[SIM] Introducción a IA', 6, TRUE),
  ('SIMISI-M10', '[SIM] Análisis exploratorio', 6, TRUE),
  ('SIMISI-M11', '[SIM] Redes y servicios', 4, TRUE),
  ('SIMISI-M12', '[SIM] Proyecto de software', 4, TRUE);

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

INSERT INTO careers(code,name,active) SELECT code,name,active FROM sim_careers ON CONFLICT(code) DO NOTHING;
INSERT INTO periods(code,name,start_date,end_date,active) SELECT code,name,start_date,end_date,active FROM sim_periods ON CONFLICT(code) DO NOTHING;
INSERT INTO subjects(code,name,credits,active) SELECT code,name,credits,active FROM sim_subjects ON CONFLICT(code) DO NOTHING;

INSERT INTO audit_logs(user_id,action,entity,entity_id,detail,created_at)
SELECT NULL,'importar','datos_sinteticos',0,'{"batch_id": "SIPDE-SIM-20261203-v1", "phase": "catalogos", "synthetic": true, "actor": "SQL/current_user", "source_commit": "09a382f2302c072c5f3b1768e23c78e204381e8f", "counts": {"careers": 3, "periods": 2, "subjects": 12}}'::jsonb || jsonb_build_object('db_role',current_user),CURRENT_TIMESTAMP
WHERE NOT EXISTS (SELECT 1 FROM audit_logs WHERE entity='datos_sinteticos'
  AND detail::jsonb->>'batch_id'='SIPDE-SIM-20261203-v1' AND detail::jsonb->>'phase'='catalogos');
COMMIT;
SELECT 'Catálogos SIM disponibles' AS resultado;
