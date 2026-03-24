from datetime import datetime, timezone

from fastapi import APIRouter

from app.core.config import settings
from app.models.schemas import HealthResponse
from app.services.gemini_service import gemini_service

router = APIRouter(tags=["health"])


@router.get("/health", response_model=HealthResponse, summary="Health check do serviço e do Gemini")
async def health_check() -> HealthResponse:
    gemini_status = await gemini_service.health_check()
    return HealthResponse(
        status="ok",
        service=settings.app_name,
        version=settings.app_version,
        timestamp=datetime.now(timezone.utc).isoformat(),
        gemini=gemini_status,
    )
