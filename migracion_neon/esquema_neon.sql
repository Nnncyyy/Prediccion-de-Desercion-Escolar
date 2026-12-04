-- Esquema de referencia: migración 0001_esquema_inicial.
CREATE TABLE IF NOT EXISTS alembic_version (
    version_num VARCHAR(32) NOT NULL, 
    CONSTRAINT alembic_version_pkc PRIMARY KEY (version_num)
);

-- Running upgrade  -> 0001_esquema_inicial

CREATE TABLE IF NOT EXISTS careers (
    id SERIAL NOT NULL, 
    code VARCHAR(30) NOT NULL, 
    name VARCHAR(100) NOT NULL, 
    active BOOLEAN NOT NULL, 
    PRIMARY KEY (id), 
    UNIQUE (code), 
    UNIQUE (name)
);

CREATE TABLE IF NOT EXISTS periods (
    id SERIAL NOT NULL, 
    code VARCHAR(30) NOT NULL, 
    name VARCHAR(120) NOT NULL, 
    start_date DATE, 
    end_date DATE, 
    active BOOLEAN NOT NULL, 
    PRIMARY KEY (id), 
    UNIQUE (code)
);

CREATE TABLE IF NOT EXISTS subjects (
    id SERIAL NOT NULL, 
    code VARCHAR(25) NOT NULL, 
    name VARCHAR(120) NOT NULL, 
    credits INTEGER NOT NULL, 
    active BOOLEAN NOT NULL, 
    PRIMARY KEY (id), 
    UNIQUE (code)
);

CREATE TABLE IF NOT EXISTS users (
    id SERIAL NOT NULL, 
    email VARCHAR(160) NOT NULL, 
    password_hash VARCHAR(300) NOT NULL, 
    full_name VARCHAR(160) NOT NULL, 
    role VARCHAR(24) NOT NULL, 
    active BOOLEAN NOT NULL, 
    created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
    PRIMARY KEY (id), 
    CHECK (role IN ('admin', 'tutor', 'operador'))
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email);

CREATE TABLE IF NOT EXISTS audit_logs (
    id SERIAL NOT NULL, 
    user_id INTEGER, 
    action VARCHAR(20) NOT NULL, 
    entity VARCHAR(40) NOT NULL, 
    entity_id INTEGER NOT NULL, 
    detail JSON, 
    created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
    PRIMARY KEY (id), 
    CHECK (action IN ('crear', 'editar', 'baja', 'reactivar', 'importar', 'predecir', 'login')), 
    FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE TABLE IF NOT EXISTS students (
    id SERIAL NOT NULL, 
    enrollment_number VARCHAR(40) NOT NULL, 
    full_name VARCHAR(160) NOT NULL, 
    program VARCHAR(100) NOT NULL, 
    career_id INTEGER, 
    tutor_id INTEGER, 
    semester INTEGER NOT NULL, 
    employed BOOLEAN NOT NULL, 
    work_hours_weekly INTEGER NOT NULL, 
    active BOOLEAN NOT NULL, 
    status VARCHAR(24) NOT NULL, 
    created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
    PRIMARY KEY (id), 
    CHECK (status IN ('activo', 'baja_temporal', 'baja_definitiva', 'egresado')), 
    CHECK (semester BETWEEN 1 AND 20), 
    CHECK (work_hours_weekly BETWEEN 0 AND 100), 
    FOREIGN KEY(career_id) REFERENCES careers (id), 
    FOREIGN KEY(tutor_id) REFERENCES users (id)
);

CREATE UNIQUE INDEX IF NOT EXISTS ix_students_enrollment_number ON students (enrollment_number);

CREATE INDEX IF NOT EXISTS ix_students_tutor_id ON students (tutor_id);

CREATE TABLE IF NOT EXISTS enrollments (
    id SERIAL NOT NULL, 
    student_id INTEGER NOT NULL, 
    subject_id INTEGER NOT NULL, 
    term VARCHAR(30) NOT NULL, 
    period_id INTEGER, 
    grade DOUBLE PRECISION, 
    updated_at TIMESTAMP WITH TIME ZONE NOT NULL, 
    PRIMARY KEY (id), 
    CHECK (grade BETWEEN 0 AND 10), 
    FOREIGN KEY(period_id) REFERENCES periods (id), 
    FOREIGN KEY(student_id) REFERENCES students (id), 
    FOREIGN KEY(subject_id) REFERENCES subjects (id), 
    CONSTRAINT uq_student_subject_term UNIQUE (student_id, subject_id, term)
);

CREATE TABLE IF NOT EXISTS followups (
    id SERIAL NOT NULL, 
    student_id INTEGER NOT NULL, 
    tutor_id INTEGER NOT NULL, 
    date DATE NOT NULL, 
    note TEXT NOT NULL, 
    agreement TEXT, 
    created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
    PRIMARY KEY (id), 
    FOREIGN KEY(student_id) REFERENCES students (id), 
    FOREIGN KEY(tutor_id) REFERENCES users (id)
);

CREATE INDEX IF NOT EXISTS ix_followups_student_id ON followups (student_id);

CREATE TABLE IF NOT EXISTS prediction_logs (
    id SERIAL NOT NULL, 
    student_id INTEGER, 
    user_id INTEGER NOT NULL, 
    model_version VARCHAR(120), 
    task VARCHAR(80), 
    predicted_class VARCHAR(80) NOT NULL, 
    probability_dropout DOUBLE PRECISION NOT NULL, 
    risk_category VARCHAR(12) NOT NULL, 
    features JSON NOT NULL, 
    created_at TIMESTAMP WITH TIME ZONE NOT NULL, 
    PRIMARY KEY (id), 
    CHECK (risk_category IN ('baja', 'media', 'alta')), 
    FOREIGN KEY(student_id) REFERENCES students (id), 
    FOREIGN KEY(user_id) REFERENCES users (id)
);

CREATE INDEX IF NOT EXISTS ix_prediction_logs_student_id ON prediction_logs (student_id);
