import { useEffect, useState, type FormEvent } from "react";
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
import { ImportPanel } from "../components/ImportPanel";
import type { AcademicAlert, Enrollment, FollowUp } from "../types";
export function AcademicsPage({
  selected,
  setSelected,
}: {
  selected: number;
  setSelected: (id: number) => void;
}) {
  const { api, students, subjects, periods, refresh, version } = useData();
  const { admin, canCapture, canPredict } = usePermissions();
  const [records, setRecords] = useState<Enrollment[]>([]);
  const [alert, setAlert] = useState<AcademicAlert | null>(null);
  const [followups, setFollowups] = useState<FollowUp[]>([]);
  const [loading, setLoading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [credits, setCredits] = useState(0);
  const [subjectId, setSubjectId] = useState(0);
  const [periodId, setPeriodId] = useState(0);
  const [term, setTerm] = useState("");
  const [grade, setGrade] = useState("");
  const [termFilter, setTermFilter] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [editGrade, setEditGrade] = useState("");
  const [note, setNote] = useState("");
  const [agreement, setAgreement] = useState("");
  const [date, setDate] = useState(() =>
    new Date().toLocaleDateString("en-CA"),
  );
  useEffect(() => {
    let alive = true;
    setRecords([]);
    setAlert(null);
    setFollowups([]);
    setError("");
    setEditing(null);
    if (!selected) {
      setLoading(false);
      return;
    }
    setLoading(true);
    Promise.allSettled([
      api.enrollments(selected),
      api.alert(selected),
      api.followups(selected),
    ])
      .then(([a, b, c]) => {
        if (!alive) return;
        if (a.status === "fulfilled") setRecords(a.value);
        if (b.status === "fulfilled") setAlert(b.value);
        if (c.status === "fulfilled") setFollowups(c.value);
        setError(
          [a, b, c]
            .filter((x) => x.status === "rejected")
            .map((x) => messageOf((x as PromiseRejectedResult).reason))
            .join(" · "),
        );
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [api, selected, version]);
  useEffect(() => {
    setNotice("");
    setTermFilter("");
    setNote("");
    setAgreement("");
  }, [selected]);
  async function perform(task: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await task();
      await refresh();
      setNotice(success);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  async function addSubject(e: FormEvent) {
    e.preventDefault();
    await perform(async () => {
      if (!code.trim() || !name.trim())
        throw new Error("Completa código y nombre.");
      await api.createSubject({
        code: code.trim(),
        name: name.trim(),
        credits,
      });
      setCode("");
      setName("");
    }, "Materia guardada.");
  }
  async function addEnrollment(e: FormEvent) {
    e.preventDefault();
    if (!selected || !subjectId || (!periodId && !term.trim())) {
      setError("Selecciona estudiante, materia y periodo.");
      return;
    }
    await perform(async () => {
      await api.createEnrollment({
        student_id: selected,
        subject_id: subjectId,
        ...(periodId ? { period_id: periodId } : { term: term.trim() }),
        grade: grade === "" ? null : Number(grade),
      });
      setGrade("");
    }, "Inscripción y calificación guardadas.");
  }
  async function saveGrade(e: FormEvent) {
    e.preventDefault();
    if (editing === null) return;
    const id = editing;
    await perform(async () => {
      await api.updateEnrollment(id, {
        grade: editGrade === "" ? null : Number(editGrade),
      });
      setEditing(null);
    }, "Calificación actualizada.");
  }
  async function addFollowup(e: FormEvent) {
    e.preventDefault();
    if (!selected) return;
    await perform(async () => {
      if (!note.trim()) throw new Error("Escribe una observación.");
      await api.createFollowup(selected, {
        date,
        note: note.trim(),
        agreement: agreement.trim() || null,
      });
      setNote("");
      setAgreement("");
    }, "Seguimiento guardado.");
  }
  const current = students.find((s) => s.id === selected);
  const visible = records.filter((r) => !termFilter || r.term === termFilter);
  return (
    <>
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}
      <Panel
        title="Expediente académico"
        action={<span className="requirement">RF_04 · RF_05 · RF_14</span>}
      >
        <StudentSelect
          students={students}
          value={selected}
          onChange={setSelected}
        />
        {current && (
          <div className="student-summary">
            <b>{current.full_name}</b>
            <span>
              {current.career_name || current.program} · {current.semester}°
              semestre · {current.status.replace(/_/g, " ")}
            </span>
          </div>
        )}
      </Panel>
      {canCapture && (
        <div className="two-col">
          {admin && (
            <Panel title="Registrar materia">
              <form className="stack" onSubmit={addSubject}>
                <label>
                  Código
                  <input
                    required
                    maxLength={25}
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                  />
                </label>
                <label>
                  Nombre de la materia
                  <input
                    required
                    maxLength={120}
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                  />
                </label>
                <label>
                  Créditos
                  <input
                    required
                    type="number"
                    min={0}
                    max={50}
                    step={1}
                    value={credits}
                    onChange={(e) => setCredits(Number(e.target.value))}
                  />
                </label>
                <button className="secondary" disabled={busy}>
                  Guardar materia
                </button>
              </form>
            </Panel>
          )}
          <Panel title="Registrar inscripción y nota">
            <form className="stack" onSubmit={addEnrollment}>
              <label>
                Materia
                <select
                  value={subjectId}
                  onChange={(e) => setSubjectId(Number(e.target.value))}
                >
                  <option value={0}>Selecciona una materia</option>
                  {subjects
                    .filter((s) => s.active)
                    .map((s) => (
                      <option key={s.id} value={s.id}>
                        {s.code} · {s.name}
                      </option>
                    ))}
                </select>
              </label>
              <label>
                Periodo del catálogo
                <select
                  value={periodId}
                  onChange={(e) => setPeriodId(Number(e.target.value))}
                >
                  <option value={0}>Capturar código de periodo</option>
                  {periods
                    .filter((p) => p.active)
                    .map((p) => (
                      <option key={p.id} value={p.id}>
                        {p.code} · {p.name}
                      </option>
                    ))}
                </select>
              </label>
              {!periodId && (
                <label>
                  Código del periodo
                  <input
                    required
                    maxLength={30}
                    placeholder="Ej. 2026-2"
                    value={term}
                    onChange={(e) => setTerm(e.target.value)}
                  />
                </label>
              )}
              <label>
                Calificación (0 a 10)
                <input
                  type="number"
                  min={0}
                  max={10}
                  step="any"
                  value={grade}
                  onChange={(e) => setGrade(e.target.value)}
                  placeholder="Vacío = pendiente"
                />
              </label>
              <button
                className="primary"
                disabled={
                  busy || !selected || !subjectId || current?.active === false
                }
              >
                Guardar inscripción
              </button>
            </form>
          </Panel>
        </div>
      )}
      {!selected ? (
        <Empty>Selecciona un estudiante para consultar su historial.</Empty>
      ) : loading ? (
        <Loading text="Cargando expediente…" />
      ) : (
        <>
          <Panel
            title="Materias y calificaciones"
            action={
              <label>
                Filtrar periodo
                <select
                  value={termFilter}
                  onChange={(e) => setTermFilter(e.target.value)}
                >
                  <option value="">Todos</option>
                  {[...new Set(records.map((r) => r.term))].sort().map((t) => (
                    <option key={t}>{t}</option>
                  ))}
                </select>
              </label>
            }
          >
            {visible.length ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Materia</th>
                      <th>Periodo</th>
                      <th>Calificación</th>
                      <th>Estado</th>
                      {canCapture && <th>Acciones</th>}
                    </tr>
                  </thead>
                  <tbody>
                    {visible.map((r) => (
                      <tr key={r.id}>
                        <td>{r.subject_name}</td>
                        <td>{r.term}</td>
                        <td>{r.grade ?? "Pendiente"}</td>
                        <td>
                          {r.grade === null
                            ? "Pendiente"
                            : r.grade < 6
                              ? "Reprobada"
                              : "Aprobada"}
                        </td>
                        {canCapture && (
                          <td>
                            <div className="actions">
                              <button
                                className="text-button"
                                disabled={busy}
                                onClick={() => {
                                  setEditing(r.id);
                                  setEditGrade(
                                    r.grade === null ? "" : String(r.grade),
                                  );
                                }}
                              >
                                Editar nota
                              </button>
                              <button
                                className="text-button danger"
                                disabled={busy}
                                onClick={() => {
                                  if (
                                    window.confirm(
                                      "¿Eliminar esta inscripción?",
                                    )
                                  )
                                    void perform(
                                      () => api.deleteEnrollment(r.id),
                                      "Inscripción eliminada.",
                                    );
                                }}
                              >
                                Eliminar
                              </button>
                            </div>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No hay inscripciones en este periodo.</Empty>
            )}
            {editing !== null && (
              <form className="filters" onSubmit={saveGrade}>
                <label>
                  Nueva calificación
                  <input
                    type="number"
                    min={0}
                    max={10}
                    step="any"
                    value={editGrade}
                    onChange={(e) => setEditGrade(e.target.value)}
                  />
                </label>
                <button className="primary" disabled={busy}>
                  Guardar nota
                </button>
                <button
                  type="button"
                  className="secondary"
                  onClick={() => setEditing(null)}
                >
                  Cancelar nota
                </button>
              </form>
            )}
          </Panel>
          {alert && (
            <Panel
              title="Alerta del expediente completo"
              action={<Badge level={alert.level} />}
            >
              <div className="metric-strip">
                <span>
                  Promedio<b>{alert.average ?? "Sin calificaciones"}</b>
                </span>
                <span>
                  Reprobadas<b>{alert.failed_subjects}</b>
                </span>
                <span>
                  Evaluadas<b>{alert.evaluated_subjects}</b>
                </span>
              </div>
              <p>
                La alerta considera todos los periodos, aunque filtres la tabla.
              </p>
              {alert.reasons.map((r) => (
                <p key={r}>• {r}</p>
              ))}
              <small>{alert.method}</small>
            </Panel>
          )}
          <Panel title="Seguimiento académico">
            {canPredict && (
              <form className="stack" onSubmit={addFollowup}>
                <label>
                  Fecha del seguimiento
                  <input
                    type="date"
                    required
                    value={date}
                    onChange={(e) => setDate(e.target.value)}
                  />
                </label>
                <label>
                  Observación
                  <textarea
                    required
                    value={note}
                    onChange={(e) => setNote(e.target.value)}
                  />
                </label>
                <label>
                  Acuerdo
                  <textarea
                    value={agreement}
                    onChange={(e) => setAgreement(e.target.value)}
                  />
                </label>
                <button className="primary" disabled={busy}>
                  Guardar seguimiento
                </button>
              </form>
            )}
            {followups.length ? (
              <div className="table-scroll">
                <table>
                  <thead>
                    <tr>
                      <th>Fecha</th>
                      <th>Observación</th>
                      <th>Acuerdo</th>
                    </tr>
                  </thead>
                  <tbody>
                    {followups.map((f) => (
                      <tr key={f.id}>
                        <td>{f.date}</td>
                        <td>{f.note}</td>
                        <td>{f.agreement || "—"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <Empty>No hay seguimientos registrados.</Empty>
            )}
          </Panel>
        </>
      )}
      {admin && <ImportPanel kind="enrollments" />}
    </>
  );
}
