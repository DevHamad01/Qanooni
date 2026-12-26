"""Deterministic fake LLMs so the graph and API can be tested offline (no API key, no network)."""

from __future__ import annotations

from collections.abc import Callable
from typing import Any

from langchain_core.language_models import BaseChatModel
from langchain_core.messages import AIMessage, AIMessageChunk, BaseMessage
from langchain_core.outputs import ChatGeneration, ChatGenerationChunk, ChatResult
from langchain_core.runnables import RunnableLambda

from app.agent.schemas import QueryAnalysis, RelevanceGrade, SearchRewrite
from app.core.config import get_settings
from app.documents.schemas import DocumentAnalysis, RedFlag
from app.llm.factory import LLMProvider


class FakeChatModel(BaseChatModel):
    reply: str = "Under section 154 CrPC the police must register your FIR [1]."
    structured: dict[Any, Callable[[list[BaseMessage]], Any]] = {}
    calls: list[list[BaseMessage]] = []

    @property
    def _llm_type(self) -> str:
        return "fake"

    def _generate(self, messages, stop=None, run_manager=None, **kwargs) -> ChatResult:
        self.calls.append(messages)
        return ChatResult(generations=[ChatGeneration(message=AIMessage(content=self.reply))])

    def _stream(self, messages, stop=None, run_manager=None, **kwargs):
        self.calls.append(messages)
        for word in self.reply.split(" "):
            chunk = ChatGenerationChunk(message=AIMessageChunk(content=word + " "))
            if run_manager:
                run_manager.on_llm_new_token(word + " ", chunk=chunk)
            yield chunk

    def with_structured_output(self, schema, **kwargs):  # type: ignore[override]
        handler = self.structured[schema]
        return RunnableLambda(lambda msgs: handler(msgs))


def default_analysis(msgs) -> QueryAnalysis:
    text = str(msgs[-1].content).lower()
    if "recipe" in text:
        return QueryAnalysis(language="english", intent="out_of_scope", standalone_question=text, search_queries=[])
    return QueryAnalysis(
        language="english",
        intent="legal_question",
        legal_category="Criminal",
        standalone_question="How do I get an FIR registered if the police refuse?",
        search_queries=["police refuse to register FIR section 154 CrPC", "Justice of the Peace 22-A"],
    )


def grade_all(msgs) -> RelevanceGrade:
    return RelevanceGrade(relevant_ids=[0, 1, 2])


def fake_document_analysis(msgs) -> DocumentAnalysis:
    return DocumentAnalysis(
        document_type="Tenancy agreement",
        parties=["Landlord", "Tenant"],
        summary="A one-year rental agreement.",
        key_points=["Rent Rs 50,000 per month"],
        red_flags=[RedFlag(issue="Deposit non-refundable", severity="high", explanation="Unfair clause [1]")],
        recommended_actions=["Negotiate the deposit clause"],
        overall_risk="high",
    )


class FakeProvider(LLMProvider):
    def __init__(self, model: FakeChatModel):
        super().__init__(get_settings())
        self.model = model

    @property
    def configured(self) -> bool:
        return True

    def get(self, kind="main", *, temperature=None):
        return self.model

    def get_main_with_fallback(self, *, temperature=None):
        return self.model

    def structured(self, schema, kind="fast"):
        return self.model.with_structured_output(schema)


def make_fake(**overrides) -> FakeChatModel:
    structured = {
        QueryAnalysis: default_analysis,
        RelevanceGrade: grade_all,
        SearchRewrite: lambda m: SearchRewrite(search_queries=["FIR registration"]),
        DocumentAnalysis: fake_document_analysis,
    }
    structured.update(overrides.pop("structured", {}))
    return FakeChatModel(structured=structured, calls=[], **overrides)
