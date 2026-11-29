import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { usePermissions } from "../hooks/usePermissions";
import { messageOf } from "../api/client";
import { Panel, Notice, Empty } from "../components/UI";
import { UserAdmin } from "../components/UserAdmin";
import { CatalogAdmin } from "../components/CatalogAdmin";
import type { AuditRecord } from "../types";
export function SettingsPage() {
  const { session, logout } = useAuth();
  const { api, version } = useData();
  const { admin } = usePermissions();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [audit, setAudit] = useState<AuditRecord[]>([]);
  const [page, setPage] = useState(0);
  useEffect(() => {
    let alive = true;
    if (admin)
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
  }, [api, admin, page, version]);
  async function change(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    setNotice("");
    try {
      if (password !== confirm)
        throw new Error("La confirmación de contraseña no coincide.");
      await api.changePassword(current, password);
      setCurrent("");
      setPassword("");
      setConfirm("");
      setNotice("Contraseña actualizada.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}
      <Panel title="Datos de tu sesión">
        <dl className="details">
          <dt>Nombre</dt>
          <dd>{session?.user.full_name}</dd>
          <dt>Correo</dt>
          <dd>{session?.email}</dd>
          <dt>Rol</dt>
          <dd>{session?.role}</dd>
        </dl>
        <button className="secondary" onClick={logout}>
          Cerrar sesión
        </button>
      </Panel>
      <Panel title="Cambiar contraseña">
        <form className="form-grid" onSubmit={change}>
          <label>
            Contraseña actual
            <input
              type="password"
              required
              autoComplete="current-password"
              value={current}
              onChange={(e) => setCurrent(e.target.value)}
            />
          </label>
          <label>
            Nueva contraseña
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
            />
          </label>
          <label>
            Confirmar nueva contraseña
            <input
              type="password"
              required
              minLength={8}
              autoComplete="new-password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
            />
          </label>
          <div className="form-actions wide">
            <button className="primary" disabled={busy}>
              Actualizar contraseña
            </button>
          </div>
        </form>
      </Panel>
      {admin && (
        <>
          <UserAdmin />
          <CatalogAdmin />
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
                        <td>
                          {new Date(a.created_at).toLocaleString("es-MX")}
                        </td>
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
      )}
    </>
  );
}
