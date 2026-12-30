# APIlytics

**AI-powered API analytics and intelligence.**

Observe. Detect. Optimize. Protect.

APIlytics is a full-stack API observability MVP that collects HTTP telemetry, monitors endpoint performance, detects abnormal behavior, estimates request costs, and generates recommendations.

## Project status

Mentor-demo milestone with an integrated backend, PostgreSQL database, telemetry collectors, and React frontend.

Supported telemetry sources:

- **NGINX:** structured access-log collection using integration credentials.
- **Browser sandbox:** Playwright-based browser telemetry, including HTTP responses and network failures.

This is an engineering prototype, not a production-ready observability or security platform.

## Architecture

```mermaid
flowchart TD
    A[HTTP Traffic] --> B[NGINX Collector]
    A --> C[Playwright Browser Worker]
    B --> D[Authenticated Ingestion API]
    C --> E[Sandbox Event API]
    D --> F[(PostgreSQL)]
    E --> F
    F --> G[Metrics Aggregation]
    F --> H[Alert Engine]
    G --> I[FastAPI]
    H --> I
    I --> J[React Dashboard]
    I --> K[AI Suggestions]
    J --> L[Server-Sent Events]
```

## Technology stack

| Layer | Technology |
|---|---|
| Backend | Python, FastAPI |
| Database | PostgreSQL |
| ORM and migrations | SQLAlchemy, Alembic |
| Telemetry collection | NGINX, Python |
| Browser automation | Playwright |
| Intelligence | Rule-based detection, scikit-learn |
| AI suggestions | LangChain, Ollama or Gemini |
| Frontend | React, TypeScript, Vite |
| Visualization | Recharts |
| CI | GitHub Actions |

## Requirements

- Python 3.12 or later
- PostgreSQL 16 or later
- Node.js 22 or later and npm
- Git

Optional: Docker Compose, Playwright Chromium, Ollama or a Gemini API key.

## Installation

### 1. Clone and configure

```bash
git clone https://github.com/abhaypratap08/APIlytics.git
cd APIlytics
cp .env.example .env
cp .env.example backend/.env
```

The backend loads `.env` relative to its current working directory. Keep `backend/.env` available when running backend commands from `backend/`.

Never commit environment files, database credentials, or API keys.

### 2. PostgreSQL

Choose one setup.

**Native PostgreSQL:** create the application role and both databases using a PostgreSQL administrator:

```sql
CREATE ROLE apilytics WITH LOGIN PASSWORD 'apilytics';
CREATE DATABASE apilytics OWNER apilytics;
CREATE DATABASE apilytics_test OWNER apilytics;
```

**Docker Compose:** alternatively, start the PostgreSQL service:

```bash
docker compose up -d postgres
```

The default development database connection is:

```text
postgresql+psycopg://apilytics:apilytics@localhost:5432/apilytics
```

The test database is separate: `apilytics_test`. The Compose ports are configured to bind to localhost. Default credentials are for local development only.

### 3. Backend

```bash
cd backend
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
alembic upgrade head
uvicorn app.main:app --reload
```

Backend interfaces:

- http://localhost:8000
- http://localhost:8000/health
- http://localhost:8000/docs
- http://localhost:8000/ui

With `DEV_MODE=true`, application startup initializes a demo project and integration when necessary.

**Database note:** the migration chain is intended for a fresh MVP database. The Mode B foundation migration recreates the telemetry table. Do not apply this migration chain to a database containing telemetry that must be retained without first taking a backup and reviewing the migration.

### 4. Frontend

Open another terminal:

```bash
cd APIlytics/frontend
cp .env.example .env
npm ci
npm run dev
```

Open http://localhost:5173. The frontend defaults to the backend at `http://localhost:8000`; configure `VITE_API_BASE_URL` in `frontend/.env` when needed.

## Telemetry collection

### NGINX source

When Docker Compose is available, start NGINX:

```bash
docker compose up -d nginx
```

NGINX serves test endpoints at http://localhost:8080 and writes JSON access logs to `nginx/logs/access.log` on the host.

Generate sample requests:

```bash
curl http://localhost:8080/
curl http://localhost:8080/api/orders/123
curl http://localhost:8080/api/users/456
```

Retrieve the development project ID:

```bash
curl -fsS http://localhost:8000/api/v1/dev/context
```

Create an integration, replacing `PROJECT_ID` with the returned UUID:

```bash
curl -fsS -X POST \
  "http://localhost:8000/api/v1/projects/PROJECT_ID/integrations" \
  -H "Content-Type: application/json" \
  -d '{"provider":"nginx","name":"Local NGINX"}'
```

The response includes a raw `credential`, which is returned only once. Store it securely.

Run the collector from the repository root:

```bash
export API_BASE_URL=http://127.0.0.1:8000
export LOG_PATH=nginx/logs/access.log
export INTEGRATION_TOKEN='YOUR_INTEGRATION_TOKEN'
python collector/nginx_collector.py
```

The collector tails structured logs, normalizes route identifiers, batches events, and sends them using Bearer authentication. It maintains local offset state for restart recovery. Optional settings include `BATCH_SIZE`, `FLUSH_INTERVAL`, and `STATE_PATH`.

