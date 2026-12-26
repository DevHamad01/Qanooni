from __future__ import annotations

import pytest
from langchain_core.language_models.fake_chat_models import FakeListChatModel
from langchain_core.runnables import RunnableWithFallbacks

from app.agent.nodes import _correct_language
from app.core.config import Settings
from app.core.errors import LLMNotConfiguredError
from app.llm import factory
from app.llm.factory import LLMProvider

MODELS = {
    "llm_main_models": ["groq:openai/gpt-oss-120b", "google_genai:gemini-3.5-flash-lite"],
    "llm_fast_models": ["groq:openai/gpt-oss-20b", "google_genai:gemini-3.5-flash-lite"],
    "llm_vision_models": ["google_genai:gemini-3.5-flash"],
}


def _settings(**kw) -> Settings:
    return Settings(_env_file=None, **({"groq_api_key": None, "google_api_key": None} | MODELS | kw))


def test_candidates_skip_providers_without_keys():
    only_gemini = LLMProvider(_settings(google_api_key="g-key"))
    assert only_gemini.configured
    assert only_gemini.candidates("main") == [("google_genai", "gemini-3.5-flash-lite")]

    only_groq = LLMProvider(_settings(groq_api_key="gsk-key"))
    assert only_groq.candidates("main") == [("groq", "openai/gpt-oss-120b")]
    with pytest.raises(LLMNotConfiguredError):  # no vision-capable provider configured
        only_groq.get("vision")

    placeholder = LLMProvider(_settings(groq_api_key="your_groq_api_key_here"))
    assert not placeholder.configured


def test_both_keys_build_a_failover_chain():
    p = LLMProvider(_settings(groq_api_key="gsk-key", google_api_key="g-key"))
    chain = p.get("main")
    assert isinstance(chain, RunnableWithFallbacks)
    assert len(chain.fallbacks) == 1
    assert p.describe()["main"] == ["groq:openai/gpt-oss-120b", "google_genai:gemini-3.5-flash-lite"]


class _Down(FakeListChatModel):
    def _call(self, *args, **kwargs):
        raise ConnectionError("provider outage")


async def test_failover_to_next_provider_on_error(monkeypatch):
    def fake_build(settings, provider, model, **kw):
        return _Down(responses=["x"]) if provider == "groq" else FakeListChatModel(responses=[f"from {model}"])

    monkeypatch.setattr(factory, "_build", fake_build)
    p = LLMProvider(_settings(groq_api_key="gsk-key", google_api_key="g-key"))
    assert (await p.get("main").ainvoke("hi")).text == "from gemini-3.5-flash-lite"


@pytest.mark.parametrize(
    ("text", "predicted", "expected"),
    [
        ("mera landlord deposit wapas nahi kar raha", "urdu", "roman_urdu"),
        ("میرا مالک مکان ڈپازٹ واپس نہیں کر رہا", "english", "urdu"),
        ("What is section 420?", "english", "english"),
        ("khula kaise lein", "roman_urdu", "roman_urdu"),
    ],
)
def test_language_correction(text, predicted, expected):
    assert _correct_language(text, predicted) == expected
