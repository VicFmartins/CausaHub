from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    app_name: str = "CausaHub AI Service"
    app_version: str = "0.1.0"
    debug: bool = False
    host: str = "0.0.0.0"
    port: int = 8000

    gemini_api_key: Optional[str] = None
    gemini_model: str = "gemini-1.5-flash"

    cors_origins: str = "http://localhost:3001"
    internal_service_token: Optional[str] = None

    log_dir: str = "logs"

    @property
    def log_file(self) -> str:
        return f"{self.log_dir}/ai_calls.jsonl"

    @property
    def cors_origins_list(self) -> list[str]:
        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]


settings = Settings()
