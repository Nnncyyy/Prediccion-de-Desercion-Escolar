import {
  createContext,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from "react";
import { request } from "../api/client";
import type { Role, Session } from "../types";

const KEY = "sipde_session_v3";
type AuthValue = {
  session: Session | null;
  reason: string;
  login: (email: string, password: string) => Promise<void>;
  logout: () => void;
};
const AuthContext = createContext<AuthValue | null>(null);
function readSession(): Session | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(KEY) || "null");
    return value &&
      typeof value.token === "string" &&
      typeof value.role === "string" &&
      typeof value.email === "string" &&
      ["admin", "tutor", "operador"].includes(value.role) &&
      value.user &&
      typeof value.user.id === "number"
      ? value
      : null;
  } catch {
    return null;
  }
}
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(readSession);
  const [reason, setReason] = useState("");
  function logout() {
    sessionStorage.removeItem(KEY);
    setSession(null);
    setReason("");
  }
  useEffect(() => {
    const expired = () => {
      sessionStorage.removeItem(KEY);
      setSession(null);
      setReason("Tu sesión venció. Inicia sesión nuevamente.");
    };
    window.addEventListener("sipde:unauthorized", expired);
    return () => window.removeEventListener("sipde:unauthorized", expired);
  }, []);
  async function login(email: string, password: string) {
    const result = await request<{
      access_token: string;
      role: Role;
      user: Session["user"];
    }>("/auth/login", "", {
      method: "POST",
      body: JSON.stringify({ email: email.trim(), password }),
    });
    if (
      !result.access_token ||
      !result.user ||
      !["admin", "tutor", "operador"].includes(result.role)
    )
      throw new Error("La respuesta de inicio de sesión está incompleta.");
    const next = {
      token: result.access_token,
      role: result.role,
      email: email.trim(),
      user: result.user,
    };
    sessionStorage.setItem(KEY, JSON.stringify(next));
    setSession(next);
    setReason("");
  }
  return (
    <AuthContext.Provider value={{ session, reason, login, logout }}>
      {children}
    </AuthContext.Provider>
  );
}
export function useAuth() {
  const value = useContext(AuthContext);
  if (!value) throw new Error("Falta AuthProvider");
  return value;
}
