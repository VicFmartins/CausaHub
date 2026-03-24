"""
Structured JSON logging for AI provider calls.
"""

import json
import time
from contextlib import asynccontextmanager
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, AsyncGenerator, Optional

from app.core.config import settings


def _ensure_log_dir() -> None:
    Path(settings.log_dir).mkdir(parents=True, exist_ok=True)


def write_ai_log(
    *,
    endpoint: str,
    request_id: Optional[str],
    prompt_tokens: int,
    response_tokens: int,
    latency_ms: float,
    status: str,
    error: Optional[str] = None,
    extra: Optional[dict[str, Any]] = None,
) -> None:
    _ensure_log_dir()

    entry: dict[str, Any] = {
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "endpoint": endpoint,
        "request_id": request_id,
        "prompt_tokens": prompt_tokens,
        "response_tokens": response_tokens,
        "latency_ms": round(latency_ms, 2),
        "status": status,
    }
    if error:
        entry["error"] = error
    if extra:
        entry.update(extra)

    with open(settings.log_file, "a", encoding="utf-8") as file:
        file.write(json.dumps(entry, ensure_ascii=False) + "\n")


@asynccontextmanager
async def ai_call_context(
    endpoint: str,
    request_id: Optional[str] = None,
) -> AsyncGenerator[dict[str, Any], None]:
    ctx: dict[str, Any] = {
        "prompt_tokens": 0,
        "response_tokens": 0,
        "status": "ok",
        "error": None,
    }
    started_at = time.perf_counter()
    try:
        yield ctx
    except Exception as exc:
        ctx["status"] = "error"
        ctx["error"] = str(exc)
        raise
    finally:
        write_ai_log(
            endpoint=endpoint,
            request_id=request_id,
            prompt_tokens=ctx.get("prompt_tokens", 0),
            response_tokens=ctx.get("response_tokens", 0),
            latency_ms=(time.perf_counter() - started_at) * 1000,
            status=ctx.get("status", "ok"),
            error=ctx.get("error"),
        )


def read_today_logs() -> list[dict[str, Any]]:
    _ensure_log_dir()
    log_path = Path(settings.log_file)
    if not log_path.exists():
        return []

    today = datetime.now(timezone.utc).date().isoformat()
    entries: list[dict[str, Any]] = []

    with open(log_path, encoding="utf-8") as file:
        for line in file:
            line = line.strip()
            if not line:
                continue
            try:
                entry = json.loads(line)
            except json.JSONDecodeError:
                continue

            if entry.get("timestamp", "").startswith(today):
                entries.append(entry)

    return entries


def compute_log_summary(entries: list[dict[str, Any]]) -> dict[str, Any]:
    if not entries:
        return {
            "date": datetime.now(timezone.utc).date().isoformat(),
            "total_calls": 0,
            "successful_calls": 0,
            "failed_calls": 0,
            "total_prompt_tokens": 0,
            "total_response_tokens": 0,
            "avg_latency_ms": 0.0,
            "p95_latency_ms": 0.0,
            "by_endpoint": {},
        }

    total_calls = len(entries)
    successful_calls = sum(1 for entry in entries if entry.get("status") == "ok")
    failed_calls = total_calls - successful_calls
    total_prompt_tokens = sum(entry.get("prompt_tokens", 0) for entry in entries)
    total_response_tokens = sum(
        entry.get("response_tokens", 0) for entry in entries
    )
    latencies = sorted(entry.get("latency_ms", 0.0) for entry in entries)
    p95_index = max(0, int(total_calls * 0.95) - 1)

    by_endpoint: dict[str, Any] = {}
    for entry in entries:
        endpoint = entry.get("endpoint", "unknown")
        if endpoint not in by_endpoint:
            by_endpoint[endpoint] = {"calls": 0, "errors": 0, "total_tokens": 0}
        by_endpoint[endpoint]["calls"] += 1
        if entry.get("status") != "ok":
            by_endpoint[endpoint]["errors"] += 1
        by_endpoint[endpoint]["total_tokens"] += entry.get(
            "prompt_tokens",
            0,
        ) + entry.get("response_tokens", 0)

    return {
        "date": datetime.now(timezone.utc).date().isoformat(),
        "total_calls": total_calls,
        "successful_calls": successful_calls,
        "failed_calls": failed_calls,
        "total_prompt_tokens": total_prompt_tokens,
        "total_response_tokens": total_response_tokens,
        "avg_latency_ms": round(sum(latencies) / total_calls, 2),
        "p95_latency_ms": round(latencies[p95_index], 2),
        "by_endpoint": by_endpoint,
    }
