import type { ReportRow } from "../types";
export function csvCell(value: unknown) {
  let text = value == null ? "" : String(value);
  if (/^[=+\-@\t\r\n]/.test(text) || /^\s+[=+\-@]/.test(text))
    text = `'${text}`;
  return `"${text.replace(/"/g, '""')}"`;
}
export function buildReportCsv(rows: ReportRow[], generatedAt: string) {
  const header = [
    "Matrícula",
    "Nombre",
    "Carrera",
    "Semestre",
    "Estado",
    "Trabaja",
    "Horas",
    "Promedio",
    "Reprobadas",
    "Alerta por reglas",
    "Probabilidad ML",
    "Categoría ML",
    "Fecha ML",
    "Consulta",
  ];
  return (
    "\uFEFF" +
    [
      header,
      ...rows.map((s) => [
        s.enrollment_number,
        s.full_name,
        s.career,
        s.semester,
        s.status,
        s.employed ? "Sí" : "No",
        s.work_hours_weekly,
        s.alert_level === "sin_datos" ? "" : s.average_grade,
        s.failed_subjects,
        s.alert_level,
        s.probability_dropout,
        s.risk_category,
        s.prediction_at,
        generatedAt,
      ]),
    ]
      .map((row) => row.map(csvCell).join(","))
      .join("\r\n")
  );
}
export function downloadBlob(name: string, blob: Blob) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function downloadText(
  name: string,
  content: string,
  mime = "text/csv;charset=utf-8",
) {
  downloadBlob(name, new Blob([content], { type: mime }));
}
