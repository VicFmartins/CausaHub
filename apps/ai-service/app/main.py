"""
CausaHub AI Service application.
"""

import json
import logging
import time
from contextlib import asynccontextmanager
from pathlib import Path
from uuid import uuid4

from fastapi import FastAPI, Request
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.routers import edital, health

logging.basicConfig(
    level=logging.DEBUG if settings.debug else logging.INFO,
    format="%(asctime)s %(levelname)s [%(name)s] %(message)s",
)
logger = logging.getLogger("causahub.ai")


@asynccontextmanager
async def lifespan(app: FastAPI):
    Path(settings.log_dir).mkdir(parents=True, exist_ok=True)
    logger.info("CausaHub AI Service v%s starting", settings.app_version)
    logger.info("AI call logs -> %s", settings.log_file)
    logger.info(
        "Gemini model: %s | Key configured: %s",
        settings.gemini_model,
        "YES" if settings.gemini_api_key else "NO",
    )
    yield
    logger.info("AI Service shutting down")


app = FastAPI(
    title=settings.app_name,
    description="""
Secure AI service for CausaHub.

- analyzes edital text or public PDF URLs
- computes adherence score for NGO context
- keeps structured provider-side logs
    """,
    version=settings.app_version,
    lifespan=lifespan,
    docs_url="/docs",
    redoc_url="/redoc",
)


@app.middleware("http")
async def request_logging_middleware(request: Request, call_next):
    request_id = request.headers.get("X-Request-Id") or str(uuid4())
    request.state.request_id = request_id
    started_at = time.perf_counter()

    try:
        response = await call_next(request)
    except Exception:
        logger.exception(
            json.dumps(
                {
                    "type": "request_error",
                    "request_id": request_id,
                    "method": request.method,
                    "path": request.url.path,
                    "duration_ms": round(
                        (time.perf_counter() - started_at) * 1000,
                        2,
                    ),
                }
            )
        )
        raise

    response.headers["X-Request-Id"] = request_id

    logger.info(
        json.dumps(
            {
                "type": "request",
                "request_id": request_id,
                "method": request.method,
                "path": request.url.path,
                "status_code": response.status_code,
                "duration_ms": round((time.perf_counter() - started_at) * 1000, 2),
            }
        )
    )

    return response


app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(health.router)
app.include_router(edital.router)


@app.get("/", include_in_schema=False)
async def root():
    return {
        "service": settings.app_name,
        "version": settings.app_version,
        "docs": "/docs",
        "health": "/health",
    }


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug,
        log_level="debug" if settings.debug else "info",
    )
