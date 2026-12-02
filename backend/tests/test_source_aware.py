import uuid
from datetime import datetime, timedelta, timezone

from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.core.config import settings
from app.db.session import SessionLocal
from app.main import app
from app.models.telemetry import TelemetryEvent
from app.schemas.telemetry import TelemetryEventIn

client = TestClient(app)


def event(project_ctx, source_type="nginx", route="/api/test", **overrides):
    values = {
        "event_id": uuid.uuid4(),
        "project_id": uuid.UUID(project_ctx["project_id"]),
        "source_type": source_type,
        "integration_id": (
            uuid.UUID(project_ctx["integration_id"])
            if source_type == "nginx" else None
        ),
        "sandbox_session_id": (
            uuid.UUID(project_ctx["sandbox_session_id"])
            if source_type == "browser_sandbox" else None
        ),
        "timestamp": datetime.now(timezone.utc) - timedelta(minutes=2),
        "method": "GET",
        "route_template": route,
        "status_code": 200,
        "latency_ms": 100.0,
    }
    values.update(overrides)
    return TelemetryEvent(**values)


def insert(events):
    db: Session = SessionLocal()
    try:
        db.add_all(events)
        db.commit()
    finally:
        db.close()


def test_source_type_filters_summary_and_alert_count(project_ctx):
    insert(
        [event(project_ctx, "nginx", "/nginx", status_code=200) for _ in range(6)]
        + [
            event(project_ctx, "browser_sandbox", "/browser", status_code=404)
            for _ in range(6)
        ]
    )
    project_id = project_ctx["project_id"]
    all_data = client.get(
        f"/api/v1/summary?project_id={project_id}&window=60m"
    ).json()
    nginx = client.get(
        f"/api/v1/summary?project_id={project_id}&window=60m&source_type=nginx"
    ).json()
    browser = client.get(
        f"/api/v1/summary?project_id={project_id}&window=60m&source_type=browser_sandbox"
    ).json()

    assert all_data["total_requests"] == 12
    assert nginx["total_requests"] == 6
    assert nginx["alerts_count"] == 0
    assert browser["total_requests"] == 6
    assert browser["alerts_count"] == 1


def test_network_failures_are_not_billable(project_ctx, monkeypatch):
    monkeypatch.setattr(settings, "COST_PER_1000_REQUESTS", 1000.0)
    insert(
        [
            event(project_ctx, "browser_sandbox", "/ok", status_code=200),
            event(project_ctx, "browser_sandbox", "/ok", status_code=200),
            event(
                project_ctx,
                "browser_sandbox",
                "/offline",
                status_code=None,
                latency_ms=None,
                failure_kind="connection_timeout",
            ),
        ]
    )
    project_id = project_ctx["project_id"]
    data = client.get(
        f"/api/v1/summary?project_id={project_id}&window=60m"
    ).json()

    assert data["total_requests"] == 3
    assert data["estimated_cost"] == 2.0


def test_endpoint_source_filter(project_ctx):
    insert(
        [
            event(project_ctx, "nginx", "/same"),
            event(project_ctx, "nginx", "/same"),
            event(project_ctx, "browser_sandbox", "/same"),
        ]
    )
    project_id = project_ctx["project_id"]
    response = client.get(
        f"/api/v1/endpoints?project_id={project_id}&window=60m&source_type=browser_sandbox"
    )
    assert response.status_code == 200
    assert response.json()["items"][0]["request_count"] == 1


def test_browser_network_failure_alert(project_ctx):
    insert([
        event(
            project_ctx,
            "browser_sandbox",
            "/unreachable",
            status_code=None,
            latency_ms=None,
            failure_kind="dns_error",
        )
    ])
    project_id = project_ctx["project_id"]
    response = client.get(
        f"/api/v1/alerts?project_id={project_id}&window=60m&source_type=browser_sandbox"
    )
    assert response.status_code == 200
    assert any(item["type"] == "NETWORK_FAILURE" for item in response.json()["items"])


def test_telemetry_schema_accepts_network_failure():
    payload = TelemetryEventIn(
        event_id=uuid.uuid4(),
        timestamp=datetime.now(timezone.utc),
        method="get",
        route_template="/offline",
        source_type="browser_sandbox",
        status_code=None,
        latency_ms=None,
        failure_kind="connection_timeout",
    )
    assert payload.method == "GET"
    assert payload.status_code is None
    assert payload.latency_ms is None

def test_internal_sandbox_ingest_accepts_network_failure(project_ctx):
    payload = {
        "events": [{
            "event_id": str(uuid.uuid4()),
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "method": "GET",
            "route_template": "/unreachable",
            "source_type": "browser_sandbox",
            "status_code": None,
            "latency_ms": None,
            "failure_kind": "dns_error",
        }]
    }
    response = client.post(
        f"/api/v1/internal/sandbox-sessions/{project_ctx['sandbox_session_id']}/events",
        json=payload,
    )
    assert response.status_code == 200
    assert response.json() == {"accepted": 1, "duplicates": 0}
