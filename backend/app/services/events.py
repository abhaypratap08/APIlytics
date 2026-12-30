"""Telemetry ingestion — authored by Abhay Pratap Singh."""
import uuid

from sqlalchemy.dialects.postgresql import insert as pg_insert
from sqlalchemy.orm import Session

from app.models.telemetry import TelemetryEvent
from app.schemas.telemetry import TelemetryEventIn


def ingest_events(
    db: Session,
    events: list[TelemetryEventIn],
    project_id: uuid.UUID,
    integration_id: uuid.UUID | None = None,
    sandbox_session_id: uuid.UUID | None = None,
) -> tuple[int, int]:
    if not events:
        return 0, 0

    if (integration_id is None) == (sandbox_session_id is None):
        raise ValueError(
            "Provide exactly one of integration_id or sandbox_session_id"
        )

    source_type = "browser_sandbox" if sandbox_session_id is not None else "nginx"

    values = [
        {
            "event_id": e.event_id,
            "project_id": project_id,
            "integration_id": integration_id,
            "sandbox_session_id": sandbox_session_id,
            "source_type": source_type,
            "timestamp": e.timestamp,
            "origin_host": e.origin_host,
            "method": e.method,
            "route_template": e.route_template,
            "resource_type": e.resource_type,
            "status_code": e.status_code,
            "failure_kind": e.failure_kind,
            "latency_ms": e.latency_ms,
            "request_size_bytes": e.request_size_bytes,
            "response_size_bytes": e.response_size_bytes,
            "client_id": e.client_id,
            "service_name": e.service_name,
        }
        for e in events
    ]

    stmt = (
        pg_insert(TelemetryEvent)
        .values(values)
        .on_conflict_do_nothing(index_elements=["event_id"])
        .returning(TelemetryEvent.event_id)
    )
    result = db.execute(stmt)
    inserted = len(result.fetchall())
    db.commit()
    return inserted, len(events) - inserted
