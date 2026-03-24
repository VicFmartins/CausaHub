"""
gemini_service.py — Integration with Google Gemini API for edital analysis.
"""

import json
import re
import textwrap
from typing import Any

import google.generativeai as genai

from app.core.config import settings
from app.models.schemas import EditalAnalysisResponse


# ─── Prompt ───────────────────────────────────────────────────────────────────

SYSTEM_INSTRUCTION = textwrap.dedent("""
    Você é um especialista em editais e chamamentos públicos para ONGs brasileiras.
    Sua função é analisar editais e extrair informações estruturadas com precisão.
    Sempre responda em português brasileiro.
    Seja preciso, objetivo e baseie-se apenas no texto fornecido.
    Quando uma informação não estiver disponível no texto, use "Não informado".
""").strip()

ANALYSIS_PROMPT_TEMPLATE = textwrap.dedent("""
    Analise o edital abaixo e retorne um JSON com exatamente esta estrutura:

    {{
      "title": "título completo do edital",
      "organization": "órgão/entidade que lançou o edital",
      "deadline": "prazo de submissão (formato YYYY-MM-DD se possível, senão texto original)",
      "total_budget": "valor total disponível (ex: R$ 500.000,00)",
      "eligible_areas": ["área 1", "área 2"],
      "required_documents": ["documento 1", "documento 2"],
      "eligibility_criteria": ["critério 1", "critério 2"],
      "adherence_score": <número inteiro 0-100>,
      "adherence_reasons": ["razão 1", "razão 2"],
      "summary": "resumo executivo do edital em 3 a 5 frases",
      "recommended_actions": ["ação 1", "ação 2", "ação 3"]
    }}

    {context_block}

    Regras para adherence_score:
    - 0-30: A ONG claramente não se enquadra nos critérios
    - 31-60: Enquadramento parcial, com barreiras significativas
    - 61-85: Bom enquadramento, pequenos ajustes necessários
    - 86-100: Excelente aderência, ONG perfeitamente alinhada

    TEXTO DO EDITAL:
    ---
    {edital_text}
    ---

    Retorne APENAS o JSON, sem texto adicional, sem markdown, sem explicações.
""").strip()


def _build_context_block(org_context: str | None) -> str:
    if not org_context:
        return (
            "Contexto da ONG: não fornecido. "
            "Calcule adherence_score com base nos critérios gerais do edital."
        )
    return f"Contexto da ONG solicitante: {org_context}"


def _extract_json(text: str) -> dict[str, Any]:
    """Extract JSON from Gemini response, handling markdown fences."""
    text = text.strip()
    # Remove markdown code fences if present
    text = re.sub(r"^```(?:json)?\s*", "", text, flags=re.MULTILINE)
    text = re.sub(r"\s*```$", "", text, flags=re.MULTILINE)
    text = text.strip()
    try:
        return json.loads(text)
    except json.JSONDecodeError as exc:
        raise ValueError(
            f"Gemini retornou uma resposta que não é um JSON válido. "
            f"Trecho recebido: {text[:200]!r}"
        ) from exc


# ─── Service ──────────────────────────────────────────────────────────────────

class GeminiService:
    def __init__(self) -> None:
        self._model: genai.GenerativeModel | None = None
        self._configured = False

    def _ensure_configured(self) -> None:
        if self._configured:
            return
        if not settings.gemini_api_key:
            raise RuntimeError(
                "GEMINI_API_KEY não configurada. "
                "Adicione-a ao .env para usar o serviço de IA."
            )
        genai.configure(api_key=settings.gemini_api_key)
        self._model = genai.GenerativeModel(
            model_name=settings.gemini_model,
            system_instruction=SYSTEM_INSTRUCTION,
            generation_config=genai.GenerationConfig(
                temperature=0.1,       # low temp for factual extraction
                top_p=0.95,
                max_output_tokens=4096,
            ),
        )
        self._configured = True

    async def analyze_edital(
        self,
        edital_text: str,
        organization_context: str | None = None,
    ) -> tuple[EditalAnalysisResponse, int, int]:
        """
        Analyzes an edital text using Gemini.

        Returns:
            (EditalAnalysisResponse, prompt_tokens, response_tokens)
        """
        self._ensure_configured()
        assert self._model is not None

        prompt = ANALYSIS_PROMPT_TEMPLATE.format(
            context_block=_build_context_block(organization_context),
            edital_text=edital_text,
        )

        response = await self._model.generate_content_async(prompt)

        # Token usage
        prompt_tokens = 0
        response_tokens = 0
        if response.usage_metadata:
            prompt_tokens = response.usage_metadata.prompt_token_count or 0
            response_tokens = response.usage_metadata.candidates_token_count or 0

        raw_text = response.text
        data = _extract_json(raw_text)

        # Enforce types and clamp score
        data["adherence_score"] = max(0, min(100, int(round(float(data.get("adherence_score", 0))))))
        for list_field in ["eligible_areas", "required_documents", "eligibility_criteria",
                            "adherence_reasons", "recommended_actions"]:
            if not isinstance(data.get(list_field), list):
                data[list_field] = []

        result = EditalAnalysisResponse(**data)
        return result, prompt_tokens, response_tokens

    async def health_check(self) -> dict[str, str]:
        """Ping Gemini with a minimal request to verify the API key works."""
        try:
            self._ensure_configured()
            assert self._model is not None
            response = await self._model.generate_content_async("Responda apenas: ok")
            text = response.text.strip().lower()
            return {
                "status": "ok" if "ok" in text else "degraded",
                "model": settings.gemini_model,
            }
        except RuntimeError as e:
            return {"status": "not_configured", "detail": str(e)}
        except Exception as e:
            return {"status": "error", "detail": str(e)[:200]}


# Singleton
gemini_service = GeminiService()
