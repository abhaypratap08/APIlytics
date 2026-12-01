
"""Alerts adapter — authored by Abhay Pratap Singh.

Fetches current + baseline aggregates for a single project, calls
Hariom's source-specific detector, and serializes findings.
"""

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

    stmt = (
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
        .group_by(
            TelemetryEvent.method,
            TelemetryEvent.route_template,
        )
    )

    rows = db.execute(stmt).all()

    return [
        EndpointAggregate(
            method=method,
            route_template=route,
            request_count=int(rc),
            error_count=int(ec),
            client_error_count=int(cc),
            network_failure_count=int(nfc),
            avg_latency_ms=float(avg) if avg is not None else 0.0,
            p95_latency_ms=float(p95) if p95 is not None else 0.0,
        )
        for method, route, rc, ec, cc, nfc, avg, p95 in rows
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

    source_types = (
        (source_type,)
        if source_type
        else ("nginx", "browser_sandbox")
    )

    findings = []

    for current_source in source_types:
        current = _aggregate_window(
            db, start, now, project_id, current_source
        )
        baseline = _aggregate_window(
            db, baseline_start, start, project_id, current_source
        )

        findings.extend(
            detect_findings(
                current,
                baseline,
                window,
                current_source,
            )
        )
        severity_order = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
        findings.sort(
            key=lambda finding: severity_order.get(finding.severity, 3)
        )
       
    items = [
        {
            "id": f.id,
            "type": f.type,
            "severity": f.severity,
            "method": f.method,
            "route_template": f.route_template,
            "title": f.title,
            "message": f.message,
            "recommendation": f.recommendation,
            "generated_at": now,
        }
        for f in findings[:limit]
    ]

    return {"window": window, "items": items}
