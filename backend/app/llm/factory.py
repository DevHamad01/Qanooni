"""LLM factory.

Principles applied here:
* Provider-agnostic: models are created through ``init_chat_model`` so switching Groq -> OpenAI/
  Anthropic is a config change, not a code change.
* Model routing: a small, fast model does routing/rewriting/grading; the large model writes answers.
* Resilience: bounded retries + timeouts and an optional fallback model.
"""

from __future__ import annotations

import logging
from functools import lru_cache
from typing import Literal

from langchain.chat_models import init_chat_model
from langchain_core.language_models import BaseChatModel
from langchain_core.runnables import Runnable

from app.core.config import Settings, get_settings
from app.core.errors import LLMNotConfiguredError

logger = logging.getLogger(__name__)

ModelKind = Literal["main", "fast", "vision"]


def _build(settings: Settings, model: str, *, temperature: float, max_tokens: int) -> BaseChatModel:
    kwargs: dict = {
        "model": model,
        "model_provider": settings.llm_provider,
        "temperature": temperature,
        "max_tokens": max_tokens,
        "timeout": settings.llm_timeout_s,
        "max_retries": settings.llm_max_retries,
    }
    if settings.llm_provider == "groq":
        kwargs["api_key"] = settings.groq_api_key
    return init_chat_model(**kwargs)


class LLMProvider:
    """Hands out configured chat models. Swappable in tests via ``set_llm_provider``."""

    def __init__(self, settings: Settings | None = None):
        self.settings = settings or get_settings()

    @property
    def configured(self) -> bool:
        return self.settings.llm_configured

    def get(self, kind: ModelKind = "main", *, temperature: float | None = None) -> Runnable:
        if not self.configured:
            raise LLMNotConfiguredError()
        s = self.settings
        temp = s.llm_temperature if temperature is None else temperature
        if kind == "fast":
            return _build(s, s.llm_fast_model, temperature=0.0, max_tokens=1024)
        if kind == "vision":
            return _build(s, s.llm_vision_model, temperature=0.0, max_tokens=4096)
        primary = _build(s, s.llm_model, temperature=temp, max_tokens=s.llm_max_tokens)
        return primary

    def get_main_with_fallback(self, *, temperature: float | None = None) -> Runnable:
        primary = self.get("main", temperature=temperature)
        s = self.settings
        if s.llm_fallback_model and s.llm_fallback_model != s.llm_model:
            fallback = _build(
                s,
                s.llm_fallback_model,
                temperature=s.llm_temperature if temperature is None else temperature,
                max_tokens=s.llm_max_tokens,
            )
            return primary.with_fallbacks([fallback])
        return primary


_provider: LLMProvider | None = None


def get_llm_provider() -> LLMProvider:
    global _provider
    if _provider is None:
        _provider = LLMProvider()
    return _provider


def set_llm_provider(provider: LLMProvider | None) -> None:
    """Dependency-injection hook (used by tests and evals)."""
    global _provider
    _provider = provider
    _cached_structured.cache_clear()


@lru_cache(maxsize=32)
def _cached_structured(kind: str, schema: type) -> Runnable:  # pragma: no cover - thin cache
    return get_llm_provider().get(kind).with_structured_output(schema)  # type: ignore[arg-type]


def structured_llm(schema: type, kind: ModelKind = "fast") -> Runnable:
    """A model that returns instances of ``schema`` (Pydantic) via tool/JSON calling."""
    return _cached_structured(kind, schema)
