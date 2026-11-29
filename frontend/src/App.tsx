import { useState } from "react";
import { AuthProvider, useAuth } from "./context/AuthContext";
import { DataProvider, useData } from "./context/DataContext";
import { Layout } from "./components/Layout";
import { Loading, Notice } from "./components/UI";
import { LoginPage } from "./pages/LoginPage";
import { DashboardPage } from "./pages/DashboardPage";
import { StudentsPage } from "./pages/StudentsPage";
import { AcademicsPage } from "./pages/AcademicsPage";
import { PredictionPage } from "./pages/PredictionPage";
import { ReportsPage } from "./pages/ReportsPage";
import { SettingsPage } from "./pages/SettingsPage";
import type { Section } from "./types";
function Workspace() {
  const [section, setSection] = useState<Section>("dashboard");
  const [selected, setSelected] = useState(0);
  const { loading, error, refresh, version } = useData();
  const openStudent = (id: number) => {
    setSelected(id);
    setSection("academics");
  };
  return (
    <Layout section={section} onNavigate={setSection}>
      {error && (
        <Notice kind="error">
          {error}{" "}
          <button onClick={() => void refresh().catch(() => undefined)}>
            Reintentar
          </button>
        </Notice>
      )}
      {loading && version === 0 ? (
        <Loading />
      ) : error ? null : (
        <>
          {section === "dashboard" && (
            <DashboardPage openStudent={openStudent} onNavigate={setSection} />
          )}
          {section === "students" && <StudentsPage openStudent={openStudent} />}
          {section === "academics" && (
            <AcademicsPage selected={selected} setSelected={setSelected} />
          )}
          {section === "prediction" && (
            <PredictionPage selected={selected} setSelected={setSelected} />
          )}
          {section === "reports" && <ReportsPage />}
          {section === "settings" && <SettingsPage />}
        </>
      )}
    </Layout>
  );
}
function SessionGate() {
  const { session } = useAuth();
  return session ? (
    <DataProvider key={session.token}>
      <Workspace />
    </DataProvider>
  ) : (
    <LoginPage />
  );
}
export default function App() {
  return (
    <AuthProvider>
      <SessionGate />
    </AuthProvider>
  );
}
