export type Window = "15m" | "60m" | "24h";
export type SourceType = "nginx" | "browser_sandbox";

export interface SummaryResponse {
  window: Window;
  generated_at: string;
  total_requests: number;
  error_count: number;
  error_rate_pct: number;
  avg_latency_ms: number;
  p95_latency_ms: number;
  estimated_cost: number;
  cost_unit: string;
  alerts_count: number;
}

export interface EndpointItem {
  route_template: string;
  method: string;
  request_count: number;
  error_rate_pct: number;
  avg_latency_ms: number;
  p95_latency_ms: number;
  estimated_cost: number;
  cost_unit: string;
}

export interface EndpointsResponse {
  window: Window;
  items: EndpointItem[];
}

export interface AlertItem {
  id: string;
  type: string;
  severity: "HIGH" | "MEDIUM" | "LOW" | string;
  method: string;
  route_template: string;
  title: string;
  message: string;
  recommendation: string;
  generated_at: string;
}

export interface AlertsResponse {
  window: Window;
  items: AlertItem[];
}

export interface DevContext {
  project_id: string;
  integration_id: string;
}
