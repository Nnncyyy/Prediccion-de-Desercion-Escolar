"""Carga controlada del lote SIM en una BD existente de SIPDE; vista previa por defecto."""
from __future__ import annotations

import argparse
import json
from pathlib import Path
import sys


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--proyecto', required=True, type=Path,
                        help='Carpeta que contiene backend/app, por ejemplo C:/proyectos/SIPDE')
    parser.add_argument('--aplicar', action='store_true', help='Confirmar altas nuevas en una sola transacción')
    parser.add_argument('--permitir-remoto', action='store_true', help='Permitir un servidor fuera de localhost solo si deseas usar Neon/Azure posteriormente')
    parser.add_argument('--admin-email', help='Administrador existente al que atribuir la carga; por defecto ADMIN_EMAIL')
    args = parser.parse_args()
    backend = args.proyecto.resolve() / 'backend'
    if not (backend/'app'/'models.py').is_file():
        parser.error('--proyecto debe apuntar a la carpeta que contiene backend/app/models.py')
    sys.path.insert(0, str(backend))
    try:
        from sqlalchemy import create_engine, inspect, select
        from sqlalchemy.engine import make_url
        from sqlalchemy.orm import Session
        from app.config import settings
        from app.models import AuditLog, Career, Enrollment, Period, Student, Subject, User
    except ImportError:
        print('Faltan dependencias. Ejecuta este archivo con el Python del entorno virtual de SIPDE.', file=sys.stderr)
        return 2
    # El importador real define la validación de las filas CSV.
    from app.schemas import CareerCreate, PeriodCreate, StudentCreate, SubjectCreate
    from app.services.importer import EnrollmentRow
    from app.services.risk import academic_alert

    root = Path(__file__).resolve().parent
    data = json.loads((root/'datos.json').read_text(encoding='utf-8'))
    batch = data['batch_id']
    url = make_url(settings.database_url)
    if url.get_backend_name() == 'sqlite':
        if not url.database or url.database == ':memory:':
            raise ValueError('Se necesita una base SQLite existente en archivo, no una base temporal.')
        path = Path(url.database)
        path = path if path.is_absolute() else backend/path
        if not path.is_file():
            raise ValueError('No existe el archivo SQLite configurado. Revisa DATABASE_URL y las migraciones.')
        url = url.set(database=str(path.resolve()))
    elif url.get_backend_name() != 'postgresql':
        raise ValueError('Esta utilidad admite PostgreSQL o SQLite, motores comprobados con SIPDE.')
    if url.get_backend_name() == 'postgresql' and url.host not in {None,'localhost','127.0.0.1','::1'} and not args.permitir_remoto:
        raise ValueError('DATABASE_URL apunta a un servidor remoto. Para la carga local usa tu conexión local; --permitir-remoto solo corresponde a una carga remota intencional')
    engine = create_engine(url, pool_pre_ping=True)
    required = {'careers','periods','subjects','students','enrollments','audit_logs','users'}
    missing = required - set(inspect(engine).get_table_names())
    if missing:
        raise ValueError('Faltan tablas: '+', '.join(sorted(missing))+'. Ejecuta primero alembic upgrade head desde backend.')

    stats = {x: {'por_crear':0,'existentes':0} for x in ['careers','periods','subjects','students','enrollments']}
    references = {r['enrollment_number']:r for r in data['expected_alerts']}

    def same(obj, values, label):
        if any(getattr(obj,key) != val for key,val in values.items()):
            raise ValueError(f'Conflicto en {label}: existe con contenido diferente. No se sobrescribirá.')

    with Session(engine) as session, session.begin():
        actor = None
        if args.aplicar:
            email = args.admin_email or settings.admin_email
            actor = session.scalar(select(User).where(User.email==email,User.role=='admin',User.active.is_(True)))
            if actor is None:
                raise ValueError('Indica --admin-email con un administrador activo existente de SIPDE.')
        maps = {}
        for name,cls,validator in [('careers',Career,CareerCreate),('periods',Period,PeriodCreate),('subjects',Subject,SubjectCreate)]:
            mapped = {}
            for raw in data[name]:
                values = validator.model_validate(raw).model_dump()
                obj = session.scalar(select(cls).where(cls.code==values['code']))
                if obj is not None:
                    same(obj, values, name+'/'+values['code'])
                    stats[name]['existentes'] += 1
                else:
                    if name=='careers' and session.scalar(select(Career.id).where(Career.name==values['name'])):
                        raise ValueError('Una carrera del lote tiene el mismo nombre con un código diferente.')
                    obj = cls(**values)
                    stats[name]['por_crear'] += 1
                    if args.aplicar:
                        session.add(obj)
                        session.flush()
                mapped[values['code']] = obj
            maps[name] = mapped

        students = {}
        for raw in data['students']:
            validated = StudentCreate.model_validate({k:raw[k] for k in
                ['enrollment_number','full_name','semester','program','work_hours_weekly']} |
                {'employed':raw['employed']=='si'}).model_dump(exclude={'career_id'})
            if raw['status'] not in {'activo','baja_temporal','baja_definitiva','egresado'}:
                raise ValueError('Estado inválido')
            career = maps['careers'][raw['career_code']]
            values = validated | {'active':raw['status']=='activo','status':raw['status']}
            if not values['employed'] and values['work_hours_weekly']:
                raise ValueError('Un estudiante que no trabaja debe tener cero horas.')
            obj = session.scalar(select(Student).where(Student.enrollment_number==raw['enrollment_number']))
            if obj is not None:
                same(obj,values,'estudiante/'+raw['enrollment_number'])
                if obj.career_id != career.id:
                    raise ValueError('La carrera del estudiante existente difiere del lote.')
                stats['students']['existentes'] += 1
            else:
                obj = Student(**values,career_id=career.id,tutor_id=None)
                stats['students']['por_crear'] += 1
                if args.aplicar:
                    session.add(obj)
                    session.flush()
            students[raw['enrollment_number']] = obj

        grade_map = {s:[] for s in students}
        keys = set()
        for raw in data['enrollments']:
            row = EnrollmentRow.model_validate(raw)
            key=(row.enrollment_number,row.subject_code,row.term)
            if key in keys: raise ValueError('Inscripción repetida en el archivo')
            keys.add(key)
            student = students[row.enrollment_number]
            subject = maps['subjects'][row.subject_code]
            period = maps['periods'][row.term]
            grade_map[row.enrollment_number].append(row.grade)
            obj = None
            if student.id is not None and subject.id is not None:
                obj = session.scalar(select(Enrollment).where(Enrollment.student_id==student.id,
                    Enrollment.subject_id==subject.id,Enrollment.term==row.term))
            if obj is not None:
                same(obj,{'grade':row.grade,'period_id':period.id},'inscripción/'+str(key))
                stats['enrollments']['existentes'] += 1
            else:
                stats['enrollments']['por_crear'] += 1
                if args.aplicar:
                    session.add(Enrollment(student_id=student.id,subject_id=subject.id,term=row.term,
                                           period_id=period.id,grade=row.grade))
        levels = {}
        for key,student in students.items():
            result=academic_alert(student,grade_map[key])
            expected=references[key]
            if (result['level'] != expected['expected_alert'] or
                result['average'] != (None if expected['average']=='' else expected['average']) or
                result['failed_subjects'] != expected['failed_subjects']):
                raise ValueError('La regla académica activa difiere de la referencia del lote.')
            levels[result['level']]=levels.get(result['level'],0)+1
        if args.aplicar:
            previous = session.scalars(select(AuditLog).where(AuditLog.entity=='datos_sinteticos')).all()
            if not any(isinstance(r.detail,dict) and r.detail.get('batch_id')==batch and
                       r.detail.get('phase')=='orm' for r in previous):
                session.add(AuditLog(user_id=actor.id,action='importar',entity='datos_sinteticos',entity_id=0,
                    detail={'batch_id':batch,'phase':'orm','synthetic':True,'counts':stats,
                            'source_commit':data['source_commit']}))
    engine.dispose()
    print(json.dumps({'applied':args.aplicar,'batch_id':batch,
                      'destination':{'driver':url.drivername,'host':url.host or 'archivo local','database':url.database},
                      'tables':stats,'alerts':levels,
                      'message':'Carga confirmada.' if args.aplicar else 'Vista previa: no se guardó ningún registro.'},ensure_ascii=False,indent=2))
    return 0


if __name__ == '__main__':
    try:
        raise SystemExit(main())
    except Exception as error:
        # Nunca imprimir una URL, contraseña ni el texto de excepciones de conexión/SQL.
        safe = str(error) if isinstance(error, ValueError) else type(error).__name__
        print('Carga cancelada: '+safe+'. Revisa la configuración y conserva la evidencia para soporte.', file=sys.stderr)
        raise SystemExit(1)
