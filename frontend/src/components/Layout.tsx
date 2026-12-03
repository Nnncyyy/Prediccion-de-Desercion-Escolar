import {
  BookOpen,
  BrainCircuit,
  ChartNoAxesCombined,
  GraduationCap,
  LayoutDashboard,
  LogOut,
  Settings,
  ShieldCheck,
  Menu,
  X,
} from "lucide-react";
import { useState, type ReactNode } from "react";
import type { Section } from "../types";
import { usePermissions } from "../hooks/usePermissions";
import { useAuth } from "../context/AuthContext";
const nav = [
  { id: "dashboard", label: "Panel principal", Icon: LayoutDashboard },
  { id: "students", label: "Estudiantes", Icon: GraduationCap },
  { id: "academics", label: "Historial académico", Icon: BookOpen },
  { id: "prediction", label: "Predicción y alertas", Icon: BrainCircuit },
  { id: "reports", label: "Reportes", Icon: ChartNoAxesCombined },
  { id: "admin", label: "Administración", Icon: ShieldCheck },
  { id: "settings", label: "Mi sesión", Icon: Settings },
] as const;
export function Layout({
  section,
  onNavigate,
  children,
}: {
  section: Section;
  onNavigate: (section: Section) => void;
  children: ReactNode;
}) {
  const { session, logout } = useAuth();
  const permissions = usePermissions();
  const visibleNav = nav.filter(
    (x) =>
      (x.id !== "prediction" || permissions.canPredict) &&
      (x.id !== "reports" || permissions.canReport) &&
      (x.id !== "admin" || permissions.admin),
  );
  const [open, setOpen] = useState(false);
  return (
    <div className="shell">
      <a className="skip-link" href="#main-content">
        Ir al contenido
      </a>
      <aside className={`sidebar ${open ? "expanded" : ""}`}>
        <div className="brand">
          <div className="logo">S</div>
          <div>
            <strong>SIPDE</strong>
            <span>Seguimiento académico</span>
          </div>
          <button
            className="icon-button menu-toggle"
            aria-label={open ? "Cerrar menú" : "Abrir menú"}
            aria-expanded={open}
            onClick={() => setOpen(!open)}
          >
            {open ? <X /> : <Menu />}
          </button>
        </div>
        <div className="sidebar-nav">
          <p className="nav-label">ESPACIO DE TRABAJO</p>
          <nav aria-label="Navegación principal">
            {visibleNav.map(({ id, label, Icon }) => (
              <button
                key={id}
                aria-current={section === id ? "page" : undefined}
                className={section === id ? "active" : ""}
                onClick={() => {
                  onNavigate(id);
                  setOpen(false);
                }}
              >
                <Icon size={19} />
                {label}
              </button>
            ))}
          </nav>
        </div>
        <div className="session">
          <div className="avatar">
            {session?.email.slice(0, 2).toUpperCase()}
          </div>
          <div className="session-detail">
            <b>{session?.email}</b>
            <small>{session?.role}</small>
          </div>
          <button
            className="icon-button"
            onClick={logout}
            aria-label="Cerrar sesión"
          >
            <LogOut size={18} />
          </button>
        </div>
      </aside>
      <main id="main-content" className="content" tabIndex={-1}>
        <header className="page-header">
          <div>
            <p className="eyebrow">GESTIÓN Y MONITOREO ESTUDIANTIL</p>
            <h1>{visibleNav.find((x) => x.id === section)?.label}</h1>
          </div>
          <span className="environment">Prototipo académico</span>
        </header>
        {children}
        <footer>
          SIPDE · Resultados para apoyar el seguimiento académico.
        </footer>
      </main>
    </div>
  );
}
