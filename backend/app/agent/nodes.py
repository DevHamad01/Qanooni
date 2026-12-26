"""LangGraph nodes for the corrective-RAG legal agent."""

from __future__ import annotations

import asyncio
import logging
import re

from langchain_core.documents import Document
from langchain_core.messages import AIMessage, AnyMessage, HumanMessage, SystemMessage

from app.agent.schemas import QueryAnalysis, RelevanceGrade, SearchRewrite
from app.agent.state import AgentState
from app.core.config import get_settings
from app.llm import prompts
from app.llm.factory import get_llm_provider, structured_llm
from app.rag.retriever import RetrievedChunk, get_retriever, search_user_documents

logger = logging.getLogger(__name__)

MAX_REWRITES = 1

CATEGORY_TO_SPECIALIZATION = {
    "Criminal": "Criminal",
    "Family": "Family",
    "Property": "Property",
    "Digital": "Cybercrime",
    "Labor": "Labor",
    "Consumer": "Consumer",
    "Civil": "Corporate",
}

_GREETING = re.compile(
    r"^\s*(hi+|hello+|hey+|salam|assalam[\w\s]*|aoa|thanks?|thank you|shukriya|ok(ay)?|good (morning|evening))[\s!.?]*$",
    re.IGNORECASE,
)
_URDU_SCRIPT = re.compile(r"[\u0600-\u06FF]")
_ALT_CITATION = re.compile(r"[【\[［]\s*(\d{1,2})\s*[】\]］]")
_CITED = re.compile(r"\[(\d{1,2})\]")


def normalize_citations(text: str) -> str:
    """Some models cite as 【1】 or ［1］; the UI and history expect plain [1]."""
    return _ALT_CITATION.sub(r"[\1]", text)


def _answer_category(answer: str, sources: list[dict]) -> str | None:
    """Legal category the answer actually relies on: the most-cited law category (ties -> best-ranked source).
    More reliable than the up-front classifier, e.g. a tenancy question classified as "Civil" but answered
    from the Rent Act (Property)."""
    cited = {int(n) for n in _CITED.findall(answer)}
    laws = [s for s in sources if s.get("kind", "law") == "law" and s.get("category")]
    pool = [s for s in laws if s["index"] in cited] or laws[:1]
    if not pool:
        return None
    counts: dict[str, int] = {}
    for s in pool:
        counts[s["category"]] = counts.get(s["category"], 0) + 1
    return max(counts, key=lambda c: (counts[c], -min(s["index"] for s in pool if s["category"] == c)))


# ---------------------------------------------------------------------------------------------- helpers
def _recent(messages: list[AnyMessage], n: int) -> list[AnyMessage]:
    """Context-window budget: keep the last n messages, starting on a human turn."""
    window = list(messages[-n:])
    while window and not isinstance(window[0], HumanMessage):
        window.pop(0)
    return window


def _last_user_text(state: AgentState) -> str:
    for m in reversed(state.get("messages", [])):
        if isinstance(m, HumanMessage):
            return m.text
    return ""


def _transcript(messages: list[AnyMessage], max_chars: int = 600) -> str:
    lines = []
    for m in messages:
        role = "User" if isinstance(m, HumanMessage) else "Assistant"
        text = m.text
        lines.append(f"{role}: {text[:max_chars]}{'…' if len(text) > max_chars else ''}")
    return "\n".join(lines)


def heuristic_analysis(text: str, has_docs: bool) -> QueryAnalysis:
    """Deterministic fallback when the routing model is unavailable or returns invalid output."""
    language = "urdu" if _URDU_SCRIPT.search(text) else "english"
    is_greeting = bool(_GREETING.match(text)) and not has_docs
    return QueryAnalysis(
        language=language,
        intent="greeting" if is_greeting else "legal_question",
        is_emergency=False,
        legal_category=None,
        standalone_question=text,
        search_queries=[text[:300]],
    )


