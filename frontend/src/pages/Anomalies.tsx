
import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Activity,
  CheckCircle2,
  Clock3,
  Search,
  TrendingUp,
  ArrowUpRight,
  ArrowDownRight,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from "recharts";
import "./Anomalies.css";

const anomalyData = [
  { time: "09:00", detected: 3 },
  { time: "10:00", detected: 5 },
  { time: "11:00", detected: 2 },
  { time: "12:00", detected: 7 },
  { time: "13:00", detected: 4 },
  { time: "14:00", detected: 8 },
  { time: "15:00", detected: 5 },
  { time: "16:00", detected: 9 },
  { time: "17:00", detected: 4 },
];

const initialIncidents = [
  {
    id: "INC-1024",
    title: "High response time",
    service: "Order Service",
    endpoint: "/api/v1/orders",
    severity: "High",
    detected: "12:04 PM",
    status: "Open",
  },
  {
    id: "INC-1023",
    title: "Unusual error rate",
    service: "Payment Service",
    endpoint: "/api/v1/payments",
    severity: "Critical",
    detected: "11:48 AM",
    status: "Investigating",
  },
  {
    id: "INC-1022",
    title: "Traffic spike detected",
    service: "User Service",
    endpoint: "/api/v1/users",
    severity: "Medium",
    detected: "11:25 AM",
    status: "Open",
  },
  {
    id: "INC-1021",
    title: "Increased latency",
    service: "Auth Service",
    endpoint: "/api/v1/auth/login",
    severity: "Low",
    detected: "10:52 AM",
    status: "Resolved",
  },
  {
    id: "INC-1020",
    title: "Request failure spike",
    service: "Product Service",
    endpoint: "/api/v1/products",
    severity: "High",
    detected: "10:20 AM",
    status: "Investigating",
  },
];

