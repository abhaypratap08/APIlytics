"""Explainable, source-aware alert rules. These are deterministic rules, not ML inference."""
from __future__ import annotations

from dataclasses import dataclass
from typing import Iterable

TRAFFIC_SPIKE_MULTIPLIER = 3.0
TRAFFIC_MIN_SAMPLE = 10
ERROR_RATE_THRESHOLD_PCT = 20.0
ERROR_MIN_SAMPLE = 5
LATENCY_REGRESSION_MULTIPLIER = 2.5
LATENCY_MIN_SAMPLE = 5


@dataclass
class EndpointAggregate:
    method: str
    route_template: str
    request_count: int
    error_count: int
    avg_latency_ms: float
    p95_latency_ms: float
    client_error_count: int = 0
    network_failure_count: int = 0

    @property
    def error_rate_pct(self) -> float:
        return self.error_count / self.request_count * 100 if self.request_count else 0.0


@dataclass
class Finding:
    id: str
    type: str
    severity: str
    method: str
    route_template: str
    title: str
    message: str
    recommendation: str


def _key(method: str, route: str) -> tuple[str, str]:
    return method, route


def _index(aggregates: Iterable[EndpointAggregate]) -> dict[tuple[str, str], EndpointAggregate]:
    return {_key(item.method, item.route_template): item for item in aggregates}


def detect_findings(
    current: list[EndpointAggregate],
    baseline: list[EndpointAggregate],
    window: str,
    source_type: str = "nginx",
) -> list[Finding]:
    findings: list[Finding] = []
    current_by_endpoint = _index(current)
    baseline_by_endpoint = _index(baseline)

    for (method, route), current_item in current_by_endpoint.items():
        baseline_item = baseline_by_endpoint.get((method, route))

        if source_type == "browser_sandbox":
            browser_error_count = current_item.client_error_count + current_item.error_count
            browser_error_rate = (
                browser_error_count / current_item.request_count * 100
                if current_item.request_count else 0.0
            )
            if (
                current_item.request_count >= ERROR_MIN_SAMPLE
                and browser_error_rate >= ERROR_RATE_THRESHOLD_PCT
            ):
                findings.append(Finding(
                    id=f"high-error-rate:browser_sandbox:{method}:{route}:{window}",
                    type="HIGH_ERROR_RATE",
                    severity="HIGH" if browser_error_rate >= 50 else "MEDIUM",
                    method=method,
                    route_template=route,
                    title="Elevated browser HTTP error rate",
                    message=(
                        f"{browser_error_count} of {current_item.request_count} requests "
                        f"returned 4xx/5xx ({browser_error_rate:.1f}%) in the last {window}."
                    ),
                    recommendation=(
                        "Inspect browser requests, API responses, and application logs "
                        "for recurring HTTP errors."
                    ),
                ))

            if current_item.network_failure_count:
                findings.append(Finding(
                    id=f"network-failure:browser_sandbox:{method}:{route}:{window}",
                    type="NETWORK_FAILURE",
                    severity="MEDIUM",
                    method=method,
                    route_template=route,
                    title="Browser network failures detected",
                    message=(
                        f"{current_item.network_failure_count} network failures detected "
                        f"for this endpoint in the last {window}."
                    ),
                    recommendation=(
                        "Check browser connectivity, DNS resolution, timeouts, "
                        "and target API availability."
                    ),
                ))
            continue

        if baseline_item is not None and current_item.request_count >= TRAFFIC_MIN_SAMPLE:
            if (
                baseline_item.request_count > 0
                and current_item.request_count >= baseline_item.request_count * TRAFFIC_SPIKE_MULTIPLIER
            ):
                ratio = current_item.request_count / baseline_item.request_count
                findings.append(Finding(
                    id=f"traffic-spike:{method}:{route}:{window}",
                    type="TRAFFIC_ANOMALY",
                    severity="HIGH" if ratio >= 5 else "MEDIUM",
                    method=method,
                    route_template=route,
                    title="Request volume is above baseline",
                    message=(
                        f"{current_item.request_count} requests vs baseline "
                        f"{baseline_item.request_count} ({ratio:.1f}x) in the last {window}."
                    ),
                    recommendation=(
                        "Verify whether the increase is expected. Consider rate limiting "
                        "only if the volume is abusive."
                    ),
                ))

        if (
            current_item.request_count >= ERROR_MIN_SAMPLE
            and current_item.error_rate_pct >= ERROR_RATE_THRESHOLD_PCT
        ):
            findings.append(Finding(
                id=f"high-error-rate:{method}:{route}:{window}",
                type="HIGH_ERROR_RATE",
                severity="HIGH" if current_item.error_rate_pct >= 50 else "MEDIUM",
                method=method,
                route_template=route,
                title="Elevated 5xx error rate",
                message=(
                    f"{current_item.error_count} of {current_item.request_count} requests "
                    f"returned 5xx ({current_item.error_rate_pct:.1f}%) in the last {window}."
                ),
                recommendation=(
                    "Inspect application logs and upstream dependencies for this endpoint. "
                    "A 5xx response is a symptom, not the root cause."
                ),
            ))

        if (
            baseline_item is not None
            and current_item.request_count >= LATENCY_MIN_SAMPLE
            and baseline_item.p95_latency_ms > 0
            and current_item.p95_latency_ms
                >= baseline_item.p95_latency_ms * LATENCY_REGRESSION_MULTIPLIER
        ):
            ratio = current_item.p95_latency_ms / baseline_item.p95_latency_ms
            findings.append(Finding(
                id=f"latency-regression:{method}:{route}:{window}",
                type="LATENCY_REGRESSION",
                severity="MEDIUM",
                method=method,
                route_template=route,
                title="p95 latency regression",
                message=(
                    f"p95 is {current_item.p95_latency_ms:.0f} ms vs baseline "
                    f"{baseline_item.p95_latency_ms:.0f} ms ({ratio:.1f}x) in the last {window}."
                ),
                recommendation=(
                    "Check recent deploys, DB queries, and downstream calls for this endpoint."
                ),
            ))

    severity_order = {"HIGH": 0, "MEDIUM": 1, "LOW": 2}
    findings.sort(
        key=lambda item: (
            severity_order.get(item.severity, 9),
            item.type,
            item.route_template,
        )
    )
    return findings
