from typing import Any, Optional
from pydantic import BaseModel, Field, HttpUrl


# ─── Edital Analysis ─────────────────────────────────────────────────────────

class EditalAnalysisRequest(BaseModel):
    text: Optional[str] = Field(
        default=None,
        description="Texto completo do edital",
        examples=["EDITAL DE CHAMAMENTO PÚBLICO Nº 01/2026..."],
    )
    pdf_url: Optional[str] = Field(
        default=None,
        description="URL pública de um PDF do edital",
        examples=["https://example.com/edital.pdf"],
    )
    organization_context: Optional[str] = Field(
        default=None,
        description="Contexto da ONG (área de atuação, localidade) para calcular aderência",
        examples=["ONG de proteção animal, atuação em São Paulo"],
    )

    model_config = {
        "json_schema_extra": {
            "example": {
                "text": "EDITAL DE CHAMAMENTO PÚBLICO...",
                "organization_context": "ONG de educação infantil, Recife-PE",
            }
        }
    }


class EditalAnalysisResponse(BaseModel):
    title: str = Field(description="Título do edital")
    organization: str = Field(description="Órgão ou entidade que lançou o edital")
    deadline: str = Field(description="Prazo de submissão (formato ISO 8601 se possível)")
    total_budget: str = Field(description="Valor total disponível no edital")
    eligible_areas: list[str] = Field(description="Áreas temáticas elegíveis")
    required_documents: list[str] = Field(description="Documentos exigidos para inscrição")
    eligibility_criteria: list[str] = Field(description="Critérios de elegibilidade das organizações")
    adherence_score: int = Field(ge=0, le=100, description="Score de aderência 0–100")
    adherence_reasons: list[str] = Field(description="Motivos do score de aderência")
    summary: str = Field(description="Resumo executivo do edital em 3–5 frases")
    recommended_actions: list[str] = Field(description="Próximos passos recomendados para a ONG")


# ─── Health ───────────────────────────────────────────────────────────────────

class HealthResponse(BaseModel):
    status: str
    service: str
    version: str
    timestamp: str
    gemini: dict[str, str]


# ─── Logs ────────────────────────────────────────────────────────────────────

class LogSummaryResponse(BaseModel):
    date: str
    total_calls: int
    successful_calls: int
    failed_calls: int
    total_prompt_tokens: int
    total_response_tokens: int
    avg_latency_ms: float
    p95_latency_ms: float
    by_endpoint: dict[str, Any]
