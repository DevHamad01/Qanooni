from __future__ import annotations

from typing import Annotated, Any, TypedDict

from langchain_core.messages import AnyMessage
from langgraph.graph.message import add_messages


class AgentState(TypedDict, total=False):
    messages: Annotated[list[AnyMessage], add_messages]
    # per-turn inputs
    doc_ids: list[str]
    # analysis
    language: str
    intent: str
    is_emergency: bool
    category: str | None
    question: str
    search_queries: list[str]
    # retrieval
    documents: list[dict[str, Any]]  # serialisable source dicts (index assigned at generation)
    rewrites: int
