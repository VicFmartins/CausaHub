import hmac

from fastapi import Header, HTTPException, status

from app.core.config import settings


async def verify_internal_service_token(
    x_internal_service_token: str | None = Header(
        default=None,
        alias="X-Internal-Service-Token",
    ),
) -> None:
    if not settings.internal_service_token:
        raise HTTPException(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            detail="AI service internal token is not configured",
        )

    if not hmac.compare_digest(
        x_internal_service_token,
        settings.internal_service_token,
    ):
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Unauthorized AI service request",
        )
