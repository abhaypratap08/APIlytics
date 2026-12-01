from datetime import datetime, timezone
import json
from langchain_core.prompts import ChatPromptTemplate
from langchain_core.output_parsers import JsonOutputParser
from app.core.config import settings
from app.schemas.suggestions import SuggestionsResponse, Suggestion

PROMPT = ChatPromptTemplate.from_messages([
    ("system", """You are an expert API performance and reliability engineer.
Analyze the telemetry and produce 3 actionable recommendations for improving the site.

Rules:
- Base every suggestion on the actual telemetry numbers provided.
- Cite the specific endpoint, error rate, or metric in the 'evidence' field.
- Do NOT invent data. Do NOT call rule-based findings "AI predictions".
- Return ONLY a valid JSON array of objects. Do not wrap it in an object. Do not include markdown code blocks like ```json.
The JSON array must have exactly this structure:
[
  {{
    "title": "Short headline",
    "category": "performance",
    "priority": "HIGH",
    "evidence": "19 of 19 requests returned 5xx on /api/checkout/process",
    "recommendation": "Review the checkout service logs and upstream dependencies",
    "estimated_impact": "Restores checkout availability"
  }}
]
The allowed values for 'category' are: performance, reliability, cost, security, traffic.
The allowed values for 'priority' are: HIGH, MEDIUM, LOW.
"""),
    ("human", """Telemetry for project {project_id} over {window}:
## Summary
{summary_json}
## Endpoints
{endpoints_json}
## Alerts
{alerts_json}

Generate the JSON array of suggestions now.""")
])

def _get_llm():
    if settings.AI_PROVIDER == "gemini":
        from langchain_google_genai import ChatGoogleGenerativeAI
        return ChatGoogleGenerativeAI(model=settings.AI_MODEL, google_api_key=settings.GOOGLE_API_KEY, temperature=0.2)
    else:
        from langchain_ollama import ChatOllama
        return ChatOllama(model=settings.AI_MODEL, base_url=settings.OLLAMA_BASE_URL, temperature=0.2)

def generate_suggestions(project_id, window, summary, endpoints, alerts):
    try:
        llm = _get_llm()
        parser = JsonOutputParser()
        chain = PROMPT | llm | parser
        
        # The LLM will return a JSON array of dictionaries
        result_list = chain.invoke({
            "project_id": project_id, "window": window,
            "summary_json": json.dumps(summary, default=str),
            "endpoints_json": json.dumps(endpoints[:5], default=str),
            "alerts_json": json.dumps(alerts, default=str),
        })
        
        # Convert the dictionaries into Pydantic models
        suggestions = [Suggestion(**item) for item in result_list]
        
        return SuggestionsResponse(
            project_id=project_id,
            window=window,
            generated_at=datetime.now(timezone.utc).isoformat(),
            provider=settings.AI_PROVIDER,
            model=settings.AI_MODEL,
            suggestions=suggestions,
            summary_note=f"AI generated {len(suggestions)} suggestions based on the telemetry."
        )
    except Exception as e:
        return SuggestionsResponse(
            project_id=project_id, window=window, generated_at=datetime.now(timezone.utc).isoformat(),
            provider=settings.AI_PROVIDER, model=settings.AI_MODEL,
            suggestions=[Suggestion(title="AI Parsing Error", category="reliability", priority="LOW", evidence=str(e)[:150], recommendation="Check the LLM output format. It might not have returned valid JSON.", estimated_impact="N/A")],
            summary_note=f"Error: {str(e)[:150]}"
        )
