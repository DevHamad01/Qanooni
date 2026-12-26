"""Document analysis: extraction -> (map-reduce if long) -> RAG for applicable law -> structured output."""

from __future__ import annotations

import asyncio
import logging
import time

from langchain_core.messages import HumanMessage, SystemMessage
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.agent.nodes import _chunk_to_dict, build_context
from app.core.config import get_settings
from app.documents.schemas import DocumentAnalysis
from app.llm import prompts
from app.llm.factory import get_llm_provider, structured_llm
from app.rag.chunking import chunk_text
from app.rag.retriever import get_retriever
from app.rag.vectorstore import get_user_docs_store

logger = logging.getLogger(__name__)


def index_user_document(doc_id: str, user_id: str, filename: str, text: str) -> int:
    chunks = chunk_text(text, {"doc_id": doc_id, "user_id": user_id, "filename": filename, "kind": "user_doc"})
    if chunks:
        get_user_docs_store().add_documents(chunks, ids=[c.metadata["chunk_id"] for c in chunks])
    return len(chunks)


def delete_user_document_index(doc_id: str) -> None:
    try:
        get_user_docs_store()._collection.delete(where={"doc_id": doc_id})
    except Exception:
        logger.warning("Could not delete vectors for document %s", doc_id)


async def _condense(text: str) -> str:
    """Map step for long documents: summarise parts concurrently with the fast model, then join."""
    splitter = RecursiveCharacterTextSplitter(chunk_size=8000, chunk_overlap=300)
    parts = splitter.split_text(text)
    llm = get_llm_provider().get("fast")
    sem = asyncio.Semaphore(4)

    async def summarise(i: int, part: str) -> str:
        async with sem:
            resp = await llm.ainvoke(
                [SystemMessage(prompts.MAP_SUMMARY_SYSTEM), HumanMessage(f"<part n={i + 1}>\n{part}\n</part>")]
            )
            return f"[Part {i + 1}/{len(parts)}]\n{resp.content}"

    summaries = await asyncio.gather(*(summarise(i, p) for i, p in enumerate(parts)))
    logger.info("map-reduce condensed %d chars into %d parts", len(text), len(parts))
    return "\n\n".join(summaries)


async def analyze_text(text: str, *, filename: str = "pasted text", language: str = "english") -> dict:
    t0 = time.perf_counter()
    s = get_settings()
    text = text[: s.max_document_chars]
    working = text if len(text) <= s.analysis_direct_chars else await _condense(text)

    # Ground the "relevant laws" section in the statute index (RAG), not the model's memory.
    probe = working[:1500]
    chunks = await asyncio.to_thread(get_retriever().retrieve, [probe], k=5, rerank_query=probe[:800])
    context, sources = build_context([_chunk_to_dict(c) for c in chunks])

    condensed_attr = ' condensed="true"' if working is not text else ""
    llm = structured_llm(DocumentAnalysis, "main")
    language_name = prompts.LANGUAGE_NAMES.get(language, "English")
    result: DocumentAnalysis = await llm.ainvoke(
        [
            SystemMessage(prompts.DOCUMENT_ANALYSIS_SYSTEM.format(language_name=language_name)),
            HumanMessage(
                f'{context}\n\n<user_document filename="{filename}"{condensed_attr}>\n{working}\n</user_document>'
            ),
        ]
    )
    logger.info("document analysed chars=%d ms=%.0f", len(text), (time.perf_counter() - t0) * 1000)
    return {"analysis": result.model_dump(), "sources": sources, "condensed": working is not text}
