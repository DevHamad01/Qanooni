from __future__ import annotations

from fastapi import APIRouter

from app.core.config import get_settings
from app.llm.factory import get_llm_provider
from app.llm.prompts import PROMPT_VERSION
from app.rag.ingest import index_status

router = APIRouter(tags=["health"])


@router.get("/health")
async def health() -> dict:
    s = get_settings()
    idx = index_status()
    return {
        "status": "ok",
        "llm_configured": get_llm_provider().configured,
        "llm": {"provider": s.llm_provider, "model": s.llm_model, "fast_model": s.llm_fast_model},
        "index": {"ready": idx["ready"], "chunks": idx["chunks"], "laws": idx["laws"]},
        "embedding_model": s.embedding_model,
        "reranker": s.rerank_model if s.rerank_enabled else None,
        "prompt_version": PROMPT_VERSION,
        "auth": {"firebase": bool(s.firebase_project_id), "required": s.auth_required},
    }
