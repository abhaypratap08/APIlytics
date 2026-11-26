
import { useState } from "react";
import {
  Globe,
  Link,
  Play,
  ShieldCheck,
  Activity,
  Lock,
  Monitor,
  Square,
  Clock3,
  CircleCheck,
  AlertCircle,
} from "lucide-react";

import "./WebsiteSandbox.css";

type ApiRequest = {
  id: number;
  method: string;
  endpoint: string;
  status: number;
  latency: string;
};

const sampleRequests: ApiRequest[] = [
  {
    id: 1,
    method: "GET",
    endpoint: "/api/users",
    status: 200,
    latency: "124 ms",
  },
  {
    id: 2,
    method: "POST",
    endpoint: "/api/auth/login",
    status: 201,
    latency: "210 ms",
  },
  {
    id: 3,
    method: "GET",
    endpoint: "/api/products",
    status: 200,
    latency: "98 ms",
  },
];

function WebsiteSandbox() {
  const [url, setUrl] = useState("");
  const [active, setActive] = useState(false);
  const [error, setError] = useState("");

  const launchSandbox = () => {
    const trimmedUrl = url.trim();

    if (!trimmedUrl) {
      setError("Please enter a website URL.");
      return;
    }

    let parsedUrl: URL;

    try {
      parsedUrl = new URL(
        /^https?:\/\//i.test(trimmedUrl)
          ? trimmedUrl
          : `https://${trimmedUrl}`
      );
    } catch {
      setError("Please enter a valid website URL.");
      return;
    }

    if (
      !["http:", "https:"].includes(parsedUrl.protocol) ||
      !parsedUrl.hostname.includes(".") ||
      parsedUrl.hostname.startsWith(".")
    ) {
      setError("Please enter a valid HTTP or HTTPS website URL.");
      return;
    }

    setUrl(parsedUrl.href);
    setError("");
    setActive(true);
  };

  const stopSandbox = () => {
    setActive(false);
    setError("");
  };

  return (
    <section className={`sandbox-card ${active ? "sandbox-active" : ""}`}>
      <div className="sandbox-main">

        <div className="sandbox-heading">
          <div className="sandbox-globe">
            <Globe size={30} />
          </div>

          <div className="sandbox-title">
            <div className="sandbox-title-row">
              <h2>Website Sandbox</h2>
              <span className="sandbox-tag">
                {active ? "Session Active" : "Try Now"}
              </span>
            </div>

            <p>
              Enter a URL to launch an isolated browser and monitor
              its API activity.
            </p>
          </div>
        </div>

        {!active ? (
          <>
            <div className="sandbox-launch-row">
              <div className="sandbox-input-wrapper">
                <Link size={19} />
                <input
                  type="text"
                  placeholder="https://example.com"
                  value={url}
                  onChange={(e) => {
                    setUrl(e.target.value);
                    setError("");
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") launchSandbox();
                  }}
                />
              </div>

              <button
                className="sandbox-launch-button"
                onClick={launchSandbox}
              >
                <Play size={17} fill="currentColor" />
                Launch Sandbox
              </button>
            </div>

            {error && (
              <p className="sandbox-error">
                <AlertCircle size={15} />
                {error}
              </p>
            )}
          </>
        ) : (
          <div className="sandbox-session-info">
            <div className="session-website">
              <Globe size={17} />
              <span>{url}</span>
            </div>

            <div className="session-status">
              <span className="live-dot" />
              Demo session active
            </div>
          </div>
        )}

      </div>

      <div className="sandbox-divider" />

      <div className="sandbox-features">
        <div className="sandbox-feature">
          <ShieldCheck size={21} />
          <span>Isolated Browser</span>
        </div>

        <div className="sandbox-feature">
          <Activity size={21} />
          <span>Real-time Monitoring</span>
        </div>

        <div className="sandbox-feature">
          <Lock size={21} />
          <span>Safe & Secure</span>
        </div>
      </div>

      {active && (
        <div className="sandbox-expanded">

          <div className="sandbox-expanded-header">
            <div>
              <h3>Sandbox Session</h3>
              <p>Browser session overview</p>
            </div>

            <button
              className="sandbox-stop-button"
              onClick={stopSandbox}
            >
              <Square size={14} fill="currentColor" />
              Stop Session
            </button>
          </div>

          <div className="sandbox-browser-placeholder">
            <div className="browser-topbar">
              <span />
              <span />
              <span />
              <div className="browser-address">{url}</div>
            </div>

            <div className="browser-placeholder-content">
              <Monitor size={38} />
              <h3>Remote Browser Stream</h3>
              <span>Coming Soon</span>
              <p>
                Live browser streaming will be available after
                backend integration.
              </p>
            </div>
          </div>

          <div className="sandbox-requests-header">
            <div>
              <h3>Captured API Requests</h3>
              <p>Sample request data for UI preview</p>
            </div>

            <span className="request-count">
              {sampleRequests.length} Requests
            </span>
          </div>

          <div className="sandbox-table-wrapper">
            <table className="sandbox-table">
              <thead>
                <tr>
                  <th>METHOD</th>
                  <th>ENDPOINT</th>
                  <th>STATUS</th>
                  <th>LATENCY</th>
                </tr>
              </thead>

              <tbody>
                {sampleRequests.map((request) => (
                  <tr key={request.id}>
                    <td>
                      <span
                        className={`method ${request.method.toLowerCase()}`}
                      >
                        {request.method}
                      </span>
                    </td>

                    <td className="endpoint">
                      {request.endpoint}
                    </td>

                    <td>
                      <span
                        className={
                          request.status < 400
                            ? "success-badge"
                            : "error-badge"
                        }
                      >
                        <CircleCheck size={12} />
                        {request.status}
                      </span>
                    </td>

                    <td>
                      <span className="sandbox-latency">
                        <Clock3 size={13} />
                        {request.latency}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

        </div>
      )}
    </section>
  );
}

export default WebsiteSandbox;
