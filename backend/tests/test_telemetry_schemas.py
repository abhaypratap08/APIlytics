import pytest
from pydantic import ValidationError
from app.schemas.telemetry import TelemetryEventIn

VALID_EVENT = {
    "event_id": "1e8b9d2e-6b9f-4a7b-ae56-96a708aa11c4",
    "timestamp": "2026-10-11T06:30:00Z",
    "method": "get",
    "route_template": "/api/orders/{id}",
    "source_type": "nginx",
    "status_code": 200,
    "latency_ms": 184.5,
    "request_size_bytes": 1240,
    "response_size_bytes": 4820,
    "client_id": "client_42",
    "service_name": "orders-api",
}


def test_valid_event_parses_and_uppercases_method():
    event = TelemetryEventIn(**VALID_EVENT)
    assert event.method == "GET"


def test_invalid_status_code_rejected():
    with pytest.raises(ValidationError):
        TelemetryEventIn(**{**VALID_EVENT, "status_code": 99})


def test_negative_latency_rejected():
    with pytest.raises(ValidationError):
        TelemetryEventIn(**{**VALID_EVENT, "latency_ms": -1})


def test_missing_timezone_rejected():
    with pytest.raises(ValidationError):
        TelemetryEventIn(**{**VALID_EVENT, "timestamp": "2026-10-11T06:30:00"})


def test_malformed_uuid_rejected():
    with pytest.raises(ValidationError):
        TelemetryEventIn(**{**VALID_EVENT, "event_id": "not-a-uuid"})


def test_route_must_start_with_slash():
    with pytest.raises(ValidationError):
        TelemetryEventIn(**{**VALID_EVENT, "route_template": "api/orders"})


def test_browser_sandbox_network_failure_is_valid():
    event = VALID_EVENT.copy()
    event["source_type"] = "browser_sandbox"
    event["status_code"] = None
    event["failure_kind"] = "connection_timeout"

    parsed = TelemetryEventIn(**event)

    assert parsed.source_type == "browser_sandbox"
    assert parsed.status_code is None
    assert parsed.failure_kind == "connection_timeout"


def test_source_type_defaults_to_nginx():
    event = TelemetryEventIn(**VALID_EVENT)

    assert event.source_type == "nginx"


def test_invalid_source_type_is_rejected():
    event = VALID_EVENT.copy()
    event["source_type"] = "unknown"

    with pytest.raises(ValidationError):
        TelemetryEventIn(**event)
