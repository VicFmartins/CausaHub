"""
Entry point shim — the app has been refactored into app/main.py.
Run with: uvicorn app.main:app --reload
"""
from app.main import app  # noqa: F401

if __name__ == "__main__":
    import uvicorn
    from app.core.config import settings
    uvicorn.run("app.main:app", host=settings.host, port=settings.port, reload=True)
