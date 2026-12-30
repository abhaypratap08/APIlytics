import uuid
from typing import Literal
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from app.db.session import get_db
from app.schemas.suggestions import SuggestionsResponse
from app.services.ai_suggestions import generate_suggestions
from app.services.metrics import compute_summary, compute_endpoints
from app.services.alerts import compute_alerts

router = APIRouter()
SourceType = Literal["nginx", "browser_sandbox"]

@router.get("/api/v1/suggestions", response_model=SuggestionsResponse, tags=["AI"])
def get_suggestions(
    project_id: uuid.UUID = Query(...),
    window: str = Query("60m"),
    source_type: SourceType | None = Query(None),
    db: Session = Depends(get_db),
):
    summary = compute_summary(db, window, project_id, source_type)
    endpoints = compute_endpoints(db, window, 20, project_id, source_type)["items"]
    alerts = compute_alerts(db, window, project_id, 50, source_type)["items"]
    return generate_suggestions(str(project_id), window, summary, endpoints, alerts)
