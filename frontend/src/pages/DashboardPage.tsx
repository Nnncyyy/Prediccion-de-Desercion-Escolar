import { useEffect, useState } from "react";
import { ArrowUpRight, RefreshCw } from "lucide-react";
import { useData } from "../context/DataContext";
import { usePermissions } from "../hooks/usePermissions";
import { messageOf } from "../api/client";
import { Badge, Empty, Loading, Notice, Panel } from "../components/UI";
import type { Dashboard, Section } from "../types";
export function DashboardPage({
  openStudent,
  onNavigate,
}: {
  openStudent: (id: number) => void;
  onNavigate: (section: Section) => void;
}) {
  const { api, students, careers, version } = useData();
  const { canPredict } = usePermissions();
  const [data, setData] = useState<Dashboard | null>(null);
  const [busy, setBusy] = useState(true);
  const [error, setError] = useState("");
  const [reload, setReload] = useState(0);
  const [career, setCareer] = useState("");
  const [semester, setSemester] = useState("");
  useEffect(() => {
    let alive = true;
    setBusy(true);
    setError("");
    api
      .dashboard()
      .then((d) => {
        if (alive) setData(d);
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
  }, [api, version, reload]);
  const selected = students.filter(
    (s) =>
      (!career || s.career_id === Number(career)) &&
      (!semester || s.semester === Number(semester)),
  );
  const semesters = [...new Set(selected.map((s) => s.semester))].sort(
    (a, b) => a - b,
  );
  const max = Math.max(
    1,
    ...semesters.map((n) => selected.filter((s) => s.semester === n).length),
  );
  return (
    <>
      <section className="welcome">
        <div>
          <p className="eyebrow">UNA VISTA DEL SEGUIMIENTO</p>
          <h2>Del expediente a una atención oportuna.</h2>
          <p>
            Indicadores calculados por el servidor, con el alcance de tu cuenta.
          </p>
          <button
            className="welcome-button"
            onClick={() => onNavigate("students")}
          >
            Ver estudiantes
            <ArrowUpRight size={17} />
          </button>
        </div>
        <div className="welcome-symbol" aria-hidden="true">
          S<span>+</span>
        </div>
      </section>
      <div className="form-actions">
        <button
          className="secondary"
          disabled={busy}
          onClick={() => setReload((x) => x + 1)}
        >
          <RefreshCw size={16} />
          Actualizar indicadores
        </button>
        <small>
          Las tarjetas y alertas muestran el total permitido para tu cuenta.
        </small>
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      {busy && <Loading text="Consultando indicadores…" />}
      {data && (
        <>
          <div className="stats">
            <div className="stat">
              <span>Estudiantes</span>
              <b>{data.students}</b>
              <small>{data.active_students} activos</small>
            </div>
            <div className="stat">
              <span>Inscripciones</span>
              <b>{data.enrollments}</b>
              <small>{data.subjects} materias</small>
            </div>
            <div className="stat accent">
              <span>Alertas altas</span>
              <b>{data.alerts_by_level.alta}</b>
              <small>Reglas en alumnos activos</small>
            </div>
            <div className="stat">
              <span>Predicciones guardadas</span>
              <b>{data.predictions}</b>
              <small>Evaluaciones ML</small>
            </div>
          </div>
          <div className="two-col">
            <Panel
              title="Distribución de alertas"
              action={<span className="count">Reglas académicas</span>}
            >
              <div className="bars">
                {(["alta", "media", "baja", "sin_datos"] as const).map(
                  (level) => (
                    <div className="bar-row" key={level}>
                      <Badge level={level} />
                      <div className="bar-track">
                        <span
                          className={`bar-fill ${level}`}
                          style={{
                            width: `${data.active_students ? (data.alerts_by_level[level] / data.active_students) * 100 : 0}%`,
                          }}
                        />
                      </div>
                      <b>{data.alerts_by_level[level]}</b>
                    </div>
                  ),
                )}
              </div>
              <p className="caption">
                Las alertas por reglas y las categorías del modelo de IA son
                evaluaciones diferentes.
              </p>
            </Panel>
            <Panel title="Desempeño académico">
              <div className="metric-strip">
                <span>
                  Promedio general<b>{data.average_grade ?? "Sin notas"}</b>
                </span>
                <span>
                  Inscripciones reprobadas<b>{data.failed_enrollments}</b>
                </span>
                <span>
                  Alumnos inactivos<b>{data.inactive_students}</b>
                </span>
              </div>
              <p>Se consideran los registros disponibles para tu rol.</p>
            </Panel>
          </div>
        </>
      )}
      <Panel title="Estudiantes por semestre">
        <div className="filters">
          <label>
            Carrera para distribución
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
            Semestre para distribución
            <select
              value={semester}
              onChange={(e) => setSemester(e.target.value)}
            >
              <option value="">Todos</option>
              {[...new Set(students.map((s) => s.semester))]
                .sort((a, b) => a - b)
                .map((s) => (
                  <option key={s} value={s}>
                    {s}°
                  </option>
                ))}
            </select>
          </label>
        </div>
        <p className="caption">
          Estos filtros afectan esta distribución y la lista inferior; no
          cambian las tarjetas generales.
        </p>
        {semesters.length ? (
          <div className="bars">
            {semesters.map((n) => (
              <div className="bar-row" key={n}>
                <span>{n}° semestre</span>
                <div className="bar-track">
                  <span
                    className="bar-fill teal"
                    style={{
                      width: `${(selected.filter((s) => s.semester === n).length / max) * 100}%`,
                    }}
                  />
                </div>
                <b>{selected.filter((s) => s.semester === n).length}</b>
              </div>
            ))}
          </div>
        ) : (
          <Empty>Sin estudiantes con esos filtros.</Empty>
        )}
      </Panel>
      <Panel title="Expedientes recientes">
        {selected.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Matrícula</th>
                  <th>Estudiante</th>
                  <th>Estado</th>
                  <th>Acción</th>
                </tr>
              </thead>
              <tbody>
                {selected.slice(0, 8).map((s) => (
                  <tr key={s.id}>
                    <td>{s.enrollment_number}</td>
                    <td>{s.full_name}</td>
                    <td>{s.status.replace(/_/g, " ")}</td>
                    <td>
                      <button
                        className="text-button"
                        onClick={() => openStudent(s.id)}
                      >
                        Ver expediente
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No hay expedientes registrados.</Empty>
        )}
      </Panel>
      {data && canPredict && (
        <Panel title="Predicciones recientes">
          {data.last_predictions.length ? (
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>Fecha</th>
                    <th>Alumno</th>
                    <th>Clase</th>
                    <th>Deserción</th>
                    <th>Categoría ML</th>
                  </tr>
                </thead>
                <tbody>
                  {data.last_predictions.map((p) => (
                    <tr key={p.id}>
                      <td>{new Date(p.created_at).toLocaleString("es-MX")}</td>
                      <td>
                        {students.find((s) => s.id === p.student_id)
                          ?.full_name || "Consulta independiente"}
                      </td>
                      <td>
                        {p.predicted_class === "No_Dropout"
                          ? "No deserción"
                          : "Deserción"}
                      </td>
                      <td>{(p.probability_dropout * 100).toFixed(1)}%</td>
                      <td>
                        <Badge level={p.risk_category} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <Empty>No hay predicciones guardadas.</Empty>
          )}
        </Panel>
      )}
    </>
  );
}
