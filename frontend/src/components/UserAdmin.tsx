import { useEffect, useState, type FormEvent } from "react";
import { useAuth } from "../context/AuthContext";
import { useData } from "../context/DataContext";
import { messageOf } from "../api/client";
import { Empty, Loading, Notice, Panel } from "./UI";
import type { Role, User } from "../types";
export function UserAdmin() {
  const { api, refresh } = useData();
  const { session } = useAuth();
  const [users, setUsers] = useState<User[]>([]);
  const [reload, setReload] = useState(0);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<Role>("operador");
  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .users()
      .then((d) => {
        if (alive) setUsers(d);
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
  }, [api, reload]);
  async function submit(e: FormEvent) {
    e.preventDefault();
    setError("");
    setNotice("");
    setBusy(true);
    try {
      if (name.trim().length < 2)
        throw new Error("Escribe el nombre completo.");
      await api.createUser({
        email: email.trim(),
        full_name: name.trim(),
        password,
        role,
      });
      setName("");
      setEmail("");
      setPassword("");
      setReload((x) => x + 1);
      setNotice("Usuario creado.");
      await refresh();
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  async function update(
    id: number,
    body: Partial<Pick<User, "active" | "role">>,
  ) {
    setError("");
    setNotice("");
    setBusy(true);
    try {
      await api.updateUser(id, body);
      setReload((x) => x + 1);
      await refresh();
      setNotice("Usuario actualizado.");
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <Panel title="Usuarios y roles">
      {error && <Notice kind="error">{error}</Notice>}
      {notice && <Notice kind="success">{notice}</Notice>}
      <form className="form-grid" onSubmit={submit}>
        <label>
          Nombre del usuario
          <input
            required
            minLength={2}
            maxLength={160}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        <label>
          Correo del usuario
          <input
            type="email"
            required
            maxLength={160}
            value={email}
            onChange={(e) => setEmail(e.target.value)}
          />
        </label>
        <label>
          Rol del usuario
          <select
            value={role}
            onChange={(e) => setRole(e.target.value as Role)}
          >
            <option value="operador">Operador</option>
            <option value="tutor">Tutor</option>
            <option value="admin">Administrador</option>
          </select>
        </label>
        <label>
          Contraseña inicial
          <input
            type="password"
            autoComplete="new-password"
            required
            minLength={8}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        <button className="primary" disabled={busy}>
          Crear usuario
        </button>
      </form>
      {loading ? (
        <Loading />
      ) : users.length ? (
        <div className="table-scroll">
          <table>
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Correo</th>
                <th>Rol</th>
                <th>Estado</th>
                <th>Acción</th>
              </tr>
            </thead>
            <tbody>
              {users.map((u) => (
                <tr key={u.id}>
                  <td>{u.full_name}</td>
                  <td>{u.email}</td>
                  <td>
                    <select
                      aria-label={`Rol de ${u.email}`}
                      disabled={busy || u.id === session?.user.id}
                      value={u.role}
                      onChange={(e) =>
                        void update(u.id, { role: e.target.value as Role })
                      }
                    >
                      <option value="admin">Administrador</option>
                      <option value="tutor">Tutor</option>
                      <option value="operador">Operador</option>
                    </select>
                  </td>
                  <td>{u.active ? "Activo" : "Inactivo"}</td>
                  <td>
                    <button
                      className="text-button"
                      disabled={busy || u.id === session?.user.id}
                      onClick={() => void update(u.id, { active: !u.active })}
                    >
                      {u.active ? "Desactivar cuenta" : "Activar cuenta"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : (
        <Empty>No hay usuarios.</Empty>
      )}
    </Panel>
  );
}
