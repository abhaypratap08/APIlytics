import asyncio
import json
import uuid

from fastapi import APIRouter, Query, Request
from fastapi.encoders import jsonable_encoder
from fastapi.responses import StreamingResponse

from app.db.session import SessionLocal
from app.services.metrics import compute_endpoints, compute_summary

router = APIRouter()


async def event_generator(
    project_id: uuid.UUID,
    source_type: str | None,
    request: Request,
):
    while not await request.is_disconnected():
        db = SessionLocal()
        try:
            summary = compute_summary(db, "60m", project_id, source_type)
            endpoints = compute_endpoints(db, "60m", 10, project_id, source_type)
            payload = jsonable_encoder({
                "summary": summary,
                "endpoints": endpoints["items"],
            })
            yield f"data: {json.dumps(payload)}\n\n"
        except Exception:
            yield "event: error\ndata: {\"message\":\"Metrics temporarily unavailable\"}\n\n"
        finally:
            db.close()
        await asyncio.sleep(2)


@router.get("/api/v1/stream/metrics")
async def stream_metrics(
    request: Request,
    project_id: uuid.UUID = Query(...),
    source_type: str | None = Query(None),
):
    return StreamingResponse(
        event_generator(project_id, source_type, request),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