def _correct_language(text: str, predicted: str) -> str:
    """Script is a hard signal small models sometimes miss: Urdu written in Latin letters is Roman Urdu,
    and anything containing Arabic-script Urdu should be answered in Urdu script."""
    if _URDU_SCRIPT.search(text):
        return "urdu"
    if predicted == "urdu":
        return "roman_urdu"
    return predicted


def _chunk_to_dict(c: RetrievedChunk) -> dict:
    return {
        "id": c.id,
        "content": c.document.page_content,
        "metadata": dict(c.document.metadata),
        "score": c.score,
        "rerank_score": c.rerank_score,
    }


def _dict_to_chunk(d: dict) -> RetrievedChunk:
    return RetrievedChunk(
        document=Document(page_content=d["content"], metadata=d["metadata"], id=d["id"]),
        score=d.get("score", 0.0),
        rerank_score=d.get("rerank_score"),
    )


# ------------------------------------------------------------------------------------------------ nodes
async def analyze(state: AgentState) -> dict:
    text = _last_user_text(state)
    has_docs = bool(state.get("doc_ids"))
    history = _recent(state.get("messages", []), 6)
    analysis: QueryAnalysis
    if _GREETING.match(text) and not has_docs:
        analysis = heuristic_analysis(text, has_docs)  # skip an LLM call for trivial greetings
    else:
        try:
            llm = structured_llm(QueryAnalysis, "fast")
            analysis = await llm.ainvoke(
                [
                    SystemMessage(prompts.ANALYZE_SYSTEM),
                    HumanMessage(
                        f"Conversation so far:\n{_transcript(history[:-1]) or '(none)'}\n\n"
                        f"Latest user message:\n{text}"
                        + ("\n\n(The user attached a document to this message.)" if has_docs else "")
                    ),
                ]
            )
        except Exception as exc:  # resilience: never fail the turn because routing failed
            logger.warning("analysis failed, using heuristic: %s", exc)
            analysis = heuristic_analysis(text, has_docs)
    if has_docs and analysis.intent != "legal_question":
        analysis.intent = "legal_question"
    analysis.language = _correct_language(text, analysis.language)
    queries = [q for q in analysis.search_queries if q.strip()][:3] or [analysis.standalone_question or text]
    logger.info(
        "analysis intent=%s lang=%s category=%s emergency=%s queries=%s",
        analysis.intent,
        analysis.language,
        analysis.legal_category,
        analysis.is_emergency,
        queries,
    )
    return {
        "language": analysis.language,
        "intent": analysis.intent,
        "is_emergency": analysis.is_emergency,
        "category": analysis.legal_category,
        "question": analysis.standalone_question or text,
        "search_queries": queries,
        "documents": [],
        "rewrites": 0,
    }


def route_after_analyze(state: AgentState) -> str:
    return "retrieve" if state.get("intent") == "legal_question" else "respond_direct"


async def retrieve(state: AgentState) -> dict:
    question = state.get("question") or _last_user_text(state)
    queries = list(state.get("search_queries") or []) + [question]
    retriever = get_retriever()
    law_chunks = await asyncio.to_thread(
        retriever.retrieve, queries, category=state.get("category"), rerank_query=question
    )
    doc_chunks: list[RetrievedChunk] = []
    if state.get("doc_ids"):
        doc_chunks = await asyncio.to_thread(
            search_user_documents, f"{question} {_last_user_text(state)}", state["doc_ids"], 4
        )
    # user documents first: when attached they are the primary subject of the question
    return {"documents": [_chunk_to_dict(c) for c in doc_chunks + law_chunks]}


