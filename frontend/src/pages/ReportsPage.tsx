import { useEffect, useState } from "react";
import { Download, Printer, RefreshCw } from "lucide-react";
import { useData } from "../context/DataContext";
import { usePermissions } from "../hooks/usePermissions";
import { messageOf } from "../api/client";
import {
  Badge,
  Empty,
  Loading,
  Notice,
  Panel,
  StudentSelect,
} from "../components/UI";
import { buildReportCsv, downloadBlob, downloadText } from "../utils/reports";
import type { ReportRow } from "../types";
export function ReportsPage() {
  const { api, careers, students, version } = useData();
  const { canReport } = usePermissions();
  const [career, setCareer] = useState("");
  const [status, setStatus] = useState("");
  const [level, setLevel] = useState("");
  const [semester, setSemester] = useState("");
  const [search, setSearch] = useState("");
  const [rows, setRows] = useState<ReportRow[]>([]);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [generated, setGenerated] = useState("");
  const [predictionStudent, setPredictionStudent] = useState(0);
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  useEffect(() => {
    let alive = true;
    if (!canReport) return;
    setBusy(true);
    setError("");
    setRows([]);
    api
      .reports({ career_id: career, status, alert_level: level })
      .then((data) => {
        if (alive) {
          setRows(data);
          setGenerated(new Date().toLocaleString("es-MX"));
        }
      })
      .catch((e) => {
        if (alive) setError(messageOf(e));
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [api, career, status, level, version, reload, canReport]);
  const filtered = rows.filter(
    (s) =>
      (!semester || s.semester === Number(semester)) &&
      (!search ||
        `${s.enrollment_number} ${s.full_name}`
          .toLocaleLowerCase("es")
          .includes(search.toLocaleLowerCase("es"))),
  );
  async function exportPredictions() {
    setError("");
    try {
      downloadBlob(
        "SIPDE_historial_predicciones.csv",
        await api.predictionsCsv({
          student_id: predictionStudent || undefined,
          from,
          to,
        }),
      );
    } catch (e) {
      setError(messageOf(e));
    }
  }
  if (!canReport)
    return <Notice>No tienes permiso para generar reportes.</Notice>;
  return (
    <div className="report-page">
      {error && <Notice kind="error">{error}</Notice>}
      <Panel
        title="Reporte de seguimiento académico"
        action={<span className="requirement">RF_13</span>}
      >
        <p>
          Los registros se consultan en la API de reportes, respetando tu rol.
          Las exportaciones de esta tabla incluyen los filtros actuales.
        </p>
        <div className="filters no-print">
          <label>
            Carrera
            <select value={career} onChange={(e) => setCareer(e.target.value)}>
              <option value="">Todas</option>
              {careers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Estado
            <select value={status} onChange={(e) => setStatus(e.target.value)}>
              <option value="">Todos</option>
              <option value="activo">Activo</option>
              <option value="baja_temporal">Baja temporal</option>
              <option value="baja_definitiva">Baja definitiva</option>
              <option value="egresado">Egresado</option>
            </select>
          </label>
          <label>
            Alerta
            <select value={level} onChange={(e) => setLevel(e.target.value)}>
              <option value="">Todas</option>
              <option value="alta">Alta</option>
              <option value="media">Media</option>
              <option value="baja">Baja</option>
              <option value="sin_datos">Sin datos</option>
            </select>
          </label>
          <label>
            Semestre
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              <option value="">Todos</option>
              {[...new Set(students.map((s) => s.semester))]
                .sort((a, b) => a - b)
                .map((n) => (
                  <option key={n} value={n}>
                    {n}°
                  </option>
                ))}
            </select>
          </label>
          <label>
            Nombre o matrícula
            <input value={search} onChange={(e) => setSearch(e.target.value)} />
          </label>
        </div>
        <div className="form-actions no-print">
          <button
            className="primary"
            disabled={busy || !filtered.length}
            onClick={() =>
              downloadText(
                "SIPDE_reporte_academico.csv",
                buildReportCsv(filtered, generated),
              )
            }
          >
            <Download size={16} />
            Descargar CSV
          </button>
          <button
            className="secondary"
            disabled={busy || !filtered.length}
            onClick={() => window.print()}
          >
            <Printer size={16} />
            Imprimir / guardar PDF
          </button>
          <button
            className="secondary"
            disabled={busy}
            onClick={() => setReload((n) => n + 1)}
          >
            <RefreshCw size={16} />
            Actualizar
          </button>
        </div>
        <div className="report-meta">
          <span>
            Filas: <b>{filtered.length}</b>
          </span>
          <span>
            Consulta: <b>{generated || "—"}</b>
          </span>
          <span>
            Carrera:{" "}
            {careers.find((c) => c.id === Number(career))?.name || "Todas"}
          </span>
          <span>Estado: {status || "Todos"}</span>
          <span>Alerta: {level || "Todas"}</span>
          <span>Semestre: {semester || "Todos"}</span>
          {search && <span>Búsqueda: {search}</span>}
        </div>
        {busy ? (
          <Loading />
        ) : filtered.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Matrícula</th>
                  <th>Estudiante</th>
                  <th>Carrera</th>
                  <th>Sem.</th>
                  <th>Promedio</th>
                  <th>Reprobadas</th>
                  <th>Alerta</th>
                  <th>Probabilidad ML</th>
                </tr>
              </thead>
              <tbody>
                {filtered.map((s) => (
                  <tr key={s.enrollment_number}>
                    <td>{s.enrollment_number}</td>
                    <td>{s.full_name}</td>
                    <td>{s.career}</td>
                    <td>{s.semester}</td>
                    <td>
                      {s.alert_level === "sin_datos" ? "—" : s.average_grade}
                    </td>
                    <td>{s.failed_subjects}</td>
                    <td>
                      <Badge level={s.alert_level} />
                    </td>
                    <td>
                      {s.probability_dropout === null
                        ? "Sin evaluación"
                        : `${(s.probability_dropout * 100).toFixed(1)}%`}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No hay resultados con los filtros elegidos.</Empty>
        )}
      </Panel>
      <Panel title="Exportar historial ML" className="no-print">
        <p>
          Este archivo se genera en el servidor. Sus filtros son independientes
          de la tabla académica.
        </p>
        <div className="filters">
          <StudentSelect
            students={students}
            value={predictionStudent}
            onChange={setPredictionStudent}
            label="Estudiante para exportación ML"
          />
          <label>
            Desde
            <input
              type="date"
              value={from}
              onChange={(e) => setFrom(e.target.value)}
            />
          </label>
          <label>
            Hasta
            <input
              type="date"
              value={to}
              onChange={(e) => setTo(e.target.value)}
            />
          </label>
          <button
            className="secondary"
            onClick={() => void exportPredictions()}
          >
            Descargar historial ML
          </button>
        </div>
      </Panel>
    </div>
  );
}
