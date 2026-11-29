import { useEffect, useState, type FormEvent } from "react";
import { Pencil, Search, UserRoundX, UserRoundCheck } from "lucide-react";
import { useData } from "../context/DataContext";
import { usePermissions } from "../hooks/usePermissions";
import { messageOf } from "../api/client";
import { Empty, Loading, Notice, Panel } from "../components/UI";
import { ImportPanel } from "../components/ImportPanel";
import type { Student, StudentInput, StudentStatus, User } from "../types";

const initial: StudentInput = {
  enrollment_number: "",
  full_name: "",
  program: "",
  career_id: null,
  semester: 1,
  employed: false,
  work_hours_weekly: 0,
};
export function StudentsPage({
  openStudent,
}: {
  openStudent: (id: number) => void;
}) {
  const { api, careers, refresh, version } = useData();
  const { admin, canCapture } = usePermissions();
  const [form, setForm] = useState<StudentInput>(initial);
  const [editing, setEditing] = useState<number | null>(null);
  const [search, setSearch] = useState("");
  const [career, setCareer] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(0);
  const [rows, setRows] = useState<Student[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [deactivating, setDeactivating] = useState<Student | null>(null);
  const [reason, setReason] = useState("");
  const [baja, setBaja] =
    useState<Exclude<StudentStatus, "activo">>("baja_temporal");
  const [users, setUsers] = useState<User[]>([]);
  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .studentsPage({
        q: search.trim(),
        career_id: career,
        status,
        skip: page * 20,
        limit: 20,
      })
      .then((result) => {
        if (alive) {
          setRows(result.items);
          setTotal(result.total ?? result.items.length);
        }
      })
      .catch((e) => {
        if (alive) setError(messageOf(e));
      })
      .finally(() => {
        if (alive) setLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [api, search, career, status, page, version]);
  useEffect(() => {
    if (admin)
      api
        .users()
        .then(setUsers)
        .catch((e) => setError(messageOf(e)));
  }, [api, admin, version]);
  async function save(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      const careerName = careers.find((c) => c.id === form.career_id)?.name;
      const body = {
        ...form,
        enrollment_number: form.enrollment_number.trim(),
        full_name: form.full_name.trim(),
        program: careerName || form.program.trim(),
        work_hours_weekly: form.employed ? form.work_hours_weekly : 0,
      };
      if (!body.enrollment_number || body.full_name.length < 2 || !body.program)
        throw new Error("Completa matrícula, nombre y carrera.");
      if (editing !== null) await api.updateStudent(editing, body);
      else await api.createStudent(body);
      setForm(initial);
      setEditing(null);
      await refresh();
      setNotice("Estudiante guardado en el servidor.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  function startEdit(s: Student) {
    setEditing(s.id);
    setForm({
      enrollment_number: s.enrollment_number,
      full_name: s.full_name,
      program: s.program,
      career_id: s.career_id,
      semester: s.semester,
      employed: s.employed,
      work_hours_weekly: s.work_hours_weekly,
    });
    setNotice("");
    document
      .getElementById("student-form")
      ?.scrollIntoView({ behavior: "smooth" });
  }
  async function action(callback: () => Promise<unknown>, success: string) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await callback();
      await refresh();
      setNotice(success);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  async function deactivate(e: FormEvent) {
    e.preventDefault();
    if (!deactivating) return;
    const s = deactivating;
    await action(
      () => api.deactivateStudent(s.id, baja, reason),
      "Baja registrada. El historial se conserva.",
    );
    setDeactivating(null);
    setReason("");
  }
  return (
    <>
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}
      {canCapture && (
        <Panel
          title={
            editing === null ? "Registrar estudiante" : "Editar estudiante"
          }
          action={<span className="requirement">RF_03 · RF_06</span>}
        >
          <form id="student-form" className="form-grid" onSubmit={save}>
            <label>
              Matrícula
              <input
                required
                maxLength={40}
                value={form.enrollment_number}
                onChange={(e) =>
                  setForm({ ...form, enrollment_number: e.target.value })
                }
              />
            </label>
            <label>
              Nombre completo
              <input
                required
                minLength={2}
                maxLength={160}
                value={form.full_name}
                onChange={(e) =>
                  setForm({ ...form, full_name: e.target.value })
                }
              />
            </label>
            <label>
              Carrera del catálogo
              <select
                value={form.career_id ?? ""}
                onChange={(e) =>
                  setForm({
                    ...form,
                    career_id: e.target.value ? Number(e.target.value) : null,
                  })
                }
              >
                <option value="">Captura libre</option>
                {careers
                  .filter((c) => c.active || c.id === form.career_id)
                  .map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
              </select>
            </label>
            <label>
              Nombre de carrera
              <input
                required={!form.career_id}
                disabled={Boolean(form.career_id)}
                maxLength={100}
                value={
                  form.career_id
                    ? careers.find((c) => c.id === form.career_id)?.name ||
                      form.program
                    : form.program
                }
                onChange={(e) => setForm({ ...form, program: e.target.value })}
              />
            </label>
            <label>
              Semestre
              <input
                required
                type="number"
                min={1}
                max={20}
                step={1}
                value={form.semester}
                onChange={(e) =>
                  setForm({ ...form, semester: Number(e.target.value) })
                }
              />
            </label>
            <label>
              Horas de trabajo por semana
              <input
                required
                disabled={!form.employed}
                type="number"
                min={0}
                max={100}
                step={1}
                value={form.work_hours_weekly}
                onChange={(e) =>
                  setForm({
                    ...form,
                    work_hours_weekly: Number(e.target.value),
                  })
                }
              />
            </label>
            <label className="check">
              <input
                type="checkbox"
                checked={form.employed}
                onChange={(e) =>
                  setForm({
                    ...form,
                    employed: e.target.checked,
                    work_hours_weekly: e.target.checked
                      ? form.work_hours_weekly
                      : 0,
                  })
                }
              />
              Trabaja actualmente
            </label>
            <div className="form-actions wide">
              <button className="primary" disabled={busy}>
                {busy ? "Guardando…" : "Guardar estudiante"}
              </button>
              {editing !== null && (
                <button
                  className="secondary"
                  type="button"
                  onClick={() => {
                    setEditing(null);
                    setForm(initial);
                  }}
                >
                  Cancelar edición
                </button>
              )}
            </div>
          </form>
        </Panel>
      )}
      {admin && deactivating && (
        <Panel title={`Registrar baja: ${deactivating.full_name}`}>
          <form onSubmit={deactivate} className="stack">
            <label>
              Tipo de baja
              <select
                value={baja}
                onChange={(e) => setBaja(e.target.value as typeof baja)}
              >
                <option value="baja_temporal">Baja temporal</option>
                <option value="baja_definitiva">Baja definitiva</option>
                <option value="egresado">Egresado</option>
              </select>
            </label>
            <label>
              Motivo
              <textarea
                value={reason}
                onChange={(e) => setReason(e.target.value)}
              />
            </label>
            <div className="form-actions">
              <button className="primary" disabled={busy}>
                Confirmar baja
              </button>
              <button
                type="button"
                className="secondary"
                onClick={() => setDeactivating(null)}
              >
                Cancelar baja
              </button>
            </div>
          </form>
        </Panel>
      )}
      <Panel
        title="Directorio de estudiantes"
        action={<span className="count">{total} registros</span>}
      >
        <div className="filters">
          <label className="search-input">
            <span>
              <Search size={15} />
              Buscar
            </span>
            <input
              placeholder="Nombre o matrícula"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(0);
              }}
            />
          </label>
          <label>
            Filtrar carrera
            <select
              value={career}
              onChange={(e) => {
                setCareer(e.target.value);
                setPage(0);
              }}
            >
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
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value);
                setPage(0);
              }}
            >
              <option value="">Todos</option>
              <option value="activo">Activo</option>
              <option value="baja_temporal">Baja temporal</option>
              <option value="baja_definitiva">Baja definitiva</option>
              <option value="egresado">Egresado</option>
            </select>
          </label>
        </div>
        {loading ? (
          <Loading />
        ) : rows.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Matrícula</th>
                  <th>Estudiante</th>
                  <th>Carrera</th>
                  <th>Sem.</th>
                  <th>Estado</th>
                  {admin && <th>Tutor</th>}
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((s) => (
                  <tr key={s.id}>
                    <td className="mono">{s.enrollment_number}</td>
                    <td>
                      <b>{s.full_name}</b>
                    </td>
                    <td>{s.career_name || s.program}</td>
                    <td>{s.semester}°</td>
                    <td>{s.status.replace(/_/g, " ")}</td>
                    {admin && (
                      <td>
                        <select
                          aria-label={`Tutor de ${s.full_name}`}
                          value={s.tutor_id || ""}
                          disabled={busy}
                          onChange={(e) =>
                            void action(
                              () =>
                                api.assignTutor(
                                  s.id,
                                  e.target.value
                                    ? Number(e.target.value)
                                    : null,
                                ),
                              "Tutor actualizado.",
                            )
                          }
                        >
                          <option value="">Sin tutor</option>
                          {users
                            .filter((u) => u.role === "tutor" && u.active)
                            .map((u) => (
                              <option key={u.id} value={u.id}>
                                {u.full_name}
                              </option>
                            ))}
                        </select>
                      </td>
                    )}
                    <td>
                      <div className="actions">
                        <button
                          className="text-button"
                          onClick={() => openStudent(s.id)}
                        >
                          Expediente
                        </button>
                        {canCapture && (
                          <button
                            className="icon-button"
                            disabled={busy}
                            aria-label={`Editar ${s.full_name}`}
                            onClick={() => startEdit(s)}
                          >
                            <Pencil size={16} />
                          </button>
                        )}
                        {admin &&
                          (s.active ? (
                            <button
                              className="icon-button danger"
                              disabled={busy}
                              aria-label={`Dar de baja a ${s.full_name}`}
                              onClick={() => setDeactivating(s)}
                            >
                              <UserRoundX size={16} />
                            </button>
                          ) : (
                            <button
                              className="icon-button"
                              disabled={busy}
                              aria-label={`Reactivar ${s.full_name}`}
                              onClick={() =>
                                void action(
                                  () => api.reactivateStudent(s.id),
                                  "Estudiante reactivado.",
                                )
                              }
                            >
                              <UserRoundCheck size={16} />
                            </button>
                          ))}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>No hay estudiantes con estos filtros.</Empty>
        )}
        <div className="pagination">
          <button
            className="secondary"
            disabled={page === 0 || loading}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </button>
          <span>
            Página {page + 1} de {Math.max(1, Math.ceil(total / 20))}
          </span>
          <button
            className="secondary"
            disabled={(page + 1) * 20 >= total || loading}
            onClick={() => setPage((p) => p + 1)}
          >
            Siguiente
          </button>
        </div>
      </Panel>
      {admin && <ImportPanel kind="students" />}
    </>
  );
}
