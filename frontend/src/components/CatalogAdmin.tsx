import { useState, type FormEvent } from "react";
import { useData } from "../context/DataContext";
import { messageOf } from "../api/client";
import { Notice, Panel } from "./UI";
type Kind = "careers" | "periods" | "subjects";
export function CatalogAdmin() {
  const { api, careers, periods, subjects, refresh } = useData();
  const [kind, setKind] = useState<Kind>("careers");
  const [id, setId] = useState<number | null>(null);
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [credits, setCredits] = useState(0);
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const rows =
    kind === "careers" ? careers : kind === "periods" ? periods : subjects;
  function clear() {
    setId(null);
    setCode("");
    setName("");
    setCredits(0);
    setStart("");
    setEnd("");
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (!code.trim() || !name.trim())
        throw new Error("Completa código y nombre.");
      await api.saveCatalog(
        kind,
        {
          code: code.trim(),
          name: name.trim(),
          ...(kind === "subjects" ? { credits } : {}),
          ...(kind === "periods"
            ? { start_date: start || null, end_date: end || null }
            : {}),
        },
        id ?? undefined,
      );
      clear();
      await refresh();
      setNotice("Catálogo guardado.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  async function toggle(key: number, active: boolean) {
    setBusy(true);
    setError("");
    try {
      await api.saveCatalog(kind, { active }, key);
      await refresh();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel title="Catálogos académicos">
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}
      <label>
        Catálogo
        <select
          value={kind}
          disabled={busy}
          onChange={(e) => {
            setKind(e.target.value as Kind);
            clear();
            setNotice("");
            setError("");
          }}
        >
          <option value="careers">Carreras</option>
          <option value="periods">Periodos</option>
          <option value="subjects">Materias</option>
        </select>
      </label>
      <form className="form-grid catalog-form" onSubmit={submit}>
        <label>
          Código de catálogo
          <input
            required
            maxLength={kind === "subjects" ? 25 : 30}
            value={code}
            onChange={(e) => setCode(e.target.value)}
          />
        </label>
        <label>
          Nombre de catálogo
          <input
            required
            maxLength={kind === "careers" ? 100 : 120}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {kind === "subjects" && (
          <label>
            Créditos de catálogo
            <input
              type="number"
              min={0}
              max={50}
              step={1}
              required
              value={credits}
              onChange={(e) => setCredits(Number(e.target.value))}
            />
          </label>
        )}
        {kind === "periods" && (
          <>
            <label>
              Fecha inicial
              <input
                type="date"
                value={start}
                onChange={(e) => setStart(e.target.value)}
              />
            </label>
            <label>
              Fecha final
              <input
                type="date"
                value={end}
                onChange={(e) => setEnd(e.target.value)}
              />
            </label>
          </>
        )}
        <div className="form-actions wide">
          <button className="primary" disabled={busy}>
            {id ? "Actualizar catálogo" : "Crear registro de catálogo"}
          </button>
          {id && (
            <button type="button" className="secondary" onClick={clear}>
              Cancelar catálogo
            </button>
          )}
        </div>
      </form>
      <div className="table-scroll">
        <table>
          <thead>
            <tr>
              <th>Código</th>
              <th>Nombre</th>
              <th>Estado</th>
              <th>Acciones</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.id}>
                <td>{r.code}</td>
                <td>{r.name}</td>
                <td>{r.active ? "Activo" : "Inactivo"}</td>
                <td>
                  <div className="actions">
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={() => {
                        setId(r.id);
                        setCode(r.code);
                        setName(r.name);
                        setCredits("credits" in r ? r.credits : 0);
                        setStart("start_date" in r ? r.start_date || "" : "");
                        setEnd("end_date" in r ? r.end_date || "" : "");
                      }}
                    >
                      Editar catálogo
                    </button>
                    <button
                      className="text-button"
                      disabled={busy}
                      onClick={() => void toggle(r.id, !r.active)}
                    >
                      {r.active ? "Desactivar catálogo" : "Activar catálogo"}
                    </button>
                  </div>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </Panel>
  );
}
