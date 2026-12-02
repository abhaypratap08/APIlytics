import asyncio
import ipaddress
import os
import re
import socket
import sys
import uuid
from datetime import datetime, timezone
from urllib.parse import urlparse

import httpx
from playwright.async_api import async_playwright

API_BASE = os.getenv("APILYTICS_API_BASE", "http://127.0.0.1:8000").rstrip("/")
ALLOWED_RESOURCE_TYPES = {"fetch", "xhr", "document"}


def normalize_url(url: str) -> str:
    path = urlparse(url).path or "/"
    path = re.sub(
        r"[0-9a-fA-F]{8}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{4}-[0-9a-fA-F]{12}",
        "{id}",
        path,
    )
    return re.sub(r"(?<=/)\d+(?=/|$)", "{id}", path)


def classify_failure(failure: str) -> str:
    error = failure.lower()
    if "timed_out" in error or "timeout" in error:
        return "timeout"
    if "name_not_resolved" in error or "dns" in error:
        return "dns_error"
    if "connection_refused" in error:
        return "connection_refused"
    if "blockedbyclient" in error or "blocked_by_client" in error:
        return "blocked_request"
    return "network_error"


async def is_public_http_url(url: str) -> bool:
    """Revalidate every browser request, including redirects, against public IP space."""
    try:
        parsed = urlparse(url)
        if parsed.scheme not in {"http", "https"} or not parsed.hostname:
            return False
        port = parsed.port or (443 if parsed.scheme == "https" else 80)
        records = await asyncio.to_thread(
            socket.getaddrinfo,
            parsed.hostname,
            port,
            0,
            socket.SOCK_STREAM,
        )
        addresses = {ipaddress.ip_address(record[4][0]) for record in records}
        return bool(addresses) and all(address.is_global for address in addresses)
    except (OSError, ValueError):
        return False


async def main() -> None:
    if len(sys.argv) != 3:
        raise SystemExit("Usage: python collector/sandbox_worker.py <session_id> <target_url>")

    session_id, target_url = sys.argv[1], sys.argv[2]
    event_url = f"{API_BASE}/api/v1/internal/sandbox-sessions/{session_id}/events"

    async with httpx.AsyncClient(timeout=10.0) as client:
        async with async_playwright() as playwright:
            browser = await playwright.chromium.launch(headless=True)
            context = await browser.new_context()

            async def guard_request(route):
                if await is_public_http_url(route.request.url):
                    await route.continue_()
                else:
                    print(f"[Worker] Blocked non-public destination: {route.request.url}")
                    await route.abort("blockedbyclient")

            await context.route("**/*", guard_request)
            page = await context.new_page()

            async def send_event(event: dict) -> None:
                try:
                    response = await client.post(event_url, json={"events": [event]})
                    response.raise_for_status()
                    print(
                        f"[Worker] Captured {event['method']} {event['route_template']} "
                        f"({event['status_code'] or event['failure_kind']})"
                    )
                except Exception as error:
                    print(f"[Worker] Event delivery failed: {error}")

            async def handle_response(response):
                request = response.request
                if request.resource_type not in ALLOWED_RESOURCE_TYPES:
                    return
                parsed = urlparse(request.url)
                timing = request.timing
                latency = 0.0
                if timing and timing.get("responseStart") and timing.get("requestStart"):
                    latency = max(
                        0.0,
                        timing["responseStart"] - timing["requestStart"],
                    )
                await send_event({
                    "event_id": str(uuid.uuid4()),
                    "source_type": "browser_sandbox",
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "origin_host": parsed.netloc or "unknown",
                    "method": request.method,
                    "route_template": normalize_url(request.url),
                    "resource_type": request.resource_type,
                    "status_code": response.status,
                    "failure_kind": None,
                    "latency_ms": latency,
                })

            async def handle_request_failed(request):
                if request.resource_type not in ALLOWED_RESOURCE_TYPES:
                    return
                failure = request.failure or "unknown"
                if "ERR_ABORTED" in failure:
                    return
                parsed = urlparse(request.url)
                await send_event({
                    "event_id": str(uuid.uuid4()),
                    "source_type": "browser_sandbox",
                    "timestamp": datetime.now(timezone.utc).isoformat(),
                    "origin_host": parsed.netloc or "unknown",
                    "method": request.method,
                    "route_template": normalize_url(request.url),
                    "resource_type": request.resource_type,
                    "status_code": None,
                    "failure_kind": classify_failure(failure),
                    "latency_ms": None,
                })

            page.on("response", handle_response)
            page.on("requestfailed", handle_request_failed)

            try:
                if not await is_public_http_url(target_url):
                    raise ValueError("Target URL must resolve exclusively to public IP addresses.")
                print(f"[Worker] Navigating to {target_url}...")
                await page.goto(target_url, wait_until="networkidle", timeout=20000)
                await asyncio.sleep(3)
            except Exception as error:
                print(f"[Worker] Navigation stopped: {error}")
            finally:
                await browser.close()


if __name__ == "__main__":
    asyncio.run(main())
