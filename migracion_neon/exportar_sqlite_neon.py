"""Exporta la BD SQLite actual de SIPDE a un SQL PostgreSQL verificado. Solo biblioteca estándar."""
from __future__ import annotations

import argparse
from datetime import date, datetime, timezone
import hashlib
import json
import math
from pathlib import Path
import sqlite3
import sys
import uuid

ROOT = Path(__file__).resolve().parent

class JsonNull:
    """Distingue JSON null de SQL NULL durante la conversión."""

JSON_NULL=JsonNull()


def text_sql(value: str) -> str:
    """Hexadecimal UTF-8: preserva comillas, barras y saltos de línea sin interpolar SQL."""
    return "convert_from(decode('"+value.encode('utf-8').hex()+"','hex'),'UTF8')"


def literal(value, kind: str) -> str:
    if value is None:
        return 'NULL'
    if kind == 'boolean':
        return 'TRUE' if value else 'FALSE'
    if kind in {'integer','float'}:
        return repr(value)
    if kind == 'json':
        payload='null' if value is JSON_NULL else json.dumps(value,ensure_ascii=False,allow_nan=False,separators=(',',':'))
        return text_sql(payload) + '::json'
    if kind == 'date':
        return text_sql(value)+'::date'
    if kind == 'datetime':
        return text_sql(value)+'::timestamptz'
    return text_sql(value)


def normalize(value, col: dict, location: str):
    if value is None:
        if not col['nullable']:
            raise ValueError(location+': existe un nulo en una columna obligatoria.')
        return None
    kind=col['kind']
    if kind=='integer':
        if not isinstance(value,int) or isinstance(value,bool) or not -2147483648<=value<2147483647:
            raise ValueError(location+': entero incompatible con el esquema de PostgreSQL.')
        return value
    if kind=='boolean':
        if value not in (0,1) or not isinstance(value,int):
            raise ValueError(location+': el booleano debe ser 0 o 1 en SQLite.')
        return bool(value)
    if kind=='float':
        if not isinstance(value,(int,float)) or not math.isfinite(value):
            raise ValueError(location+': número inválido o no finito.')
        return float(value)
    if kind in {'text','date','datetime'}:
        if not isinstance(value,str) or '\x00' in value:
            raise ValueError(location+': texto incompatible con PostgreSQL.')
        if col.get('max_length') and len(value)>col['max_length']:
            raise ValueError(location+': texto más largo que lo permitido.')
        if kind=='date':
            try: return date.fromisoformat(value).isoformat()
            except ValueError: raise ValueError(location+': fecha inválida.') from None
        if kind=='datetime':
            try:
                stamp=datetime.fromisoformat(value.replace('Z','+00:00'))
            except ValueError:
                raise ValueError(location+': marca de tiempo inválida.') from None
            # Coincide con FechaUTC del backend: SQLite devuelve fechas sin zona.
            if stamp.tzinfo is None: stamp=stamp.replace(tzinfo=timezone.utc)
            return stamp.astimezone(timezone.utc).isoformat()
        return value
    if kind=='json':
        try:
            parsed=json.loads(value) if isinstance(value,str) else value
            json.dumps(parsed,ensure_ascii=False,allow_nan=False)
            if '\x00' in json.dumps(parsed,ensure_ascii=False): raise ValueError('nulo')
            return JSON_NULL if parsed is None else parsed
        except (ValueError,TypeError):
            raise ValueError(location+': contenido JSON inválido.') from None
    raise ValueError('Tipo de columna no soportado.')


