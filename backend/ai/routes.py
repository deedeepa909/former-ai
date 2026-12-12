"""FastAPI routes for AgriPulse AI Assistant & RAG."""

import json
from pathlib import Path
import time
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import StreamingResponse
from ai.gemini_service import (
    get_gemini_config,
    is_gemini_configured,
    stream_gemini_response,
)
from ai.market_tools import build_allowlist_actions
from ai.prompt_builder import build_grounded_prompt
from ai.rag_service import RagService
from ai.schemas import ChatRequest, HealthResponse

router = APIRouter(prefix="/api/ai", tags=["AgriPulse AI"])

KNOWLEDGE_DIR = Path(__file__).resolve().parent.parent / "knowledge"
rag_service = RagService(KNOWLEDGE_DIR)

# Simple in-memory per-IP rate limiter (30 requests / 60s)
_RATE_BUCKETS: dict[str, list[float]] = {}
RATE_LIMIT = 30
RATE_WINDOW_SEC = 60.0


def _check_rate_limit(client_ip: str) -> None:
    now = time.time()
    bucket = [t for t in _RATE_BUCKETS.get(client_ip, []) if now - t < RATE_WINDOW_SEC]
    if len(bucket) >= RATE_LIMIT:
        raise HTTPException(status_code=429, detail="Rate limit exceeded. Please wait.")
    bucket.append(now)
    _RATE_BUCKETS[client_ip] = bucket


@router.get("/health", response_model=HealthResponse)
def ai_health() -> HealthResponse:
    connected = is_gemini_configured()
    _, model = get_gemini_config()
    return HealthResponse(
        status="ok",
        gemini_connected=connected,
        rag_ready=rag_service.store.count() > 0,
        indexed_chunks=rag_service.store.count(),
        model=model if connected else None,
        message=(
            f"Gemini ({model}) and RAG ready."
            if connected
            else "GEMINI_API_KEY not configured in backend/.env. RAG & deterministic tools active."
        ),
    )


@router.post("/rag/reindex")
def reindex_rag() -> dict[str, int | str]:
    count = rag_service.reindex()
    return {"status": "reindexed", "indexed_chunks": count}


@router.post("/chat/stream")
def chat_stream(payload: ChatRequest, request: Request) -> StreamingResponse:
    client_ip = request.client.host if request.client else "local"
    _check_rate_limit(client_ip)

    commodity = str(payload.dashboard_context.get("commodity", "Tomato"))
    market = str(payload.dashboard_context.get("market", "Davanagere"))

    citations = rag_service.retrieve(
        payload.message, commodity=commodity, market=market, top_k=3
    )
    actions = build_allowlist_actions(payload.message)
    history_dicts = [{"role": h.role, "content": h.content} for h in payload.history]

    system_inst, user_prompt, tool_results = build_grounded_prompt(
        message=payload.message,
        language=payload.language,
        history=history_dicts,
        dashboard_context=payload.dashboard_context,
        rag_citations=citations,
    )

    def event_generator():
        yield f"data: {json.dumps({'type': 'citations', 'citations': citations})}\n\n"
        if actions:
            yield f"data: {json.dumps({'type': 'actions', 'actions': actions})}\n\n"
        for event in stream_gemini_response(system_inst, user_prompt, tool_results):
            yield f"data: {json.dumps(event)}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")
