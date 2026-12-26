from __future__ import annotations

from fastapi import Request

from app.core.errors import LLMNotConfiguredError
from app.llm.factory import get_llm_provider


def get_graph(request: Request):
    return request.app.state.graph


def require_llm() -> None:
    if not get_llm_provider().configured:
        raise LLMNotConfiguredError()
