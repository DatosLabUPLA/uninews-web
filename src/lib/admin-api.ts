import { API_BASE } from "./api";

// El panel solo consulta y pausa/activa fuentes: universidades, fuentes y noticias vienen del recolector.
export type University = { id: number; name: string };
export type SourceConfig = {
  id: number; university_id: number; university_name: string; start_url: string;
  revision: number; validated_revision: number | null; enabled: boolean; auto_publish: boolean;
};
export type CollectorStatusView = { stale: boolean; last_seen_at?: string; llm_status?: string; queue_size?: number; oldest_pending_at?: string | null };

function url(path: string) { return API_BASE ? `${API_BASE}${path}` : path; }

export async function adminRequest<T>(path: string, token: string, init: RequestInit = {}): Promise<T> {
  const response = await fetch(url(path), {
    ...init,
    headers: { "Content-Type": "application/json", ...init.headers, Authorization: `Bearer ${token}` },
  });
  if (!response.ok) {
    const error = await response.json().catch(() => ({ detail: "Error de conexión" }));
    throw new Error(typeof error.detail === "string" ? error.detail : "Revisa los datos ingresados");
  }
  return response.status === 204 ? undefined as T : response.json() as Promise<T>;
}

export const listUniversities = (token: string) => adminRequest<University[]>("/api/admin/universities", token);
export const listSources = (token: string) => adminRequest<SourceConfig[]>("/api/admin/sources", token);
export const collectorStatus = (token: string) => adminRequest<CollectorStatusView>("/api/admin/collector/status", token);
export const patchSource = (id: number, change: { enabled: boolean } | { auto_publish: boolean }, expectedRevision: number, token: string) =>
  adminRequest<SourceConfig>(`/api/admin/sources/${id}`, token, { method: "PATCH", body: JSON.stringify({ ...change, expected_revision: expectedRevision }) });
