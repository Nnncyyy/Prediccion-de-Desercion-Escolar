import { useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { messageOf } from "../api/client";
import { Panel, Notice } from "../components/UI";
export function SettingsPage() {
  const { session, logout } = useAuth();
  const { api } = useData();
  const [current, setCurrent] = useState("");
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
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
    </>
  );
}
