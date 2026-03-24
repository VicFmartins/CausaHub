from fastapi import APIRouter, Depends, HTTPException, Request, Response, status

from app.core.logging import ai_call_context, compute_log_summary, read_today_logs
from app.core.security import verify_internal_service_token
from app.models.schemas import (
    EditalAnalysisRequest,
    EditalAnalysisResponse,
    LogSummaryResponse,
)
from app.services.document_service import extract_text_from_url, truncate_text
from app.services.gemini_service import gemini_service

router = APIRouter(
    prefix="/ai",
    tags=["ai"],
    dependencies=[Depends(verify_internal_service_token)],
)

_ENDPOINT_ANALYZE = "/ai/edital/analyze"


@router.post(
    "/edital/analyze",
    response_model=EditalAnalysisResponse,
    summary="Analyze an edital with Gemini",
)
async def analyze_edital(
    payload: EditalAnalysisRequest,
    request: Request,
    response: Response,
) -> EditalAnalysisResponse:
    if not payload.text and not payload.pdf_url:
        raise HTTPException(
            status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
            detail="Provide edital text or a public PDF URL",
        )

    async with ai_call_context(
        _ENDPOINT_ANALYZE,
        getattr(request.state, "request_id", None),
    ) as ctx:
        if payload.pdf_url:
            try:
                raw_text = await extract_text_from_url(payload.pdf_url)
            except ValueError as exc:
                ctx["status"] = "error"
                ctx["error"] = str(exc)
                raise HTTPException(
                    status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                    detail=str(exc),
                )
            except Exception as exc:
                ctx["status"] = "error"
                ctx["error"] = str(exc)
                raise HTTPException(
                    status_code=status.HTTP_502_BAD_GATEWAY,
                    detail=f"Failed to download PDF: {exc}",
                )
        else:
            raw_text = payload.text or ""

        edital_text = truncate_text(raw_text)
        if len(edital_text.strip()) < 50:
            ctx["status"] = "error"
            ctx["error"] = "Text too short"
            raise HTTPException(
                status_code=status.HTTP_422_UNPROCESSABLE_ENTITY,
                detail="Edict text must contain at least 50 characters",
            )

        try:
            result, prompt_tokens, response_tokens = (
                await gemini_service.analyze_edital(
                    edital_text=edital_text,
                    organization_context=payload.organization_context,
                )
            )
        except RuntimeError as exc:
            ctx["status"] = "error"
            ctx["error"] = str(exc)
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=str(exc),
            )
        except Exception as exc:
            ctx["status"] = "error"
            ctx["error"] = str(exc)
            raise HTTPException(
                status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                detail=f"Gemini analysis failed: {exc}",
            )

        ctx["prompt_tokens"] = prompt_tokens
        ctx["response_tokens"] = response_tokens
        response.headers["X-Prompt-Tokens"] = str(prompt_tokens)
        response.headers["X-Response-Tokens"] = str(response_tokens)

    return result


@router.get(
    "/logs/summary",
    response_model=LogSummaryResponse,
    summary="Return today AI provider metrics",
)
async def logs_summary() -> LogSummaryResponse:
    entries = read_today_logs()
    summary = compute_log_summary(entries)
    return LogSummaryResponse(**summary)