def read_snapshot(path: Path, contract: dict) -> dict:
    with sqlite3.connect(str(path)) as db:
        db.row_factory=sqlite3.Row
        if db.execute('PRAGMA integrity_check').fetchone()[0]!='ok':
            raise ValueError('La copia SQLite no pasa la comprobación de integridad.')
        if db.execute('PRAGMA foreign_key_check').fetchone() is not None:
            raise ValueError('SQLite contiene referencias huérfanas. Revisa la base antes de migrar.')
        actual={r[0] for r in db.execute("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")}
        expected={t['name'] for t in contract['tables']}
        missing=expected-actual
        extra=actual-expected-{'alembic_version'}
        if missing or extra:
            raise ValueError('El esquema local difiere del soportado. Faltan: '+str(sorted(missing))+'; adicionales: '+str(sorted(extra))+'.')
        if 'alembic_version' in actual:
            versions=[r[0] for r in db.execute('SELECT version_num FROM alembic_version')]
            if versions not in ([],[contract['alembic_revision']]):
                raise ValueError('La revisión Alembic local no es la revisión inicial soportada por este exportador.')
        tables={}
        for table in contract['tables']:
            name=table['name']
            columns={c['name'] for c in table['columns']}
            actual_cols={r['name'] for r in db.execute(f'PRAGMA table_info("{name}")')}
            if actual_cols!=columns:
                raise ValueError('Las columnas de '+name+' difieren del contrato. Se cancela para evitar omitir datos.')
            rows=[]
            for row in db.execute(f'SELECT * FROM "{name}" ORDER BY id'):
                rows.append({col['name']:normalize(row[col['name']],col,f"{name}/id={row['id']}/{col['name']}") for col in table['columns']})
            if len({r['id'] for r in rows})!=len(rows): raise ValueError('ID repetido en '+name)
            if any(r['id']<=0 for r in rows): raise ValueError('Hay IDs no positivos en '+name)
            for unique in table['unique']:
                seen=set()
                for r in rows:
                    key=tuple(r[k] for k in unique)
                    if any(v is None for v in key): continue
                    if key in seen: raise ValueError('Hay una clave única repetida en '+name+'/'+','.join(unique))
                    seen.add(key)
            tables[name]=rows
    if not tables['students'] or not tables['users']:
        raise ValueError('El archivo no contiene estudiantes y usuarios. Confirma que es el sipde.db que usa tu backend.')
    for table in contract['tables']:
        for fk in table['foreign_keys']:
            valid={r[fk['target']] for r in tables[fk['table']]}
            if any(r[fk['column']] is not None and r[fk['column']] not in valid for r in tables[table['name']]):
                raise ValueError('Referencia inválida en '+table['name']+'/'+fk['column'])
    for r in tables['users']:
        if r['role'] not in {'admin','tutor','operador'}: raise ValueError('Hay un rol inválido en users.')
    for r in tables['students']:
        if not 1<=r['semester']<=20 or not 0<=r['work_hours_weekly']<=100:
            raise ValueError('Semestre u horas fuera de rango en students.')
        if r['status'] not in {'activo','baja_temporal','baja_definitiva','egresado'} or r['active']!=(r['status']=='activo'):
            raise ValueError('El estado de un estudiante es incompatible con su indicador active.')
    for r in tables['subjects']:
        if not 0<=r['credits']<=50: raise ValueError('Créditos fuera de rango en subjects.')
    for r in tables['enrollments']:
        if r['grade'] is not None and not 0<=r['grade']<=10: raise ValueError('Una nota no está entre 0 y 10.')
    for r in tables['prediction_logs']:
        if r['risk_category'] not in {'baja','media','alta'} or not 0<=r['probability_dropout']<=1:
            raise ValueError('Una predicción almacenada tiene categoría o probabilidad inválida.')
    for r in tables['audit_logs']:
        if r['action'] not in {'crear','editar','baja','reactivar','importar','predecir','login'}:
            raise ValueError('Hay una acción de bitácora que el esquema destino no admite.')
    return tables


def empty_guard(names: list[str], revision: str) -> str:
    array=','.join("'"+n+"'" for n in names)
    return f"""DO $empty$
DECLARE name text; occupied boolean;
BEGIN
  FOREACH name IN ARRAY ARRAY[{array}] LOOP
    IF to_regclass('public.'||name) IS NOT NULL THEN
      EXECUTE format('SELECT EXISTS(SELECT 1 FROM public.%I)',name) INTO occupied;
      IF occupied THEN RAISE EXCEPTION 'Destino con datos en %. Se cancela sin reemplazar filas. Usa una base SIPDE vacía.',name; END IF;
    END IF;
  END LOOP;
  IF to_regclass('public.alembic_version') IS NOT NULL THEN
    IF EXISTS(SELECT 1 FROM public.alembic_version WHERE version_num<>'{revision}') THEN
      RAISE EXCEPTION 'La revisión Alembic destino no coincide con el esquema soportado.';
    END IF;
  END IF;
END $empty$;
"""


