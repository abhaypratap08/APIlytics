from pydantic import BaseModel, Field
from typing import Literal

class Suggestion(BaseModel):
    title: str
    category: Literal["performance", "reliability", "cost", "security", "traffic"]
    priority: Literal["HIGH", "MEDIUM", "LOW"]
    evidence: str
    recommendation: str
    estimated_impact: str

class SuggestionsResponse(BaseModel):
    project_id: str
    window: str
    generated_at: str
    provider: str
    model: str
    suggestions: list[Suggestion]
    summary_note: str
