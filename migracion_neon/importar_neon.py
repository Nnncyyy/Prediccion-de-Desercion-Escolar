"""Revisa o importa una exportación SIPDE en Neon. No guarda la cadena de conexión."""
from __future__ import annotations

import argparse
from getpass import getpass,GetPassWarning
import hashlib
import json
from pathlib import Path
import sys
import warnings
from urllib.parse import parse_qs,urlsplit

ROOT=Path(__file__).resolve().parent


def normalize_url(raw: str) -> str:
    raw=raw.strip().replace('postgresql+psycopg://','postgresql://',1)
    if raw.startswith('postgres://'): raw='postgresql://'+raw[len('postgres://'):]
    parsed=urlsplit(raw)
    if parsed.scheme!='postgresql' or not parsed.hostname or not parsed.hostname.endswith('.neon.tech'):
        raise ValueError('Copia la URL PostgreSQL de Neon, sin el comando psql ni comillas externas.')
    if not parsed.username or not parsed.password or set(parsed.password)=={'*'}:
        raise ValueError('La cadena debe contener las credenciales completas, no asteriscos de la vista.')
    if '-pooler.' in parsed.hostname:
        raise ValueError('Usa la conexión directa: desactiva Connection pooling en Neon y copia otra vez.')
    query=parse_qs(parsed.query)
    if query.get('sslmode',[''])[0] not in {'require','verify-ca','verify-full'}:
        raise ValueError('Conserva sslmode=require o una verificación SSL más estricta en la URL de Neon.')
    return raw


def main() -> int:
    parser=argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--carpeta',required=True,type=Path,help='Carpeta SIPDE-MIG-... generada por el exportador')
    parser.add_argument('--aplicar',action='store_true',help='Ejecutar la carga; sin esta opción solo consulta el destino')
    args=parser.parse_args()
    folder=args.carpeta.expanduser().resolve()
    manifest=json.loads((folder/'resumen_exportacion.json').read_text(encoding='utf-8'))
    if manifest.get('format')!='SIPDE_SQLITE_NEON_EXPORT_V1': raise ValueError('Formato de exportación desconocido.')
    if Path(manifest['sql_file']).name!=manifest['sql_file']: raise ValueError('Nombre de archivo SQL inválido.')
    path=folder/manifest['sql_file']
    if hashlib.sha256(path.read_bytes()).hexdigest()!=manifest['sql_sha256']:
        raise ValueError('El SQL cambió después de exportarlo. Vuelve a exportar desde SQLite.')
    contract=json.loads((ROOT/'contrato_esquema.json').read_text(encoding='utf-8'))
    names=[t['name'] for t in contract['tables']]
    if set(manifest['source_counts'])!=set(names): raise ValueError('El manifiesto no coincide con las tablas soportadas.')
    try:
        import psycopg
        from psycopg import sql
    except ImportError:
        raise ValueError('Activa el entorno virtual del backend: este paso utiliza psycopg, incluido en SIPDE.') from None
    if not sys.stdin.isatty():
        raise ValueError('Usa una terminal interactiva de PowerShell/VS Code para pegar la conexión sin mostrarla.')
    with warnings.catch_warnings():
        warnings.simplefilter('error',GetPassWarning)
        try:
            raw=getpass('Pega la conexión directa de Neon (no se mostrará ni guardará): ')
        except (GetPassWarning,EOFError):
            raise ValueError('La terminal no permite una entrada oculta. Abre una terminal interactiva y vuelve a intentarlo.') from None
    dsn=normalize_url(raw)
    info=urlsplit(dsn)
    print('Destino:',info.hostname,info.path)
    with psycopg.connect(dsn,autocommit=True,connect_timeout=20,application_name='SIPDE_migracion_sqlite') as conn:
        # La vista previa usa una transacción explícita de SOLO LECTURA.
        conn.execute('BEGIN READ ONLY')
        counts={}
        for name in names:
            exists=conn.execute('SELECT to_regclass(%s)',('public.'+name,)).fetchone()[0]
            counts[name]=conn.execute(sql.SQL('SELECT count(*) FROM public.{}').format(sql.Identifier(name))).fetchone()[0] if exists else 0
        version=conn.execute("SELECT to_regclass('public.alembic_version')").fetchone()[0]
        versions=[r[0] for r in conn.execute('SELECT version_num FROM public.alembic_version')] if version else []
        conn.execute('COMMIT')
        print(json.dumps({'expected_source_counts':manifest['source_counts'],'existing_destination_counts':counts,
                          'migration_id':manifest['migration_id']},ensure_ascii=False,indent=2))
        if any(counts.values()):
            print('Destino con datos. No se importó ni reemplazó nada. Si ya ejecutaste esta exportación, usa su SQL de verificación.')
            return 2
        if versions not in ([],[manifest['alembic_revision']]):
            raise ValueError('Neon usa otra revisión de esquema. Revisa las migraciones con Carlos.')
        if not args.aplicar:
            print('Vista previa terminada. Neon está vacío para estas tablas. No se guardaron cambios.')
            return 0
        try:
            conn.execute(path.read_text(encoding='utf-8'),prepare=False)
        except Exception:
            try: conn.execute('ROLLBACK')
            except Exception: pass
            print('El cliente no pudo confirmar la importación. No se reintentará automáticamente. Revisa el archivo 02_verificar_neon.sql antes de repetirla.',file=sys.stderr)
            return 1
        actual={name:conn.execute(sql.SQL('SELECT count(*) FROM public.{}').format(sql.Identifier(name))).fetchone()[0] for name in names}
        if actual!=manifest['expected_destination_counts']:
            print('La conexión confirmó la carga, pero los conteos posteriores cambiaron. Revisa la verificación; no repitas la importación.',file=sys.stderr)
            return 1
        print('Importación confirmada y conteos verificados. La base SQLite local permanece intacta.')
        print(json.dumps(actual,ensure_ascii=False,indent=2))
    return 0


if __name__=='__main__':
    try: raise SystemExit(main())
    except (ValueError,FileNotFoundError) as error:
        print('Operación cancelada: '+str(error),file=sys.stderr)
        raise SystemExit(1)
    except Exception as error:
        # No imprimir excepciones con URL, SQL completo, contraseñas o hashes.
        print('Operación no completada: '+type(error).__name__+'. Revisa conexión, permisos y la verificación antes de reintentar.',file=sys.stderr)
        raise SystemExit(1)
