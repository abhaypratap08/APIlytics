
import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Search,
  Wallet,
  Server,
  Zap,
  TrendingUp,
} from "lucide-react";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  BarChart,
  Bar,
} from "recharts";
import "./CostIntelligence.css";

const monthlyData = [
  { month: "Jul", cost: 3200 },
  { month: "Aug", cost: 3800 },
  { month: "Sep", cost: 3500 },
  { month: "Oct", cost: 4600 },
  { month: "Nov", cost: 4200 },
  { month: "Dec", cost: 5100 },
];

const serviceData = [
  { name: "API Gateway", cost: 1850 },
  { name: "Compute", cost: 1420 },
  { name: "Database", cost: 980 },
  { name: "Storage", cost: 560 },
  { name: "Monitoring", cost: 290 },
];

const initialEndpoints = [
  { endpoint: "/api/users", requests: "1.2M", cost: 840, avgCost: "$0.70", change: "+8.2%" },
  { endpoint: "/api/products", requests: "950K", cost: 620, avgCost: "$0.65", change: "-3.4%" },
  { endpoint: "/api/orders", requests: "720K", cost: 570, avgCost: "$0.79", change: "+5.1%" },
  { endpoint: "/api/auth", requests: "540K", cost: 390, avgCost: "$0.72", change: "-1.8%" },
  { endpoint: "/api/analytics", requests: "310K", cost: 280, avgCost: "$0.90", change: "+12.6%" },
];

type Endpoint = (typeof initialEndpoints)[number];

function CostIntelligence() {
  const [search, setSearch] = useState("");
  const [range, setRange] = useState("6 months");

  const filteredEndpoints = useMemo(() => {
    return initialEndpoints.filter((item) =>
      item.endpoint.toLowerCase().includes(search.toLowerCase())
    );
  }, [search]);

  return (
    <div className="cost-page">
      <div className="cost-header">
        <div>
          <h1>Cost Intelligence</h1>
          <p>Understand spending patterns and optimize API costs.</p>
        </div>

        <select
          className="cost-range"
          value={range}
          onChange={(e) => setRange(e.target.value)}
        >
          <option>6 months</option>
          <option>30 days</option>
          <option>7 days</option>
        </select>
      </div>

      <div className="cost-kpi-grid">
        <div className="cost-kpi-card">
          <div className="cost-kpi-top">
            <span>Total API Cost</span>
            <Wallet size={19} />
          </div>
          <h2>$5,100</h2>
          <div className="cost-kpi-change positive">
            <ArrowUpRight size={15} />
            12.4% <span>vs last month</span>
          </div>
        </div>

        <div className="cost-kpi-card">
          <div className="cost-kpi-top">
            <span>Cost Per Request</span>
            <Zap size={19} />
          </div>
          <h2>$0.0048</h2>
          <div className="cost-kpi-change negative">
            <ArrowDownRight size={15} />
            3.2% <span>vs last month</span>
          </div>
        </div>

        <div className="cost-kpi-card">
          <div className="cost-kpi-top">
            <span>Active Services</span>
            <Server size={19} />
          </div>
          <h2>12</h2>
          <div className="cost-kpi-note">Across all environments</div>
        </div>

        <div className="cost-kpi-card">
          <div className="cost-kpi-top">
            <span>Potential Savings</span>
            <TrendingUp size={19} />
          </div>
          <h2>$840</h2>
          <div className="cost-kpi-note">Estimated optimization opportunity</div>
        </div>
      </div>

      <div className="cost-chart-grid">
        <section className="cost-panel cost-trend-panel">
          <div className="cost-panel-heading">
            <div>
              <h3>Monthly Spending</h3>
              <p>API infrastructure cost over time</p>
            </div>
            <span className="cost-chart-label">USD ($)</span>
          </div>

          <div className="cost-chart">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyData}>
                <defs>
                  <linearGradient id="costFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#159b83" stopOpacity={0.18} />
                    <stop offset="95%" stopColor="#159b83" stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#edf0f2" />
                <XAxis dataKey="month" axisLine={false} tickLine={false} />
                <YAxis axisLine={false} tickLine={false} />
                <Tooltip formatter={(value) => [`$${value}`, "Cost"]} />
                <Area
                  type="monotone"
                  dataKey="cost"
                  stroke="#159b83"
                  strokeWidth={2.5}
                  fill="url(#costFill)"
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </section>

        <section className="cost-panel cost-service-panel">
          <div className="cost-panel-heading">
            <div>
              <h3>Cost by Service</h3>
              <p>Spending distribution</p>
            </div>
          </div>

          <div className="cost-chart">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={serviceData} layout="vertical" margin={{ left: 8, right: 12 }}>
                <CartesianGrid strokeDasharray="3 3" horizontal={false} stroke="#edf0f2" />
                <XAxis type="number" axisLine={false} tickLine={false} />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={95}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip formatter={(value) => [`$${value}`, "Cost"]} />
                <Bar dataKey="cost" fill="#159b83" radius={[0, 5, 5, 0]} barSize={17} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </section>
      </div>

      <section className="cost-panel cost-table-panel">
        <div className="cost-panel-heading cost-table-heading">
          <div>
            <h3>Endpoint Cost Analysis</h3>
            <p>Compare API usage and spending across endpoints.</p>
          </div>

          <div className="cost-search">
            <Search size={17} />
            <input
              type="text"
              placeholder="Search endpoint..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
        </div>

        <div className="cost-table-wrapper">
          <table className="cost-table">
            <thead>
              <tr>
                <th>API Endpoint</th>
                <th>Requests</th>
                <th>Total Cost</th>
                <th>Cost / 1K Requests</th>
                <th>Cost Change</th>
              </tr>
            </thead>
            <tbody>
              {filteredEndpoints.map((item: Endpoint) => (
                <tr key={item.endpoint}>
                  <td className="cost-endpoint">{item.endpoint}</td>
                  <td>{item.requests}</td>
                  <td>${item.cost.toLocaleString()}</td>
                  <td>{item.avgCost}</td>
                  <td>
                    <span className={item.change.startsWith("+") ? "cost-up" : "cost-down"}>
                      {item.change}
                    </span>
                  </td>
                </tr>
              ))}

              {filteredEndpoints.length === 0 && (
                <tr>
                  <td colSpan={5} className="cost-empty">
                    No matching endpoints found.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </section>

      <div className="cost-demo-note">
        Demo data displayed. Live cost analytics will be available after backend integration.
      </div>
    </div>
  );
}

export default CostIntelligence;