async def grade(state: AgentState) -> dict:
    docs = state.get("documents", [])
    law_docs = [d for d in docs if d["metadata"].get("kind") != "user_doc"]
    user_docs = [d for d in docs if d["metadata"].get("kind") == "user_doc"]
    if not law_docs:
        return {"documents": user_docs}
    excerpts = "\n\n".join(f"[{i}] {d['content'][:700]}" for i, d in enumerate(law_docs))
    try:
        llm = structured_llm(RelevanceGrade, "fast")
        result: RelevanceGrade = await llm.ainvoke(
            [
                SystemMessage(prompts.GRADE_SYSTEM),
                HumanMessage(f"Question: {state.get('question')}\n\nExcerpts:\n{excerpts}"),
            ]
        )
        keep = sorted({i for i in result.relevant_ids if 0 <= i < len(law_docs)})
        graded = [law_docs[i] for i in keep]
        logger.info("grading kept %d/%d law excerpts", len(graded), len(law_docs))
    except Exception as exc:
        logger.warning("grading failed, keeping all excerpts: %s", exc)
        graded = law_docs
    return {"documents": user_docs + graded}


def route_after_grade(state: AgentState) -> str:
    has_law = any(d["metadata"].get("kind") != "user_doc" for d in state.get("documents", []))
    if not has_law and state.get("rewrites", 0) < MAX_REWRITES:
        return "rewrite"
    return "generate"


async def rewrite(state: AgentState) -> dict:
    try:
        llm = structured_llm(SearchRewrite, "fast")
        result: SearchRewrite = await llm.ainvoke(
            [
                SystemMessage(prompts.REWRITE_SYSTEM),
                HumanMessage(f"Question: {state.get('question')}\nPrevious queries: {state.get('search_queries')}"),
            ]
        )
        queries = result.search_queries
    except Exception as exc:
        logger.warning("query rewrite failed: %s", exc)
        queries = [state.get("question", "")]
    return {"search_queries": queries, "rewrites": state.get("rewrites", 0) + 1}


def build_context(documents: list[dict]) -> tuple[str, list[dict]]:
    """Number the evidence and build both the prompt context and the client-facing source list."""
    sources, blocks = [], []
    for i, d in enumerate(documents, start=1):
        chunk = _dict_to_chunk(d)
        sources.append(chunk.to_source(i))
        tag = "user_document" if d["metadata"].get("kind") == "user_doc" else "source"
        label = (
            f"Uploaded document: {d['metadata'].get('filename', 'document')}"
            if tag == "user_document"
            else f"{d['metadata'].get('law_title')} — {d['metadata'].get('section')}"
        )
        blocks.append(f'<{tag} id="{i}" title="{label}">\n{d["content"]}\n</{tag}>')
    return "<context>\n" + "\n\n".join(blocks) + "\n</context>", sources


async def generate(state: AgentState) -> dict:
    s = get_settings()
    language = prompts.LANGUAGE_NAMES.get(state.get("language", "english"), "English")
    docs = state.get("documents", [])
    if docs:
        context, sources = build_context(docs)
    else:
        context, sources = prompts.NO_CONTEXT_NOTE, []
    system = prompts.GENERATE_SYSTEM.format(
        language_name=language,
        emergency_note=prompts.EMERGENCY_NOTE if state.get("is_emergency") else "",
    )
    history = _recent(state.get("messages", []), s.max_history_messages)
    *previous, latest = history if history else [HumanMessage(_last_user_text(state))]
    messages = [
        SystemMessage(system),
        *previous,
        HumanMessage(f"{context}\n\nUser question: {latest.text}"),
    ]
    llm = get_llm_provider().get_main_with_fallback()
    response = await llm.ainvoke(messages)
    content = normalize_citations(response.text)
    category = _answer_category(content, sources) or state.get("category")
    return {
        "messages": [
            AIMessage(
                content=content,
                additional_kwargs={
                    "sources": sources,
                    "category": category,
                    "suggested_specialization": CATEGORY_TO_SPECIALIZATION.get(category or ""),
                    "language": state.get("language"),
                },
            )
        ]
    }


async def respond_direct(state: AgentState) -> dict:
    language = prompts.LANGUAGE_NAMES.get(state.get("language", "english"), "English")
    llm = get_llm_provider().get("fast")
    response = await llm.ainvoke(
        [
            SystemMessage(prompts.DIRECT_SYSTEM.format(language_name=language)),
            HumanMessage(_last_user_text(state)),
        ]
    )
    return {"messages": [AIMessage(content=response.text, additional_kwargs={"sources": []})]}
