import { request, requestFile, requestPage } from "./client";
import type {
  AcademicAlert,
  AuditRecord,
  Catalog,
  Dashboard,
  Enrollment,
  EnrollmentInput,
  FollowUp,
  ImportResult,
  MLResult,
  MLSchema,
  ModelInfo,
  PredictionRecord,
  ReportRow,
  Role,
  Student,
  StudentInput,
  StudentStatus,
  Subject,
  User,
} from "../types";
type Query = Record<string, string | number | boolean | undefined | null>;
function query(params: Query = {}) {
  const q = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== "" && value !== undefined && value !== null)
      q.set(key, String(value));
  });
  return q.size ? `?${q}` : "";
}
export function createApi(token: string) {
  const get = <T>(path: string) => request<T>(path, token);
  const send = <T>(path: string, body: unknown, method = "POST") =>
    request<T>(path, token, { method, body: JSON.stringify(body) });
  const studentsPage = (params: Query = {}) =>
    requestPage<Student>(`/students${query(params)}`, token);
  return {
    studentsPage,
    allStudents: async () => {
      const result: Student[] = [];
      let skip = 0;
      while (true) {
        const page = await studentsPage({ skip, limit: 100 });
        result.push(...page.items);
        skip += page.items.length;
        if (
          page.items.length === 0 ||
          (page.total !== null ? skip >= page.total : page.items.length < 100)
        )
          break;
      }
      return result;
    },
    subjects: () => get<Subject[]>("/subjects"),
    careers: () => get<Catalog[]>("/careers"),
    periods: () => get<Catalog[]>("/periods"),
    createStudent: (body: StudentInput) => send<Student>("/students", body),
    updateStudent: (id: number, body: Partial<StudentInput>) =>
      send<Student>(`/students/${id}`, body, "PATCH"),
    deactivateStudent: (
      id: number,
      status: Exclude<StudentStatus, "activo">,
      reason: string,
    ) =>
      send<Student>(`/students/${id}/deactivate`, {
        status,
        reason: reason || null,
      }),
    reactivateStudent: (id: number) =>
      send<Student>(`/students/${id}/reactivate`, {}),
    assignTutor: (id: number, tutor_id: number | null) =>
      send<Student>(`/students/${id}/tutor`, { tutor_id }, "PUT"),
    createSubject: (body: Omit<Subject, "id" | "active">) =>
      send<Subject>("/subjects", body),
    saveCatalog: (
      kind: "careers" | "periods" | "subjects",
      body: Record<string, unknown>,
      id?: number,
    ) =>
      send<Catalog>(
        `/${kind}${id ? `/${id}` : ""}`,
        body,
        id ? "PATCH" : "POST",
      ),
    enrollments: (id: number) =>
      get<Enrollment[]>(`/students/${id}/enrollments`),
    createEnrollment: (body: EnrollmentInput) =>
      send<Enrollment>("/enrollments", body),
    updateEnrollment: (id: number, body: { grade: number | null }) =>
      send<Enrollment>(`/enrollments/${id}`, body, "PATCH"),
    deleteEnrollment: (id: number) =>
      request<void>(`/enrollments/${id}`, token, { method: "DELETE" }),
    alert: (id: number) => get<AcademicAlert>(`/students/${id}/alert`),
    dashboard: () => get<Dashboard>("/dashboard"),
    schema: () => get<MLSchema>("/ml/schema"),
    model: () => get<ModelInfo>("/ml/model"),
    predict: (features: Record<string, number>, student_id?: number) =>
      send<MLResult>("/ml/predict", {
        features,
        ...(student_id ? { student_id } : {}),
      }),
    history: (id: number, skip = 0, limit = 20) =>
      get<PredictionRecord[]>(
        `/students/${id}/predictions${query({ skip, limit })}`,
      ),
    followups: (id: number) => get<FollowUp[]>(`/students/${id}/followups`),
    createFollowup: (
      id: number,
      body: { date: string; note: string; agreement: string | null },
    ) => send<FollowUp>(`/students/${id}/followups`, body),
    reports: (params: Query) =>
      get<ReportRow[]>(`/reports/students${query(params)}`),
    predictionsCsv: (params: Query) =>
      requestFile(`/reports/predictions.csv${query(params)}`, token),
    importCsv: (
      kind: "students" | "enrollments",
      file: File,
      dry_run: boolean,
    ) => {
      const body = new FormData();
      body.append("file", file);
      return request<ImportResult>(
        `/import/${kind}${query({ dry_run })}`,
        token,
        { method: "POST", body },
      );
    },
    template: (kind: "students" | "enrollments") =>
      requestFile(`/import/templates/${kind}`, token),
    users: () => get<User[]>("/users"),
    createUser: (body: {
      email: string;
      full_name: string;
      role: Role;
      password: string;
    }) => send<User>("/users", body),
    updateUser: (id: number, body: Partial<Pick<User, "role" | "active">>) =>
      send<User>(`/users/${id}`, body, "PATCH"),
    changePassword: (current_password: string, new_password: string) =>
      send<{ message: string }>("/auth/change-password", {
        current_password,
        new_password,
      }),
    audit: (skip: number) =>
      get<AuditRecord[]>(`/audit${query({ skip, limit: 20 })}`),
  };
}
export type Api = ReturnType<typeof createApi>;
