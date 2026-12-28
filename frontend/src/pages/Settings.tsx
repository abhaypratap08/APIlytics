import { useState, type FormEvent } from "react";
import { api } from "../api/client";
import "./Settings.css";

const KEY = "apilytics:settings";
const defaults = {
  workspace: "Production Workspace", timezone: "Asia/Kolkata",
  emailAlerts: true, inAppAlerts: true,
  latencyMs: 500, errorRate: 5, traffic: 3,
  name: "Jay Singh", email: "",
};
type Values = typeof defaults;

function load(): Values {
  try { return { ...defaults, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") }; } catch { return defaults; }
}

function Settings() {
  const [values, setValues] = useState(load);
  const [message, setMessage] = useState("");
  const [connection, setConnection] = useState("Not tested");

  const set = <K extends keyof Values>(k: K, v: Values[K]) => {
    setValues({ ...values, [k]: v });
    setMessage("");
  };

  const save = (e: FormEvent) => {
    e.preventDefault();
    try {
      localStorage.setItem(KEY, JSON.stringify(values));
      setMessage("Settings saved in this browser.");
    } catch {
      setMessage("Couldn’t save. Browser storage is unavailable.");
    }
  };

  const test = async () => {
    setConnection("Testing…");
    try { await api.health(); setConnection("Connected"); }
    catch { setConnection("Unreachable"); }
  };

  const text = (label: string, k: "workspace" | "name" | "email", type = "text") => (
    <label>{label}<input type={type} value={values[k]} onChange={(e) => set(k, e.target.value)} /></label>
  );
  const number = (label: string, k: "latencyMs" | "errorRate" | "traffic", min: number, max?: number) => (
    <label>{label}<input type="number" required step="any" min={min} max={max} value={values[k] || ""} onChange={(e) => set(k, Number(e.target.value))} /></label>
  );
  const check = (label: string, k: "emailAlerts" | "inAppAlerts") => (
    <label className="check"><input type="checkbox" checked={values[k]} onChange={(e) => set(k, e.target.checked)} />{label}</label>
  );

  return (
    <>
      <header className="topbar">
        <div>
          <p className="breadcrumb">Workspace / Settings</p>
          <h2>Settings</h2>
        </div>
      </header>

      <form onSubmit={save}>
        <div className="settings-grid">
          <fieldset className="panel"><legend>General</legend>
            {text("Workspace name", "workspace")}
            <label>Timezone
              <select value={values.timezone} onChange={(e) => set("timezone", e.target.value)}>
                {["Asia/Kolkata", "UTC", "Europe/London", "America/New_York"].map((z) => <option key={z}>{z}</option>)}
              </select>
            </label>
          </fieldset>
          <fieldset className="panel"><legend>Notifications</legend>
            {check("Email notifications", "emailAlerts")}
            {check("In-app notifications", "inAppAlerts")}
            <p>Preferences only. Nothing is sent yet.</p>
          </fieldset>
          <fieldset className="panel"><legend>Alert thresholds</legend>
            {number("p95 latency (ms)", "latencyMs", 1)}
            {number("Error rate (%)", "errorRate", 0.1, 100)}
            {number("Traffic spike (× baseline)", "traffic", 1)}
            <p>The backend still uses its own fixed rules.</p>
          </fieldset>
          <fieldset className="panel"><legend>API configuration</legend>
            <label>Backend base URL<input readOnly value={api.baseUrl} /></label>
            <p>Set with VITE_API_BASE_URL.</p>
            <button type="button" className="date-button" onClick={test}>Test connection</button>
            <p role="status">{connection}</p>
          </fieldset>
          <fieldset className="panel"><legend>Appearance</legend>
            <label>Theme<select disabled><option>Light</option></select></label>
            <p>Dark theme is not available yet.</p>
          </fieldset>
          <fieldset className="panel"><legend>Account</legend>
            {text("Name", "name")}
            {text("Email", "email", "email")}
          </fieldset>
        </div>
        <button type="submit" className="save-button">Save changes</button>
        <span className="save-message" role="status">{message}</span>
      </form>
    </>
  );
}

export default Settings;
