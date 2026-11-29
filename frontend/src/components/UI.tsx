import type { ReactNode } from "react";
import { AlertCircle, Inbox, LoaderCircle } from "lucide-react";
import type { AcademicAlert, Student } from "../types";
export function Notice({
  children,
  kind = "info",
}: {
  children: ReactNode;
  kind?: "info" | "error" | "success";
}) {
  return (
    <div
      className={`notice ${kind}`}
      role={kind === "error" ? "alert" : "status"}
    >
      <AlertCircle size={18} aria-hidden="true" />
      <div>{children}</div>
    </div>
  );
}
export function Loading({ text = "Cargando datos…" }: { text?: string }) {
  return (
    <p className="loading" role="status">
      <LoaderCircle className="spin" size={18} />
      {text}
    </p>
  );
}
export function Empty({ children }: { children: ReactNode }) {
  return (
    <div className="empty">
      <Inbox size={26} />
      <p>{children}</p>
    </div>
  );
}
export const alertLabels: Record<AcademicAlert["level"], string> = {
  baja: "Baja",
  media: "Media",
  alta: "Alta",
  sin_datos: "Sin datos",
};
export function Badge({ level }: { level: AcademicAlert["level"] }) {
  return (
    <span className={`badge ${level}`}>{alertLabels[level] || level}</span>
  );
}
export function StudentSelect({
  value,
  onChange,
  students,
  label = "Estudiante",
  disabled = false,
}: {
  value: number;
  onChange: (id: number) => void;
  students: Student[];
  label?: string;
  disabled?: boolean;
}) {
  return (
    <label>
      {label}
      <select
        disabled={disabled}
        value={value}
        onChange={(e) => onChange(Number(e.target.value))}
      >
        <option value={0}>Selecciona un estudiante</option>
        {students.map((s) => (
          <option key={s.id} value={s.id}>
            {s.enrollment_number} · {s.full_name}
            {s.active === false ? " (inactivo)" : ""}
          </option>
        ))}
      </select>
    </label>
  );
}
export function Panel({
  title,
  action,
  children,
  className = "",
}: {
  title: string;
  action?: ReactNode;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section className={`panel ${className}`}>
      <div className="panel-heading">
        <h2>{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
