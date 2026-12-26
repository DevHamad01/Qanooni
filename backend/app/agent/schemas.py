"""Structured-output schemas (Pydantic) used by LLM calls — typed contracts instead of string parsing."""

from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field

Category = Literal["Constitutional", "Criminal", "Civil", "Family", "Property", "Digital", "Labor", "Consumer"]
Language = Literal["english", "urdu", "roman_urdu"]


class QueryAnalysis(BaseModel):
    language: Language = Field(description="Language of the latest user message")
    intent: Literal["legal_question", "greeting", "out_of_scope"]
    is_emergency: bool = Field(default=False, description="Immediate danger to someone's life or safety")
    legal_category: Category | None = None
    standalone_question: str = Field(description="Self-contained English version of the user's question")
    search_queries: list[str] = Field(default_factory=list, max_length=3, description="1-3 English search queries")


class RelevanceGrade(BaseModel):
    relevant_ids: list[int] = Field(default_factory=list, description="Ids of useful excerpts")


class SearchRewrite(BaseModel):
    search_queries: list[str] = Field(min_length=1, max_length=3)