def make_export(contract: dict, tables: dict, migration_id: str, snapshot_sha: str) -> tuple[str,str,dict]:
    names=[t['name'] for t in contract['tables']]
    revision=contract['alembic_revision']
    counts={name:len(rows) for name,rows in tables.items()}
    expected=counts|{'audit_logs':counts['audit_logs']+1}
    schema=(ROOT/'esquema_neon.sql').read_text(encoding='utf-8')
    guard=empty_guard(names,revision)
    sql=f"""-- SIPDE_SQLITE_NEON_EXPORT_V1 | {migration_id}
-- Contiene datos de cuentas y hashes. No publicar en GitHub ni pegar en un chat.
-- Destino: PostgreSQL SIPDE vacío. El archivo completo es una transacción.
BEGIN;
SET LOCAL search_path TO public, pg_temp;
SET LOCAL standard_conforming_strings=on;
SET LOCAL TIME ZONE 'UTC';
SET LOCAL lock_timeout='10s';
SET LOCAL statement_timeout='180s';
SELECT pg_advisory_xact_lock(hashtext('SIPDE_SQLITE_NEON_EXPORT_V1'));
"""+guard+schema+'\n'
    sql+='LOCK TABLE '+','.join('public.'+n for n in names)+' IN ACCESS EXCLUSIVE MODE;\n'
    sql+=guard
    # Validar columnas y tipos del destino también cuando las tablas ya existían vacías.
    for table in contract['tables']:
        values=','.join("('"+c['name']+"','"+c['udt']+"',"+('true' if c['nullable'] else 'false')+
                        ','+str(c.get('max_length','NULL::integer'))+')' for c in table['columns'])
        sql+=f"""DO $shape$
BEGIN
 IF EXISTS (
   SELECT 1 FROM (VALUES {values}) AS e(name,udt,nullable,maxlen)
   FULL JOIN (SELECT column_name,udt_name,is_nullable,character_maximum_length FROM information_schema.columns
              WHERE table_schema='public' AND table_name='{table['name']}') c ON c.column_name=e.name
   WHERE e.name IS NULL OR c.column_name IS NULL OR c.udt_name<>e.udt
      OR (c.is_nullable='YES')<>e.nullable OR c.character_maximum_length IS DISTINCT FROM e.maxlen
 ) THEN RAISE EXCEPTION 'Columnas incompatibles en {table['name']}. No se aplicaron datos.'; END IF;
END $shape$;
"""
    for table in contract['tables']:
        rows=tables[table['name']]
        columns=table['columns']
        for start in range(0,len(rows),100):
            part=rows[start:start+100]
            sql+='INSERT INTO public.'+table['name']+' ('+','.join(c['name'] for c in columns)+') VALUES\n'
            sql+=',\n'.join('('+','.join(literal(row[c['name']],c['kind']) for c in columns)+')' for row in part)+';\n'
    detail=dict(migration_id=migration_id,source_engine='sqlite',snapshot_sha256=snapshot_sha,
                source_commit=contract['source_commit'],counts=counts)
    # No se atribuye al administrador web una operación realizada con un rol de BD.
    sql+="INSERT INTO public.audit_logs(id,user_id,action,entity,entity_id,detail,created_at) SELECT "+\
         "COALESCE(max(id),0)+1,NULL,'importar','migracion_sqlite',0,"+literal(detail,'json')+\
         "::jsonb || jsonb_build_object('db_role',current_user),CURRENT_TIMESTAMP FROM public.audit_logs;\n"
    sql+=f"INSERT INTO public.alembic_version(version_num) VALUES('{revision}') ON CONFLICT(version_num) DO NOTHING;\n"
    for name,n in expected.items():
        sql+=f"DO $count$ BEGIN IF (SELECT count(*) FROM public.{name})<>{n} THEN RAISE EXCEPTION 'Conteo incorrecto en {name}.'; END IF; END $count$;\n"
    for table in contract['tables']:
        name=table['name']
        sql+=f"""DO $sequence$
DECLARE seqname text; next_id bigint;
BEGIN
 seqname:=pg_get_serial_sequence('public.{name}','id');
 IF seqname IS NULL THEN RAISE EXCEPTION 'Falta la secuencia de {name}.id.'; END IF;
 SELECT GREATEST(COALESCE(max(id),0)+1,1) INTO next_id FROM public.{name};
 EXECUTE format('ALTER SEQUENCE %s RESTART WITH %s',seqname,next_id);
END $sequence$;
"""
    sql+='COMMIT;\n'
    verify='-- SOLO LECTURA. Conteos esperados para esta exportación.\n'
    verify+='\nUNION ALL\n'.join(f"SELECT '{name}' AS tabla, {n} AS esperado, count(*) AS actual, count(*)={n} AS coincide FROM public.{name}" for name,n in expected.items())+';\n'
    verify+="SELECT count(*) AS tutores, count(*) FILTER(WHERE active) AS tutores_activos FROM public.users WHERE role='tutor';\n"
    verify+='SELECT count(*) AS estudiantes_con_tutor FROM public.students WHERE tutor_id IS NOT NULL;\n'
    verify+="SELECT id,action,entity,created_at FROM public.audit_logs WHERE entity='migracion_sqlite' AND detail::jsonb->>'migration_id'='"+migration_id+"';\n"
    return sql,verify,expected