### Browser sandbox source

Install Playwright Chromium from the backend virtual environment:

```bash
cd backend
source .venv/bin/activate
python -m playwright install chromium
cd ..
```

Launch a session from the dashboard using a public HTTP or HTTPS target URL. Run the worker command displayed by the dashboard:

```bash
python collector/sandbox_worker.py SESSION_ID TARGET_URL
```

The worker captures selected document, fetch, and XHR activity, including relevant network failures.

For synthetic demonstration traffic instead of a real browser session:

```bash
python collector/mock_traffic.py SESSION_ID
```

Synthetic traffic is demonstration data, not measurements from the target website.

## Dashboard

| Page | Functionality |
|---|---|
| Dashboard | Summary metrics, endpoint aggregates, live SSE updates, sandbox launcher |
| API Monitoring | Endpoint request counts, error rates, latency and cost |
| Anomaly Detection | Alert findings and recommendations |
| Cost Intelligence | Estimated costs by endpoint |
| Alerts | Existing alert interface |
| Settings | Existing settings interface |

The dashboard displays aggregated endpoint activity, not individual request records. The metrics stream uses Server-Sent Events (SSE) to refresh summary and endpoint aggregates.

## API reference

Interactive documentation: http://localhost:8000/docs

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/health` | Health check |
| GET | `/api/v1/dev/context` | Development project context |
| POST | `/api/v1/projects` | Create project |
| GET | `/api/v1/projects` | List projects |
| POST | `/api/v1/projects/{project_id}/integrations` | Create integration |
| POST | `/api/v1/ingest/events` | Authenticated NGINX ingestion |
| GET | `/api/v1/summary` | Project summary |
| GET | `/api/v1/endpoints` | Endpoint metrics |
| GET | `/api/v1/alerts` | Alert findings |
| GET | `/api/v1/suggestions` | AI recommendations |
| GET | `/api/v1/stream/metrics` | SSE metrics stream |
| POST | `/api/v1/projects/{project_id}/sandbox-sessions` | Create browser session |

Summary, endpoint, and alert queries require `project_id`. Supported windows are `15m`, `60m`, and `24h`. Source filters are `nginx` and `browser_sandbox`.

## AI suggestions

AI is optional. The default configuration uses Ollama:

```dotenv
AI_PROVIDER=ollama
AI_MODEL=llama3.2
OLLAMA_BASE_URL=http://localhost:11434
```

With Ollama installed and running:

```bash
ollama pull llama3.2
```

Alternatively, configure Gemini:

```dotenv
AI_PROVIDER=gemini
AI_MODEL=YOUR_SUPPORTED_GEMINI_MODEL
GOOGLE_API_KEY=YOUR_API_KEY
```

Restart the backend after changing AI configuration. The endpoint is:

```text
GET /api/v1/suggestions?project_id=PROJECT_ID&window=60m
```

If the model is unavailable or returns invalid output, the current implementation can return an error-style suggestion. Do not present that response as a successful AI recommendation.

## Cost estimation

Cost estimation uses configurable request-based rates:

```dotenv
COST_PER_1000_REQUESTS=1.0
COST_UNIT=demo-units
```

These are illustrative estimates, not actual cloud-provider billing. Browser network failures without HTTP responses are excluded from billable request counts.

## Testing

Backend tests use a separate PostgreSQL database named `apilytics_test`. The test fixture explicitly refuses to truncate any other database.

```bash
cd backend
source .venv/bin/activate

DATABASE_URL='postgresql+psycopg://apilytics:apilytics@localhost:5432/apilytics_test' \
alembic upgrade head

DATABASE_URL='postgresql+psycopg://apilytics:apilytics@localhost:5432/apilytics_test' \
pytest -q
```

Frontend checks:

```bash
cd frontend
npm ci
npm run lint
npm run build
```

GitHub Actions runs PostgreSQL-backed backend migrations and tests, plus frontend lint and production build checks.

## Security limitations

APIlytics is not production hardened.

- Integration credentials are stored as hashes; raw credentials are displayed once.
- NGINX ingestion requires an integration Bearer token.
- Sandbox target URLs are validated, and the worker revalidates browser requests.
- Internal sandbox event ingestion currently lacks service-to-service authentication.
- Project, integration management, metrics, alerts, streaming, suggestions, and sandbox management endpoints do not currently enforce user authentication or project-level authorization.
- Project UUIDs are identifiers, not authorization credentials.
- Development routes are available when `DEV_MODE=true`.
- DNS rebinding and time-of-check/time-of-use risks are not fully eliminated.
- A local Playwright process is not equivalent to a network-isolated browser worker.
- Default database credentials are for local development only.

Do not expose this prototype to untrusted networks or browse untrusted websites from a sensitive workstation. Production deployment requires authentication, authorization, service credentials, hardened worker isolation, managed secrets, and stricter network controls.

## Contributors

- **Abhay Pratap Singh** — Backend and Integration
- **Jay Singh** — Frontend
- **Hariom Mani Tripathi** — Intelligence and ML

Repository: https://github.com/abhaypratap08/APIlytics
