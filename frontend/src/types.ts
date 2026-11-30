export type Role = "admin" | "tutor" | "operador";
export type StudentStatus =
  "activo" | "baja_temporal" | "baja_definitiva" | "egresado";
export type StudentInput = {
  enrollment_number: string;
  full_name: string;
  program: string;
  career_id: number | null;
  semester: number;
  employed: boolean;
  work_hours_weekly: number;
};
export type Student = StudentInput & {
  id: number;
  active: boolean;
  status: StudentStatus;
  career_name: string | null;
  tutor_id: number | null;
};
export type Subject = {
  id: number;
  code: string;
  name: string;
  credits: number;
  active: boolean;
};
export type Catalog = {
  id: number;
  code: string;
  name: string;
  active: boolean;
  start_date?: string | null;
  end_date?: string | null;
};
export type Enrollment = {
  id: number;
  student_id: number;
  subject_id: number;
  term: string;
  period_id: number | null;
  subject_name: string;
  subject_code: string;
  grade: number | null;
};
export type EnrollmentInput = {
  student_id: number;
  subject_id: number;
  term?: string;
  period_id?: number;
  grade: number | null;
};
export type AlertLevel = "baja" | "media" | "alta" | "sin_datos";
export type AcademicAlert = {
  student_id: number;
  level: AlertLevel;
  average: number | null;
  failed_subjects: number;
  evaluated_subjects: number;
  reasons: string[];
  method: string;
};
export type MLField = {
  nombre: string;
  id: string;
  descripcion_es: string;
  tipo: string;
  momento: string;
  min: number;
  max: number;
  ejemplo: number;
  valores_permitidos?: number[];
};
export type MLSchema = {
  version: string;
  model_name: string;
  task: string;
  feature_set: string;
  classes: string[];
  columns: MLField[];
  nota: string;
};
export type ModelInfo = {
  model_name: string;
  version: string;
  task: string;
  feature_set: string;
  classes: string[];
  metrics?: Record<string, unknown>;
};
export type MLResult = {
  clase_predicha: string;
  probabilidades: Record<string, number>;
  probabilidad_desercion: number;
  categoria_orientativa: "baja" | "media" | "alta";
  modelo: { model_name: string; version: string; task: string };
  nota: string;
  prediction_id: number;
  created_at: string;
};
export type PredictionRecord = {
  id: number;
  student_id: number | null;
  user_id: number;
  predicted_class: string;
  probability_dropout: number;
  risk_category: "baja" | "media" | "alta";
  model_version: string | null;
  task: string | null;
  created_at: string;
  features: Record<string, number>;
};
export type ImportResult = {
  dry_run: boolean;
  applied: boolean;
  total_rows: number;
  created: number;
  updated: number;
  errors: { row: number; field: string; message: string }[];
};
export type Dashboard = {
  students: number;
  subjects: number;
  enrollments: number;
  active_students: number;
  inactive_students: number;
  average_grade: number | null;
  failed_enrollments: number;
  alerts_by_level: Record<AlertLevel, number>;
  students_by_career: { career: string; count: number }[];
  predictions: number;
  predictions_by_category: Record<string, number>;
  last_predictions: PredictionRecord[];
};
export type ReportRow = {
  enrollment_number: string;
  full_name: string;
  career: string;
  semester: number;
  status: StudentStatus;
  employed: boolean;
  work_hours_weekly: number;
  average_grade: number;
  failed_subjects: number;
  alert_level: AlertLevel;
  probability_dropout: number | null;
  risk_category: string | null;
  prediction_at: string | null;
};
export type User = {
  id: number;
  email: string;
  full_name: string;
  role: Role;
  active: boolean;
};
export type FollowUp = {
  id: number;
  student_id: number;
  date: string;
  note: string;
  agreement: string | null;
  tutor_id: number;
};
export type AuditRecord = {
  id: number;
  user_id: number | null;
  action: string;
  entity: string;
  entity_id: number;
  created_at: string;
};
export type Section =
  | "dashboard"
  | "students"
  | "academics"
  | "prediction"
  | "reports"
  | "admin"
  | "settings";
export type Session = {
  token: string;
  role: Role;
  email: string;
  user: Pick<User, "id" | "email" | "full_name" | "role">;
};