function Anomalies() {
  const [incidents, setIncidents] = useState(initialIncidents);
  const [filter, setFilter] = useState("All");
  const [search, setSearch] = useState("");

  const filteredIncidents = useMemo(() => {
    return incidents.filter((incident) => {
      const matchesFilter =
        filter === "All" ||
        incident.status === filter ||
        incident.severity === filter;

      const matchesSearch =
        incident.title.toLowerCase().includes(search.toLowerCase()) ||
        incident.service.toLowerCase().includes(search.toLowerCase()) ||
        incident.id.toLowerCase().includes(search.toLowerCase());

      return matchesFilter && matchesSearch;
    });
  }, [incidents, filter, search]);

  const resolveIncident = (id: string) => {
    setIncidents((previous) =>
      previous.map((incident) =>
        incident.id === id
          ? { ...incident, status: "Resolved" }
          : incident
      )
    );
  };

  const openCount = incidents.filter(
    (item) => item.status === "Open"
  ).length;

  const investigatingCount = incidents.filter(
    (item) => item.status === "Investigating"
  ).length;

  const resolvedCount = incidents.filter(
    (item) => item.status === "Resolved"
  ).length;

  return (
    <div className="anomalies-page">

      {/* Header */}
      <div className="anomalies-header">
        <div>
          <h1>Anomaly Detection</h1>
          <p>Identify unusual API behavior and investigate service incidents.</p>
        </div>

        <div className="anomaly-live">
          <span className="anomaly-dot"></span>
          Detection Active
        </div>
      </div>

      {/* Summary Cards */}
      <div className="anomaly-stats">

        <div className="anomaly-stat-card">
          <div className="anomaly-stat-top">
            <span>Total Incidents</span>
            <Activity size={19} />
          </div>
          <h2>{incidents.length}</h2>
          <span className="anomaly-stat-note">Recorded incidents</span>
        </div>

        <div className="anomaly-stat-card">
          <div className="anomaly-stat-top">
            <span>Open Incidents</span>
            <AlertTriangle size={19} />
          </div>
          <h2>{openCount}</h2>
          <span className="anomaly-stat-note">Require attention</span>
        </div>

        <div className="anomaly-stat-card">
          <div className="anomaly-stat-top">
            <span>Investigating</span>
            <Clock3 size={19} />
          </div>
          <h2>{investigatingCount}</h2>
          <span className="anomaly-stat-note">Under investigation</span>
        </div>

        <div className="anomaly-stat-card">
          <div className="anomaly-stat-top">
            <span>Resolved</span>
            <CheckCircle2 size={19} />
          </div>
          <h2>{resolvedCount}</h2>
          <span className="anomaly-stat-note">Successfully resolved</span>
        </div>

      </div>

      {/* Trend Chart */}
      <div className="anomaly-chart-panel">
        <div className="anomaly-panel-heading">
          <div>
            <h3>Incident Detection Trend</h3>
            <p>Number of detected anomalies over time.</p>
          </div>

          <span className="anomaly-chart-label">
            <TrendingUp size={15} /> Last 9 hours
          </span>
        </div>

        <div className="anomaly-chart">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={anomalyData}>
              <CartesianGrid stroke="#edf0f2" vertical={false} />
              <XAxis
                dataKey="time"
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#84909b" }}
              />
              <YAxis
                allowDecimals={false}
                axisLine={false}
                tickLine={false}
                tick={{ fontSize: 11, fill: "#84909b" }}
              />
              <Tooltip />
              <Bar
                dataKey="detected"
                name="Incidents"
                fill="#29966b"
                radius={[4, 4, 0, 0]}
              />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>

      {/* Incident Table */}
      <div className="anomaly-table-panel">

        <div className="anomaly-panel-heading">
          <div>
            <h3>Detected Incidents</h3>
            <p>Review and manage detected anomalies.</p>
          </div>
          <span className="anomaly-total">
            {filteredIncidents.length} incidents
          </span>
        </div>

        <div className="anomaly-toolbar">
          <div className="anomaly-search">
            <Search size={16} />
            <input
              placeholder="Search incidents or services..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>

          <select
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          >
            <option value="All">All incidents</option>
            <option value="Open">Open</option>
            <option value="Investigating">Investigating</option>
            <option value="Resolved">Resolved</option>
            <option value="Critical">Critical severity</option>
            <option value="High">High severity</option>
            <option value="Medium">Medium severity</option>
            <option value="Low">Low severity</option>
          </select>
        </div>

        <div className="anomaly-table-scroll">
          <table className="anomaly-table">
            <thead>
              <tr>
                <th>Incident</th>
                <th>Service</th>
                <th>Endpoint</th>
                <th>Severity</th>
                <th>Detected</th>
                <th>Status</th>
                <th>Action</th>
              </tr>
            </thead>

            <tbody>
              {filteredIncidents.map((incident) => (
                <tr key={incident.id}>
                  <td>
                    <div className="incident-title">
                      <strong>{incident.title}</strong>
                      <span>{incident.id}</span>
                    </div>
                  </td>

                  <td>{incident.service}</td>
                  <td className="anomaly-endpoint">{incident.endpoint}</td>

                  <td>
                    <span className={`severity-badge ${incident.severity.toLowerCase()}`}>
                      {incident.severity}
                    </span>
                  </td>

                  <td>{incident.detected}</td>

                  <td>
                    <span className={`incident-status ${incident.status.toLowerCase()}`}>
                      {incident.status}
                    </span>
                  </td>

                  <td>
                    {incident.status !== "Resolved" ? (
                      <button
                        className="resolve-button"
                        onClick={() => resolveIncident(incident.id)}
                      >
                        Resolve
                      </button>
                    ) : (
                      <span className="resolved-label">
                        <CheckCircle2 size={14} /> Done
                      </span>
                    )}
                  </td>
                </tr>
              ))}

              {filteredIncidents.length === 0 && (
                <tr>
                  <td colSpan={7} className="anomaly-empty">
                    No matching incidents found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="anomaly-footer">
          Showing {filteredIncidents.length} of {incidents.length} incidents
        </div>

      </div>

      {/* Detection Information */}
      <div className="anomaly-info">
        <div className="anomaly-info-icon">
          <Activity size={19} />
        </div>
        <div>
          <strong>Detection system</strong>
          <p>
            Incident data shown here is illustrative. Connect the ML
            anomaly detection service to receive real-time predictions.
          </p>
        </div>
      </div>

    </div>
  );
}

export default Anomalies;
