import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { createApi, type Api } from "../api/services";
import { messageOf } from "../api/client";
import { useAuth } from "./AuthContext";
import type { Catalog, Student, Subject } from "../types";
type DataValue = {
  api: Api;
  students: Student[];
  subjects: Subject[];
  careers: Catalog[];
  periods: Catalog[];
  loading: boolean;
  error: string;
  refresh: () => Promise<void>;
  version: number;
};
const DataContext = createContext<DataValue | null>(null);
export function DataProvider({ children }: { children: ReactNode }) {
  const { session } = useAuth();
  const api = useMemo(() => createApi(session?.token || ""), [session?.token]);
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [careers, setCareers] = useState<Catalog[]>([]);
  const [periods, setPeriods] = useState<Catalog[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [version, setVersion] = useState(0);
  const refresh = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const [a, b, c, d] = await Promise.all([
        api.allStudents(),
        api.subjects(),
        api.careers(),
        api.periods(),
      ]);
      setStudents(a);
      setSubjects(b);
      setCareers(c);
      setPeriods(d);
      setVersion((v) => v + 1);
    } catch (e) {
      setError(messageOf(e));
      throw e;
    } finally {
      setLoading(false);
    }
  }, [api]);
  useEffect(() => {
    void refresh().catch(() => undefined);
  }, [refresh]);
  return (
    <DataContext.Provider
      value={{
        api,
        students,
        subjects,
        careers,
        periods,
        loading,
        error,
        refresh,
        version,
      }}
    >
      {children}
    </DataContext.Provider>
  );
}
export function useData() {
  const value = useContext(DataContext);
  if (!value) throw new Error("Falta DataProvider");
  return value;
}
