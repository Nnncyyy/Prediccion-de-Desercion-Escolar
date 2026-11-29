import { useState, type FormEvent } from "react";
import { ArrowRight, ShieldCheck } from "lucide-react";
import { useAuth } from "../context/AuthContext";
import { messageOf } from "../api/client";
import { Notice } from "../components/UI";
export function LoginPage() {
  const { login, reason } = useAuth();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  async function submit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError("");
    try {
      await login(email, password);
    } catch (e) {
      setError(messageOf(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <main className="login-layout">
      <section className="login-story">
        <div className="brand">
          <div className="logo">S</div>
          <strong>SIPDE</strong>
        </div>
        <p className="eyebrow">INTELIGENCIA ACADÉMICA</p>
        <h1>
          Cada trayectoria
          <br />
          merece seguimiento.
        </h1>
        <p>
          Organiza expedientes, identifica señales académicas y consulta
          evaluaciones desde un mismo lugar.
        </p>
        <div className="login-seal">
          <ShieldCheck />
          <span>Información para decisiones acompañadas.</span>
        </div>
      </section>
      <section className="login-form">
        <div className="login-card">
          <p className="eyebrow">BIENVENIDO A TU ESPACIO</p>
          <h2>Iniciar sesión</h2>
          <p>Ingresa con la cuenta configurada para tu equipo.</p>
          {reason && <Notice>{reason}</Notice>}
          {error && <Notice kind="error">{error}</Notice>}
          <form onSubmit={submit} className="stack">
            <label>
              Correo electrónico
              <input
                type="email"
                autoComplete="username"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </label>
            <label>
              Contraseña
              <input
                type="password"
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </label>
            <button className="primary" disabled={busy}>
              {busy ? "Ingresando…" : "Entrar a SIPDE"}
              <ArrowRight size={17} />
            </button>
          </form>
          <small>Las credenciales se administran en el backend.</small>
        </div>
      </section>
    </main>
  );
}
