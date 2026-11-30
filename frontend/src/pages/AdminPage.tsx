import { useEffect, useState } from "react";
import { useData } from "../context/DataContext";
import { messageOf } from "../api/client";
import { Panel, Notice, Empty } from "../components/UI";
import { UserAdmin } from "../components/UserAdmin";
import { CatalogAdmin } from "../components/CatalogAdmin";
import { ImportPanel } from "../components/ImportPanel";
import type { AuditRecord } from "../types";

export function AdminPage() {
  const { api, version } = useData();
  const [error, setError] = useState("");
  const [audit, setAudit] = useState<AuditRecord[]>([]);
  const [page, setPage] = useState(0);
  useEffect(() => {
    let alive = true;
    api
      .audit(page * 20)
      .then((d) => {
        if (alive) setAudit(d);
      })
      .catch((e) => {
        if (alive) setError(messageOf(e));
      });
    return () => {
      alive = false;
    };
  }, [api, page, version]);
  return (
    <>
      <UserAdmin />
      <CatalogAdmin />
      <ImportPanel kind="students" />
      <ImportPanel kind="enrollments" />
      {error && <Notice kind="error">{error}</Notice>}
      <Panel title="Bitácora de actividad">
        {audit.length ? (
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Fecha</th>
                  <th>Usuario ID</th>
                  <th>Acción</th>
                  <th>Entidad</th>
                  <th>Registro</th>
                </tr>
              </thead>
              <tbody>
                {audit.map((a) => (
                  <tr key={a.id}>
                    <td>{new Date(a.created_at).toLocaleString("es-MX")}</td>
                    <td>{a.user_id ?? "—"}</td>
                    <td>{a.action}</td>
                    <td>{a.entity}</td>
                    <td>{a.entity_id}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <Empty>Sin registros en esta página.</Empty>
        )}
        <div className="pagination">
          <button
            className="secondary"
            disabled={page === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            Actividad anterior
          </button>
          <span>Página {page + 1}</span>
          <button
            className="secondary"
            disabled={audit.length < 20}
            onClick={() => setPage((p) => p + 1)}
          >
            Más actividad
          </button>
        </div>
      </Panel>
    </>
  );
}
