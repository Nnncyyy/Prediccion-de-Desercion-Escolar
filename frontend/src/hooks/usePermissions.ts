import { useAuth } from "../context/AuthContext";
export function usePermissions() {
  const { session } = useAuth();
  const role = session?.role;
  return {
    admin: role === "admin",
    canCapture: role === "admin" || role === "operador",
    canPredict: role === "admin" || role === "tutor",
    canReport: role === "admin" || role === "tutor",
  };
}
