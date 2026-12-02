"""Source-aware alerts adapter for the deterministic detection rules."""
import uuid
from datetime import datetime, timezone

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.intelligence.rules import EndpointAggregate, detect_findings
from app.models.telemetry import TelemetryEvent
from app.services.metrics import parse_window


def _aggregate_window(
    db: Session,
    start: datetime,
    end: datetime,
    project_id: uuid.UUID,
    source_type: str,
) -> list[EndpointAggregate]:
    count_col = func.count().label("request_count")
    error_col = func.count().filter(
        TelemetryEvent.status_code >= 500
    ).label("error_count")
    client_error_col = func.count().filter(
        TelemetryEvent.status_code >= 400,
        TelemetryEvent.status_code < 500,
    ).label("client_error_count")
    network_failure_col = func.count().filter(
        TelemetryEvent.status_code.is_(None),
        TelemetryEvent.failure_kind.is_not(None),
    ).label("network_failure_count")
    avg_col = func.avg(TelemetryEvent.latency_ms).label("avg_latency")
    p95_col = func.percentile_cont(0.95).within_group(
        TelemetryEvent.latency_ms
    ).label("p95_latency")

    statement = (
        select(
            TelemetryEvent.method,
            TelemetryEvent.route_template,
            count_col,
            error_col,
            client_error_col,
            network_failure_col,
            avg_col,
            p95_col,
        )
        .where(
            TelemetryEvent.project_id == project_id,
            TelemetryEvent.timestamp >= start,
            TelemetryEvent.timestamp <= end,
            TelemetryEvent.source_type == source_type,
        )
        .group_by(TelemetryEvent.method, TelemetryEvent.route_template)
    )
    rows = db.execute(statement).all()

    return [
        EndpointAggregate(
            method=method,
            route_template=route,
            request_count=int(request_count),
            error_count=int(error_count),
            client_error_count=int(client_error_count),
            network_failure_count=int(network_failure_count),
            avg_latency_ms=float(avg_latency) if avg_latency is not None else 0.0,
            p95_latency_ms=float(p95_latency) if p95_latency is not None else 0.0,
        )
        for (
            method,
            route,
            request_count,
            error_count,
            client_error_count,
            network_failure_count,
            avg_latency,
            p95_latency,
        ) in rows
    ]


def compute_alerts(
    db: Session,
    window: str,
    project_id: uuid.UUID,
    limit: int = 50,
    source_type: str | None = None,
) -> dict:
    delta = parse_window(window)
    now = datetime.now(timezone.utc)
    start = now - delta
    baseline_start = start - delta
    source_types = (source_type,) if source_type else ("nginx", "browser_sandbox")

    findings = []
    for current_source in source_types:
        current = _aggregate_window(db, start, now, project_id, current_source)
        baseline = _aggregate_window(
            db, baseline_start, start, project_id, current_source
        )
        findings.extend(
            detect_findings(current, baseline, window, current_source)
        )

    severity_order = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
    findings.sort(
        key=lambda item: (
            severity_order.get(item.severity, 9),
            item.type,
            item.route_template,
        )
    )
    items = [
        {
            "id": finding.id,
            "type": finding.type,
            "severity": finding.severity,
            "method": finding.method,
            "route_template": finding.route_template,
            "title": finding.title,
            "message": finding.message,
            "recommendation": finding.recommendation,
            "generated_at": now,
        }
        for finding in findings[:limit]
    ]
    return {"window": window, "items": items}
