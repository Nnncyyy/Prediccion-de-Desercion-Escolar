import { useState } from "react";
import { useData } from "../context/DataContext";
import { messageOf } from "../api/client";
import { downloadBlob } from "../utils/reports";
import { Notice, Panel } from "./UI";
import type { ImportResult } from "../types";
export function ImportPanel({ kind }: { kind: "students" | "enrollments" }) {
  const { api, refresh } = useData();
  const [file, setFile] = useState<File | null>(null);
  const [result, setResult] = useState<ImportResult | null>(null);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  async function run(dry: boolean) {
    if (!file) return;
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const r = await api.importCsv(kind, file, dry);
      setResult(r);
      if (r.applied) await refresh();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  async function template() {
    try {
      downloadBlob(`plantilla-${kind}.csv`, await api.template(kind));
    } catch (e) {
      setError(messageOf(e));
    }
  }
  return (
    <Panel
      title={
        kind === "students"
          ? "Importar estudiantes CSV"
          : "Importar inscripciones CSV"
      }
    >
      <p>
        La importación es atómica: si hay errores no se aplica ninguna fila.
        Primero valida el archivo y después confirma la importación.
      </p>
      <div className="filters">
        <label>
          Archivo CSV
          <input
            type="file"
            accept=".csv,text/csv"
            onChange={(e) => {
              setFile(e.target.files?.[0] || null);
              setResult(null);
            }}
          />
        </label>
        <button
          className="secondary"
          disabled={busy}
          onClick={() => void template()}
        >
          Descargar plantilla
        </button>
      </div>
      <div className="form-actions">
        <button
          className="secondary"
          disabled={busy || !file}
          onClick={() => void run(true)}
        >
          Validar CSV
        </button>
        <button
          className="primary"
          disabled={
            busy || !file || !result?.dry_run || Boolean(result.errors.length)
          }
          onClick={() => void run(false)}
        >
          Importar CSV
        </button>
      </div>
      {error && <Notice kind="error">{error}</Notice>}
      {result && (
        <>
          <Notice
            kind={
              result.errors.length
                ? "error"
                : result.applied
                  ? "success"
                  : "info"
            }
          >
            {result.applied
              ? "Importación aplicada."
              : result.dry_run
                ? "Validación sin guardar."
                : "No se aplicaron cambios."}{" "}
            Filas: {result.total_rows}.{" "}
            {result.applied ? "Creados" : "Por crear"}: {result.created}.{" "}
            {result.applied ? "Actualizados" : "Por actualizar"}:{" "}
            {result.updated}.
          </Notice>
          {result.errors.map((e, i) => (
            <p key={i}>
              Fila {e.row}, {e.field}: {e.message}
            </p>
          ))}
        </>
      )}
    </Panel>
  );
}
