import { API_BASE } from "../config";
export class ApiError extends Error {
  constructor(
    public status: number,
    message: string,
    public detail?: unknown,
  ) {
    super(message);
    this.name = "ApiError";
  }
}
function errorMessage(detail: unknown): string {
  if (typeof detail === "string") return detail;
  if (Array.isArray(detail))
    return detail
      .map((item) => {
        const e = item as { loc?: (string | number)[]; msg?: string };
        return `${e.loc?.filter((x) => x !== "body").join(".") || "Campo"}: ${e.msg || "valor inválido"}`;
      })
      .join(" · ");
  if (detail && typeof detail === "object" && "errores" in detail) {
    const e = detail as {
      mensaje?: string;
      errores: { campo: string; problema: string }[];
    };
    return `${e.mensaje || "Entrada inválida"} ${e.errores.map((x) => `${x.campo}: ${x.problema}`).join(" · ")}`;
  }
  return "No se pudo completar la solicitud.";
}
async function http(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<Response> {
  const headers = new Headers(options.headers);
  if (token) headers.set("Authorization", `Bearer ${token}`);
  if (options.body && !(options.body instanceof FormData))
    headers.set("Content-Type", "application/json");
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), 30000);
  try {
    const response = await fetch(`${API_BASE}/api${path}`, {
      ...options,
      headers,
      signal: options.signal || controller.signal,
    });
    if (!response.ok) {
      if (response.status === 401 && token && path !== "/auth/change-password")
        window.dispatchEvent(new Event("sipde:unauthorized"));
      let detail: unknown;
      try {
        const data = await response.json();
        detail = data.detail ?? data;
      } catch {
        detail = `El servidor respondió HTTP ${response.status}.`;
      }
      throw new ApiError(response.status, errorMessage(detail), detail);
    }
    return response;
  } catch (error) {
    if (error instanceof ApiError) throw error;
    if (error instanceof DOMException && error.name === "AbortError")
      throw new Error(
        "La solicitud se canceló o superó los 30 segundos. Intenta de nuevo.",
      );
    throw new Error(
      "No se pudo conectar con la API. Revisa el backend, la URL y CORS.",
    );
  } finally {
    window.clearTimeout(timer);
  }
}
export async function requestPage<T>(path: string, token: string) {
  const response = await http(path, token);
  const items = (await response.json()) as T[];
  const count = response.headers.get("X-Total-Count");
  return { items, total: count === null ? null : Number(count) };
}
export async function request<T>(
  path: string,
  token: string,
  options: RequestInit = {},
): Promise<T> {
  const response = await http(path, token, options);
  if (response.status === 204) return undefined as T;
  try {
    return (await response.json()) as T;
  } catch {
    throw new ApiError(
      response.status,
      "La respuesta no es JSON. Revisa la dirección de la API.",
    );
  }
}
export async function requestFile(path: string, token: string) {
  const response = await http(path, token);
  return response.blob();
}
export const messageOf = (error: unknown) =>
  error instanceof Error ? error.message : "Ocurrió un error inesperado.";