def main() -> int:
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--sqlite',required=True,type=Path,help='Archivo sipde.db local existente')
    parser.add_argument('--salida',required=True,type=Path,help='Carpeta fuera del repositorio para guardar el respaldo y SQL')
    parser.add_argument('--proyecto',type=Path,default=Path.cwd(),help='Raíz del repositorio; por defecto la carpeta actual')
    args=parser.parse_args()
    source=args.sqlite.expanduser().resolve()
    output_base=args.salida.expanduser().resolve()
    project=args.proyecto.expanduser().resolve()
    if not source.is_file(): raise ValueError('No existe el archivo SQLite indicado. No se creará una base vacía.')
    if output_base.is_relative_to(project):
        raise ValueError('Elige una salida fuera del proyecto, por ejemplo tu carpeta Descargas, para no subir el respaldo a GitHub.')
    contract=json.loads((ROOT/'contrato_esquema.json').read_text(encoding='utf-8'))
    stamp=datetime.now(timezone.utc).strftime('%Y%m%d_%H%M%S')
    identifier='SIPDE-MIG-'+stamp+'-'+uuid.uuid4().hex[:8]
    output=output_base/identifier
    output.mkdir(parents=True,exist_ok=False,mode=0o700)
    snapshot=output/'respaldo_sqlite.db'
    with sqlite3.connect(source.as_uri()+'?mode=ro',uri=True,timeout=30) as original:
        original.execute('PRAGMA query_only=ON')
        with sqlite3.connect(str(snapshot)) as copy:
            original.backup(copy)
    digest=hashlib.sha256(snapshot.read_bytes()).hexdigest()
    tables=read_snapshot(snapshot,contract)
    sql,verify,expected=make_export(contract,tables,identifier,digest)
    sql_path=output/'01_importar_neon.sql'
    sql_path.write_text(sql,encoding='utf-8',newline='\n')
    (output/'02_verificar_neon.sql').write_text(verify,encoding='utf-8',newline='\n')
    manifest=dict(format='SIPDE_SQLITE_NEON_EXPORT_V1',migration_id=identifier,
                  created_at=datetime.now(timezone.utc).isoformat(),sqlite_file_name=source.name,
                  snapshot_sha256=digest,alembic_revision=contract['alembic_revision'],
                  sql_file=sql_path.name,sql_sha256=hashlib.sha256(sql_path.read_bytes()).hexdigest(),
                  source_counts={n:len(r) for n,r in tables.items()},expected_destination_counts=expected,
                  tutors=sum(r['role']=='tutor' for r in tables['users']),
                  students_with_tutor=sum(r['tutor_id'] is not None for r in tables['students']))
    (output/'resumen_exportacion.json').write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
    def ps_quote(path):
        return "'"+str(path).replace("'","''")+"'"
    next_command='python '+ps_quote(ROOT/'importar_neon.py')+' --carpeta '+ps_quote(output)
    (output/'03_comandos_powershell.txt').write_text(
        '# Vista previa de Neon: consulta sin guardar\n'+next_command+'\n\n'+
        '# Carga: solo después de revisar la vista previa\n'+next_command+' --aplicar\n',encoding='utf-8')
    print('Exportación preparada. No se modificó la base local ni se conectó a Neon.')
    print('Carpeta de salida:',output)
    print(json.dumps({'source_counts':manifest['source_counts'],'tutors':manifest['tutors'],
                      'students_with_tutor':manifest['students_with_tutor']},ensure_ascii=False,indent=2))
    return 0


if __name__=='__main__':
    try: raise SystemExit(main())
    except (ValueError,FileNotFoundError,sqlite3.Error) as error:
        print('Exportación cancelada: '+str(error),file=sys.stderr)
        raise SystemExit(1)
