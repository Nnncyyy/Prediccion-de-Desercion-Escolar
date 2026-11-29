import { useEffect, useState, type FormEvent } from "react";
import { BrainCircuit, ChevronRight, Download, RefreshCw } from "lucide-react";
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
import { downloadText } from "../utils/reports";
import examples from "../data/mlExamples.json";
import type {
  AcademicAlert,
  MLResult,
  MLSchema,
  ModelInfo,
  PredictionRecord,
} from "../types";
const labels: Record<string, string> = {
  Dropout: "Deserción",
  No_Dropout: "No deserción",
  Enrolled: "Inscrito",
  Graduate: "Egresado",
};
export function PredictionPage({
  selected,
  setSelected,
}: {
  selected: number;
  setSelected: (id: number) => void;
}) {
  const { api, students, refresh, version } = useData();
  const { canPredict } = usePermissions();
  const [schema, setSchema] = useState<MLSchema | null>(null);
  const [model, setModel] = useState<ModelInfo | null>(null);
  const [schemaLoading, setSchemaLoading] = useState(true);
  const [schemaError, setSchemaError] = useState("");
  const [reload, setReload] = useState(0);
  const [alert, setAlert] = useState<AcademicAlert | null>(null);
  const [history, setHistory] = useState<PredictionRecord[]>([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState("");
  const [page, setPage] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [result, setResult] = useState<MLResult | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [sample, setSample] = useState("");
  const [linked, setLinked] = useState(true);
  useEffect(() => {
    let alive = true;
    setSchemaLoading(true);
    setSchemaError("");
    setSchema(null);
    setModel(null);
    setValues({});
    setResult(null);
    setSample("");
    Promise.allSettled([api.schema(), api.model()])
      .then(([a, b]) => {
        if (!alive) return;
        if (a.status === "fulfilled") setSchema(a.value);
        if (b.status === "fulfilled") setModel(b.value);
        setSchemaError(
          [a, b]
            .filter((x) => x.status === "rejected")
            .map((x) => messageOf((x as PromiseRejectedResult).reason))
            .join(" · "),
        );
      })
      .finally(() => {
        if (alive) setSchemaLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [api, reload]);
  useEffect(() => {
    setPage(0);
    setResult(null);
    setError("");
    setValues({});
    setSample("");
  }, [selected]);
  useEffect(() => {
    let alive = true;
    setAlert(null);
    setHistory([]);
    setHistoryError("");
    if (!selected) {
      setHistoryLoading(false);
      return;
    }
    setHistoryLoading(true);
    Promise.allSettled([
      api.alert(selected),
      api.history(selected, page * 20, 20),
    ])
      .then(([a, b]) => {
        if (!alive) return;
        if (a.status === "fulfilled") setAlert(a.value);
        if (b.status === "fulfilled") setHistory(b.value);
        setHistoryError(
          [a, b]
            .filter((x) => x.status === "rejected")
            .map((x) => messageOf((x as PromiseRejectedResult).reason))
            .join(" · "),
        );
      })
      .finally(() => {
        if (alive) setHistoryLoading(false);
      });
    return () => {
      alive = false;
    };
  }, [api, selected, page, version]);
  function loadSample(id: string) {
    setError("");
    setResult(null);
    const found = examples.ejemplos.find((x) => x.id === id);
    if (!found || !schema) {
      setSample("");
      return;
    }
    const features = found.features as Record<string, number>;
    const names = schema.columns.map((c) => c.nombre);
    if (
      Object.keys(features).length !== names.length ||
      names.some((n) => !(n in features))
    ) {
      setError(
        "El ejemplo incluido no corresponde al esquema activo. Captura las variables del servidor.",
      );
      setSample("");
      return;
    }
    setValues(Object.fromEntries(names.map((n) => [n, String(features[n])])));
    setSample(id);
  }
  function inputs() {
    if (!schema) throw new Error("Carga el esquema del modelo.");
    const body: Record<string, number> = {};
    const missing = schema.columns.filter((f) => !values[f.nombre]?.trim());
    if (missing.length)
      throw new Error(
        `Completa las ${missing.length} variables pendientes. Primera: ${missing[0].descripcion_es}.`,
      );
    for (const f of schema.columns) {
      const v = Number(values[f.nombre]);
      if (!Number.isFinite(v))
        throw new Error(`Número inválido: ${f.descripcion_es}.`);
      if (f.tipo === "nominal" && !(f.valores_permitidos || []).includes(v))
        throw new Error(`Código no permitido: ${f.descripcion_es}.`);
      if (f.tipo !== "nominal" && (v < f.min || v > f.max))
        throw new Error(
          `Fuera de rango: ${f.descripcion_es} (${f.min} a ${f.max}).`,
        );
      body[f.nombre] = v;
    }
    return body;
  }
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setResult(null);
    try {
      const r = await api.predict(
        inputs(),
        linked && selected ? selected : undefined,
      );
      setResult(r);
      setPage(0);
      await refresh();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  function exportInputs() {
    try {
      downloadText(
        "SIPDE_variables_prediccion.json",
        JSON.stringify(
          {
            features: inputs(),
            ...(linked && selected ? { student_id: selected } : {}),
          },
          null,
          2,
        ),
        "application/json",
      );
    } catch (e) {
      setError(messageOf(e));
    }
  }
  if (!canPredict)
    return <Notice>No tienes permiso para consultar predicciones.</Notice>;
  return (
    <>
      <Panel
        title="Estudiante y alertas"
        action={<span className="requirement">RF_09 · RF_10 · RF_11</span>}
      >
        <StudentSelect
          students={students}
          value={selected}
          disabled={busy}
          onChange={setSelected}
        />
        {historyError && <Notice kind="error">{historyError}</Notice>}
        {historyLoading && <Loading />}
        {alert && (
          <>
            <div className="result-heading">
              <h3>Evaluación por reglas</h3>
              <Badge level={alert.level} />
            </div>
            <div className="metric-strip">
              <span>
                Promedio<b>{alert.average ?? "Sin calificaciones"}</b>
              </span>
              <span>
                Reprobadas<b>{alert.failed_subjects}</b>
              </span>
            </div>
            {alert.reasons.map((r) => (
              <p key={r}>• {r}</p>
            ))}
            <small>{alert.method}</small>
          </>
        )}
      </Panel>
      <Panel title="Historial de predicciones del estudiante">
        {!selected ? (
          <Empty>Selecciona un estudiante para consultar su historial.</Empty>
        ) : historyLoading ? (
          <Loading />
        ) : history.length ? (
          <>
            <div className="table-scroll">
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Fecha</th>
                    <th>Clase</th>
                    <th>Probabilidad de deserción</th>
                    <th>Categoría ML</th>
                    <th>Versión</th>
                  </tr>
                </thead>
                <tbody>
                  {history.map((h) => (
                    <tr key={h.id}>
                      <td>{h.id}</td>
                      <td>{new Date(h.created_at).toLocaleString("es-MX")}</td>
                      <td>{labels[h.predicted_class] || h.predicted_class}</td>
                      <td>{(h.probability_dropout * 100).toFixed(1)}%</td>
                      <td>
                        <Badge level={h.risk_category} />
                      </td>
                      <td>{h.model_version || "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        ) : (
          <Empty>No hay predicciones almacenadas en esta página.</Empty>
        )}
        {selected > 0 && (
          <div className="pagination">
            <button
              className="secondary"
              disabled={page === 0 || historyLoading}
              onClick={() => setPage((p) => p - 1)}
            >
              Predicciones anteriores
            </button>
            <span>Página {page + 1}</span>
            <button
              className="secondary"
              disabled={history.length < 20 || historyLoading}
              onClick={() => setPage((p) => p + 1)}
            >
              Más predicciones
            </button>
          </div>
        )}
      </Panel>
      <Panel
        title="Predicción con inteligencia artificial"
        action={
          <button
            className="secondary"
            disabled={busy || schemaLoading}
            onClick={() => setReload((x) => x + 1)}
          >
            <RefreshCw size={15} />
            Recargar modelo
          </button>
        }
      >
        {schemaLoading && (
          <Loading text="Leyendo esquema y versión del servidor…" />
        )}
        {schemaError && <Notice kind="error">{schemaError}</Notice>}
        {schema && (
          <>
            <p>
              Modelo: <b>{model?.model_name || schema.model_name}</b> · versión{" "}
              {schema.version} · {schema.columns.length} variables · tarea{" "}
              {schema.task}.
            </p>
            <Notice>
              Los datos académicos no se convierten automáticamente a variables
              del dataset. Captura entradas con el origen y las escalas que
              documentó Carlos.
            </Notice>
            <label className="check">
              <input
                type="checkbox"
                disabled={!selected || busy}
                checked={linked && Boolean(selected)}
                onChange={(e) => {
                  setLinked(e.target.checked);
                  setResult(null);
                }}
              />
              Guardar vinculada al estudiante seleccionado
            </label>
            {!selected || !linked ? (
              <p className="caption">
                Se guardará como consulta independiente, sin asociación a un
                alumno.
              </p>
            ) : (
              <p className="caption">
                La API guardará esta evaluación en el expediente seleccionado.
              </p>
            )}
            <div className="filters">
              <label>
                Ejemplo técnico del dataset
                <select
                  disabled={busy}
                  value={sample}
                  onChange={(e) => loadSample(e.target.value)}
                >
                  <option value="">Selecciona un ejemplo de referencia</option>
                  {examples.ejemplos.map((x) => (
                    <option key={x.id} value={x.id}>
                      {x.id}
                    </option>
                  ))}
                </select>
              </label>
              <button
                className="secondary"
                disabled={busy}
                onClick={() => {
                  setValues({});
                  setResult(null);
                  setSample("");
                  setError("");
                }}
              >
                Limpiar entradas
              </button>
              <span className="count">
                {schema.columns.filter((f) => values[f.nombre]?.trim()).length}{" "}
                / {schema.columns.length} campos completos
              </span>
            </div>
            {sample && (
              <Notice>
                Este ejemplo es una fila real de test del dataset portugués
                incluido por Carlos. No describe al alumno seleccionado. Si lo
                vinculas a un alumno ficticio, úsalo únicamente como
                demostración técnica.
              </Notice>
            )}
            <form className="ml-form" noValidate onSubmit={submit}>
              <fieldset disabled={busy}>
                {[...new Set(schema.columns.map((f) => f.momento))].map(
                  (group) => (
                    <details key={group} open>
                      <summary>
                        <ChevronRight size={17} />
                        {group}
                      </summary>
                      <div className="form-grid">
                        {schema.columns
                          .filter((f) => f.momento === group)
                          .map((f) => (
                            <label key={f.nombre}>
                              {f.descripcion_es}
                              {f.tipo === "nominal" ? (
                                <select
                                  aria-label={f.descripcion_es}
                                  value={values[f.nombre] ?? ""}
                                  onChange={(e) => {
                                    setValues((v) => ({
                                      ...v,
                                      [f.nombre]: e.target.value,
                                    }));
                                    setResult(null);
                                  }}
                                >
                                  <option value="">
                                    Selecciona el código original
                                  </option>
                                  {f.valores_permitidos?.map((n) => (
                                    <option key={n} value={n}>
                                      {n}
                                    </option>
                                  ))}
                                </select>
                              ) : (
                                <input
                                  aria-label={f.descripcion_es}
                                  type="number"
                                  step="any"
                                  min={f.min}
                                  max={f.max}
                                  value={values[f.nombre] ?? ""}
                                  onChange={(e) => {
                                    setValues((v) => ({
                                      ...v,
                                      [f.nombre]: e.target.value,
                                    }));
                                    setResult(null);
                                  }}
                                />
                              )}
                              <small>
                                {f.nombre}
                                <br />
                                Rango observado: {f.min} a {f.max}
                              </small>
                            </label>
                          ))}
                      </div>
                    </details>
                  ),
                )}
                <p className="caption">{schema.nota}</p>
                <div className="form-actions">
                  <button className="primary" disabled={!model} type="submit">
                    <BrainCircuit size={17} />
                    {busy ? "Evaluando…" : "Calcular y guardar predicción"}
                  </button>
                  <button
                    className="secondary"
                    type="button"
                    onClick={exportInputs}
                  >
                    <Download size={16} />
                    Exportar entradas JSON
                  </button>
                </div>
              </fieldset>
            </form>
          </>
        )}
        {error && <Notice kind="error">{error}</Notice>}
        {result && (
          <section className="ml-result" aria-live="polite">
            <p className="eyebrow">
              RESULTADO GUARDADO · ID {result.prediction_id}
            </p>
            <h3>{labels[result.clase_predicha] || result.clase_predicha}</h3>
            <Badge level={result.categoria_orientativa} />
            <p>
              Modelo: {result.modelo.model_name} · versión{" "}
              {result.modelo.version}
            </p>
            <div className="bars">
              {Object.entries(result.probabilidades).map(([name, p]) => (
                <div className="bar-row" key={name}>
                  <span>{labels[name] || name}</span>
                  <div className="bar-track">
                    <span
                      className="bar-fill teal"
                      style={{ width: `${p * 100}%` }}
                    />
                  </div>
                  <b>{(p * 100).toFixed(1)}%</b>
                </div>
              ))}
            </div>
            <p className="caption">
              {result.nota} La clase No_Dropout no garantiza la graduación
              futura.
            </p>
            <button
              className="secondary"
              onClick={() =>
                downloadText(
                  "SIPDE_resultado_IA.json",
                  JSON.stringify(result, null, 2),
                  "application/json",
                )
              }
            >
              Descargar resultado JSON
            </button>
          </section>
        )}
      </Panel>
    </>
  );
}
