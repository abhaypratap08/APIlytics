
import { useMemo, useState } from "react";
import {
  Activity,
  ArrowDownRight,
  ArrowUpRight,
  Clock3,
  Search,
  Server,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import "./ApiMonitoring.css";

const trafficData = [
  { time: "09:00", requests: 420 },
  { time: "10:00", requests: 560 },
  { time: "11:00", requests: 480 },
  { time: "12:00", requests: 720 },
  { time: "13:00", requests: 640 },
  { time: "14:00", requests: 850 },
  { time: "15:00", requests: 760 },
  { time: "16:00", requests: 980 },
  { time: "17:00", requests: 870 },
];

const latencyData = [
  { time: "09:00", latency: 112 },
  { time: "10:00", latency: 125 },
  { time: "11:00", latency: 118 },
  { time: "12:00", latency: 142 },
  { time: "13:00", latency: 130 },
  { time: "14:00", latency: 116 },
  { time: "15:00", latency: 128 },
  { time: "16:00", latency: 121 },
  { time: "17:00", latency: 124 },
];

const endpoints = [
  { name: "/api/v1/users", method: "GET", requests: "245,820", latency: "86 ms", errors: "0.12%", status: "Healthy" },
  { name: "/api/v1/auth/login", method: "POST", requests: "184,230", latency: "142 ms", errors: "0.35%", status: "Healthy" },
  { name: "/api/v1/products", method: "GET", requests: "156,410", latency: "118 ms", errors: "0.21%", status: "Healthy" },
  { name: "/api/v1/orders", method: "POST", requests: "98,540", latency: "245 ms", errors: "1.82%", status: "Degraded" },
  { name: "/api/v1/payments", method: "POST", requests: "76,320", latency: "164 ms", errors: "0.48%", status: "Healthy" },
];

const requests = [
  { id: "req_8f21a", method: "GET", endpoint: "/api/v1/users", status: 200, latency: "86 ms", time: "12:04:32" },
  { id: "req_8f21b", method: "POST", endpoint: "/api/v1/auth/login", status: 201, latency: "142 ms", time: "12:04:29" },
  { id: "req_8f21c", method: "POST", endpoint: "/api/v1/orders", status: 500, latency: "312 ms", time: "12:04:21" },
  { id: "req_8f21d", method: "GET", endpoint: "/api/v1/products", status: 200, latency: "118 ms", time: "12:04:18" },
  { id: "req_8f21e", method: "POST", endpoint: "/api/v1/payments", status: 201, latency: "164 ms", time: "12:04:12" },
  { id: "req_8f21f", method: "GET", endpoint: "/api/v1/users", status: 200, latency: "91 ms", time: "12:04:05" },
];

function ApiMonitoring() {
  const [range, setRange] = useState("24 Hours");
  const [statusFilter, setStatusFilter] = useState("All");
  const [search, setSearch] = useState("");

  const filteredRequests = useMemo(() => {
    return requests.filter((request) => {
      const matchesStatus =
        statusFilter === "All" ||
        (statusFilter === "Success" && request.status < 400) ||
        (statusFilter === "Errors" && request.status >= 400);

      const matchesSearch =
        request.endpoint.toLowerCase().includes(search.toLowerCase()) ||
        request.id.toLowerCase().includes(search.toLowerCase());

      return matchesStatus && matchesSearch;
    });
  }, [statusFilter, search]);

  return (
    <div className="api-monitoring">

      {/* Page Header */}
      <div className="monitoring-header">
        <div>
          <h1>API Monitoring</h1>
          <p>Monitor API traffic, performance and endpoint health.</p>
        </div>

        <div className="monitoring-live">
          <span className="live-dot"></span>
          Monitoring Active
        </div>
      </div>

      {/* KPI Cards */}
      <div className="monitoring-stats">

        <div className="monitoring-card">
          <div className="stat-top">
            <span>Total Requests</span>
            <Activity size={19} />
          </div>
          <h2>1.28M</h2>
          <div className="stat-change positive">
            <ArrowUpRight size={15} /> 12.4% <span>vs previous period</span>
          </div>
        </div>

        <div className="monitoring-card">
          <div className="stat-top">
            <span>Average Latency</span>
            <Clock3 size={19} />
          </div>
          <h2>124 ms</h2>
          <div className="stat-change positive">
            <ArrowDownRight size={15} /> 8.2% <span>vs previous period</span>
          </div>
        </div>

        <div className="monitoring-card">
          <div className="stat-top">
            <span>Error Rate</span>
            <AlertCircle size={19} />
          </div>
          <h2>0.42%</h2>
          <div className="stat-change positive">
            <ArrowDownRight size={15} /> 0.12% <span>vs previous period</span>
          </div>
        </div>

        <div className="monitoring-card">
          <div className="stat-top">
            <span>Uptime</span>
            <ShieldCheck size={19} />
          </div>
          <h2>99.98%</h2>
          <div className="stat-change positive">
            <Server size={14} /> All systems operational
          </div>
        </div>

      </div>

      {/* Chart Filters */}
      <div className="monitoring-section-heading">
        <div>
          <h2>Performance Overview</h2>
          <p>API activity and performance over time.</p>
        </div>

        <div className="range-selector">
          {["1 Hour", "24 Hours", "7 Days"].map((item) => (
            <button
              key={item}
              className={range === item ? "range-active" : ""}
              onClick={() => setRange(item)}
            >
              {item}
            </button>
          ))}
        </div>
      </div>

      {/* Charts */}
      <div className="monitoring-charts">

        <div className="monitoring-panel">
          <div className="panel-heading">
            <div>
              <h3>Request Volume</h3>
              <p>Requests per hour</p>
            </div>
            <span className="chart-value">1.28M</span>
          </div>

          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={trafficData}>
                <CartesianGrid stroke="#edf0f2" vertical={false} />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: "#84909b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#84909b" }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Bar dataKey="requests" fill="#26966b" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="monitoring-panel">
          <div className="panel-heading">
            <div>
              <h3>Response Time</h3>
              <p>Average latency in milliseconds</p>
            </div>
            <span className="chart-value">124 ms</span>
          </div>

          <div className="chart-container">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={latencyData}>
                <CartesianGrid stroke="#edf0f2" vertical={false} />
                <XAxis dataKey="time" tick={{ fontSize: 11, fill: "#84909b" }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: "#84909b" }} axisLine={false} tickLine={false} />
                <Tooltip />
                <Line
                  type="monotone"
                  dataKey="latency"
                  stroke="#26966b"
                  strokeWidth={2}
                  dot={false}
                  activeDot={{ r: 5 }}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

      </div>

      {/* Endpoint Performance */}
      <div className="monitoring-panel monitoring-table-panel">
        <div className="panel-heading">
          <div>
            <h3>Endpoint Performance</h3>
            <p>Performance breakdown by API endpoint.</p>
          </div>
          <span className="table-count">{endpoints.length} endpoints</span>
        </div>

        <div className="table-scroll">
          <table className="monitoring-table">
            <thead>
              <tr>
                <th>Endpoint</th>
                <th>Method</th>
                <th>Requests</th>
                <th>Avg. Latency</th>
                <th>Error Rate</th>
                <th>Status</th>
              </tr>
            </thead>
            <tbody>
              {endpoints.map((endpoint) => (
                <tr key={endpoint.name}>
                  <td className="endpoint-name">{endpoint.name}</td>
                  <td><span className={`method-badge ${endpoint.method.toLowerCase()}`}>{endpoint.method}</span></td>
                  <td>{endpoint.requests}</td>
                  <td>{endpoint.latency}</td>
                  <td>{endpoint.errors}</td>
                  <td>
                    <span className={`endpoint-status ${endpoint.status.toLowerCase()}`}>
                      {endpoint.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Recent Requests */}
      <div className="monitoring-panel monitoring-table-panel">
        <div className="panel-heading requests-heading">
          <div>
            <h3>Recent API Requests</h3>
            <p>Latest requests received by your API services.</p>
          </div>

          <div className="request-filters">
            <div className="request-search">
              <Search size={16} />
              <input
                type="text"
                placeholder="Search endpoint or ID..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
              />
            </div>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
            >
              <option value="All">All requests</option>
              <option value="Success">Success</option>
              <option value="Errors">Errors</option>
            </select>
          </div>
        </div>

        <div className="table-scroll">
          <table className="monitoring-table">
            <thead>
              <tr>
                <th>Request ID</th>
                <th>Method</th>
                <th>Endpoint</th>
                <th>Status Code</th>
                <th>Latency</th>
                <th>Time</th>
              </tr>
            </thead>
            <tbody>
              {filteredRequests.map((request) => (
                <tr key={request.id}>
                  <td className="request-id">{request.id}</td>
                  <td><span className={`method-badge ${request.method.toLowerCase()}`}>{request.method}</span></td>
                  <td className="endpoint-name">{request.endpoint}</td>
                  <td>
                    <span className={`http-status ${request.status >= 400 ? "http-error" : "http-success"}`}>
                      {request.status}
                    </span>
                  </td>
                  <td>{request.latency}</td>
                  <td>{request.time}</td>
                </tr>
              ))}

              {filteredRequests.length === 0 && (
                <tr>
                  <td colSpan={6} className="empty-requests">
                    No matching requests found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        <div className="request-footer">
          Showing {filteredRequests.length} of {requests.length} requests
        </div>
      </div>

      <p className="monitoring-disclaimer">
        Demo monitoring data · Connect your backend to display live API metrics.
      </p>

    </div>
  );
}

export default ApiMonitoring;
