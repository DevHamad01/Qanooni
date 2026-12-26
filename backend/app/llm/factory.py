"""LLM factory.

Principles applied here:
* Provider-agnostic: models are created through ``init_chat_model`` from ``"provider:model"`` specs, so
  adding or swapping a provider (Groq, Google Gemini, OpenAI, ...) is a config change, not a code change.
* Model routing: a small, fast model does routing/rewriting/grading; the large model writes answers;
  a multimodal model does OCR.
* Resilience: every role is a chain of candidates across providers. Each is tried with a bounded
  timeout/retry budget and on failure (outage, rate limit, model removed) the next provider takes over
  via ``Runnable.with_fallbacks``. Structured-output chains fail over the same way.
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

_MAX_TOKENS: dict[str, int | None] = {"fast": 1024, "vision": 4096, "main": None}


def _build(settings: Settings, provider: str, model: str, *, temperature: float, max_tokens: int) -> BaseChatModel:
    kwargs: dict = {
        "model": model,
        "model_provider": provider,
        "temperature": temperature,
        "timeout": settings.llm_timeout_s,
        "max_retries": settings.llm_max_retries,
    }
    key = settings.provider_key(provider)
    if provider == "groq":
        kwargs |= {"api_key": key, "max_tokens": max_tokens}
        if model.startswith("openai/gpt-oss"):
            # reasoning models: keep the hidden chain-of-thought short so it doesn't eat the token budget
            kwargs |= {"reasoning_effort": "low", "max_tokens": max_tokens + 1024}
    elif provider == "google_genai":
        # thinking tokens count against max_output_tokens on Gemini, so leave headroom
        kwargs |= {"google_api_key": key, "max_output_tokens": max_tokens + 2048}
    else:
        kwargs["max_tokens"] = max_tokens
    return init_chat_model(**kwargs)


class LLMProvider:
    """Hands out configured chat models. Swappable in tests via ``set_llm_provider``."""

    def __init__(self, settings: Settings | None = None):
        self.settings = settings or get_settings()

    @property
    def configured(self) -> bool:
        return self.settings.llm_configured

    def candidates(self, kind: ModelKind) -> list[tuple[str, str]]:
        s = self.settings
        specs = {"main": s.llm_main_models, "fast": s.llm_fast_models, "vision": s.llm_vision_models}[kind]
        return s.available_models(specs)

    def models(self, kind: ModelKind = "main", *, temperature: float | None = None) -> list[BaseChatModel]:
        if not self.configured:
            raise LLMNotConfiguredError()
        s = self.settings
        cands = self.candidates(kind)
        if not cands:
            raise LLMNotConfiguredError(f"No model with a configured API key for the '{kind}' role.")
        temp = 0.0 if kind != "main" else (s.llm_temperature if temperature is None else temperature)
        max_tokens = _MAX_TOKENS[kind] or s.llm_max_tokens
        return [_build(s, p, m, temperature=temp, max_tokens=max_tokens) for p, m in cands]

    def get(self, kind: ModelKind = "main", *, temperature: float | None = None) -> Runnable:
        """The model for ``kind`` with automatic cross-provider failover."""
        primary, *rest = self.models(kind, temperature=temperature)
        return primary.with_fallbacks(rest) if rest else primary

    # kept for call-site readability: the main model always fails over now
    def get_main_with_fallback(self, *, temperature: float | None = None) -> Runnable:
        return self.get("main", temperature=temperature)

    def structured(self, schema: type, kind: ModelKind = "fast") -> Runnable:
        primary, *rest = [m.with_structured_output(schema) for m in self.models(kind)]
        return primary.with_fallbacks(rest) if rest else primary

    def describe(self) -> dict:
        return {kind: [f"{p}:{m}" for p, m in self.candidates(kind)] for kind in ("main", "fast", "vision")}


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
    return get_llm_provider().structured(schema, kind)  # type: ignore[arg-type]


def structured_llm(schema: type, kind: ModelKind = "fast") -> Runnable:
    """A model that returns instances of ``schema`` (Pydantic), failing over across providers."""
    return _cached_structured(kind, schema)
