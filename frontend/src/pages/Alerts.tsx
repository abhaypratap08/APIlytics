import { useEffect, useState } from "react";
import { api } from "../api/client";
import { useProject } from "../hooks/useProject";
import type { AlertItem, Window } from "../types/api";
import "./Alerts.css";

type Status = "Active" | "Acknowledged" | "Resolved";
const KEY = "apilytics:alert-status";

const sample: AlertItem[] = [
  ["HIGH", "GET", "/api/users", "Elevated 5xx error rate"],
  ["MEDIUM", "POST", "/api/orders", "p95 latency regression"],
  ["LOW", "GET", "/api/products", "Request volume is above baseline"],
].map(([severity, method, route_template, title]) => ({
  id: `sample:${route_template}`, type: "SAMPLE", severity, method, route_template, title,
  message: "Illustrative sample alert.", recommendation: "Inspect logs and recent deploys.",
  generated_at: new Date().toISOString(),
}));

function loadStatuses(): Record<string, Status> {
  try { return JSON.parse(localStorage.getItem(KEY) ?? "{}") ?? {}; } catch { return {}; }
}

function Alerts() {
  const { projectId, error: projectError } = useProject();
  const [win, setWin] = useState<Window>("60m");
  const [result, setResult] = useState<{ key: string; items: AlertItem[]; error?: string }>();
  const [reload, setReload] = useState(0);
  const [demo, setDemo] = useState(false);
  const [search, setSearch] = useState("");
  const [severity, setSeverity] = useState("All");
  const [status, setStatus] = useState("All");
  const [selected, setSelected] = useState<string | null>(null);
  const [statuses, setStatuses] = useState(loadStatuses);
  const key = `${projectId}:${win}:${reload}`;

  useEffect(() => {
    if (!projectId || demo) return;
    let cancelled = false;
    api.alerts(win, projectId)
      .then((r) => { if (!cancelled) setResult({ key, items: r.items }); })
      .catch((e: Error) => { if (!cancelled) setResult({ key, items: [], error: e.message }); });
    return () => { cancelled = true; };
  }, [projectId, win, demo, key]);

  const error = demo ? null : projectError ?? (result?.key === key ? result.error : null);
  const loading = !demo && !error && result?.key !== key;
  const items = demo ? sample : loading || error ? [] : result?.items ?? [];
  const statusOf = (id: string): Status => statuses[id] ?? "Active";

  const update = (id: string, next: Status) => {
    const all = { ...statuses, [id]: next };
    setStatuses(all);
    try { localStorage.setItem(KEY, JSON.stringify(all)); } catch { /* storage unavailable */ }
  };

  const query = search.trim().toLowerCase();
  const rows = items.filter((a) =>
    (severity === "All" || a.severity === severity) &&
    (status === "All" || statusOf(a.id) === status) &&
    `${a.title} ${a.method} ${a.route_template} ${a.message}`.toLowerCase().includes(query));
  const detail = rows.find((a) => a.id === selected);

  const cards = [
    ["Total alerts", items.length],
    ["Active", items.filter((a) => statusOf(a.id) === "Active").length],
    ["High severity", items.filter((a) => a.severity === "HIGH").length],
    ["Resolved", items.filter((a) => statusOf(a.id) === "Resolved").length],
  ] as const;

  return (
    <>
      <header className="topbar">
        <div>
          <p className="breadcrumb">Workspace / Alerts</p>
          <h2>Alerts</h2>
        </div>
        <div className="topbar-actions">
          <select className="date-button" aria-label="Time window" value={win} disabled={demo}
            onChange={(e) => setWin(e.target.value as Window)}>
            <option value="15m">Last 15 minutes</option>
            <option value="60m">Last 60 minutes</option>
            <option value="24h">Last 24 hours</option>
          </select>
          <button className="date-button" disabled={demo} onClick={() => setReload(reload + 1)}>Refresh</button>
        </div>
      </header>

      {demo && <p className="notice">Showing sample data. <button className="view-button" onClick={() => setDemo(false)}>Return to live data</button></p>}
      {error && <p className="notice negative" role="alert">Couldn’t load alerts: {error} <button className="view-button" onClick={() => setDemo(true)}>Show sample data</button></p>}

      <section className="stats-grid alerts-stats">
        {cards.map(([label, value]) => (
          <div className="stat-card" key={label}>
            <div className="stat-top">{label}</div>
            <h2>{loading || error ? "–" : value}</h2>
          </div>
        ))}
      </section>

      <section className="panel">
        <div className="filters">
          <input aria-label="Search alerts" placeholder="Search alerts or endpoints" value={search} onChange={(e) => setSearch(e.target.value)} />
          <select aria-label="Severity" value={severity} onChange={(e) => setSeverity(e.target.value)}>
            <option value="All">All severities</option>
            <option value="HIGH">High</option><option value="MEDIUM">Medium</option><option value="LOW">Low</option>
          </select>
          <select aria-label="Status" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="All">All statuses</option>
            <option>Active</option><option>Acknowledged</option><option>Resolved</option>
          </select>
        </div>

        {loading ? <p>Loading alerts…</p> : rows.length === 0 ? (
          <p>{error ? "No data." : items.length ? "No alerts match these filters." : "No alerts in this time window."}</p>
        ) : (
          <div className="table-wrapper">
            <table>
              <thead><tr><th>Alert</th><th>Endpoint</th><th>Severity</th><th>Status</th><th>Detected</th><th>Actions</th></tr></thead>
              <tbody>
                {rows.map((a) => (
                  <tr key={a.id}>
                    <td><button className="view-button" aria-expanded={selected === a.id} onClick={() => setSelected(selected === a.id ? null : a.id)}>{a.title}</button></td>
                    <td className="endpoint">{a.method} {a.route_template}</td>
                    <td><span className={`severity ${a.severity.toLowerCase()}`}>{a.severity}</span></td>
                    <td>{statusOf(a.id)}</td>
                    <td>{new Date(a.generated_at).toLocaleString()}</td>
                    <td>
                      {statusOf(a.id) === "Active" && <button className="view-button" onClick={() => update(a.id, "Acknowledged")}>Acknowledge</button>}
                      {statusOf(a.id) !== "Resolved"
                        ? <button className="view-button" onClick={() => update(a.id, "Resolved")}>Resolve</button>
                        : <button className="view-button" onClick={() => update(a.id, "Active")}>Reopen</button>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {detail && (
        <section className="panel alert-detail">
          <h3>{detail.title}</h3>
          <p className="endpoint">{detail.method} {detail.route_template}</p>
          <p>{detail.message}</p>
          <p><strong>Recommendation:</strong> {detail.recommendation}</p>
        </section>
      )}
      <p className="footer">Acknowledge and resolve are saved in this browser only.</p>
    </>
  );
}

export default Alerts;
