import type {
  AlertsResponse,
  DevContext,
  EndpointsResponse,
  SourceType,
  SummaryResponse,
  Window,
} from "../types/api";

const BASE_URL =
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  "http://localhost:8000";

function query(params: Record<string, string | number | undefined>) {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) search.set(key, String(value));
  }
  return search.toString();
}

async function getJSON<T>(path: string): Promise<T> {
  const response = await fetch(`${BASE_URL}${path}`);
  if (!response.ok) {
    let detail: string;
    try {
      const body = await response.json();
      detail =
        typeof body?.detail === "string"
          ? body.detail
          : JSON.stringify(body?.detail ?? body);
    } catch {
      detail = await response.text();
    }
    throw new Error(`HTTP ${response.status} ${path}: ${detail.slice(0, 200)}`);
  }
  return (await response.json()) as T;
}

export const api = {
  baseUrl: BASE_URL,
  health: () => getJSON<{ status: string }>("/health"),
  devContext: () => getJSON<DevContext>("/api/v1/dev/context"),
  summary: (window: Window, projectId: string, sourceType?: SourceType) =>
    getJSON<SummaryResponse>(
      `/api/v1/summary?${query({ window, project_id: projectId, source_type: sourceType })}`,
    ),
  endpoints: (
    window: Window,
    projectId: string,
    limit = 20,
    sourceType?: SourceType,
  ) =>
    getJSON<EndpointsResponse>(
      `/api/v1/endpoints?${query({ window, limit, project_id: projectId, source_type: sourceType })}`,
    ),
  alerts: (
    window: Window,
    projectId: string,
    limit = 50,
    sourceType?: SourceType,
  ) =>
    getJSON<AlertsResponse>(
      `/api/v1/alerts?${query({ window, limit, project_id: projectId, source_type: sourceType })}`,
    ),
};
