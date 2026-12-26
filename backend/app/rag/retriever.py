"""Hybrid retrieval pipeline.

    multi-query  ->  [dense (Chroma) + sparse (BM25) + category-filtered dense]  ->  RRF fusion
                 ->  cross-encoder rerank  ->  top-k with scores

* Reciprocal Rank Fusion combines heterogeneous scorers without score calibration.
* The cross-encoder re-scores (query, chunk) pairs jointly — much more precise than bi-encoder cosine.
"""

from __future__ import annotations

import logging
import re
import time
from dataclasses import dataclass
from functools import lru_cache

from langchain_core.documents import Document

from app.core.config import get_settings
from app.rag.bm25 import BM25Index
from app.rag.chunking import chunk_corpus
from app.rag.corpus import get_corpus
from app.rag.query_expansion import expand_query
from app.rag.vectorstore import get_laws_store, get_user_docs_store

logger = logging.getLogger(__name__)

RRF_K = 60

_MD_LINK = re.compile(r"\[([^\]]+)\]\([^)]*\)")
_MD_BLOCK = re.compile(r"^\s*(?:#{1,6}|>|[-+*]|\d+\.)\s+", re.MULTILINE)
_MD_INLINE = re.compile(r"\*\*|__|`|(?<!\w)\*(?!\s)|(?<!\s)\*(?!\w)")


def plain_snippet(text: str, limit: int = 420) -> str:
    """Markdown-free, whitespace-collapsed preview of a chunk for the citation UI."""
    text = _MD_LINK.sub(r"\1", text)
    text = _MD_BLOCK.sub("", text)
    text = _MD_INLINE.sub("", text)
    text = " ".join(text.split())
    if len(text) <= limit:
        return text
    cut = text[:limit].rsplit(" ", 1)[0]
    return cut.rstrip(".,;:—- ") + "…"


@dataclass
class RetrievedChunk:
    document: Document
    score: float  # fused (RRF) or rerank score
    rerank_score: float | None = None

    @property
    def id(self) -> str:
        return self.document.metadata.get("chunk_id") or self.document.id or ""

    def to_source(self, index: int) -> dict:
        md = self.document.metadata
        text = self.document.page_content
        body = text.split("\n\n", 1)[1] if "\n\n" in text else text
        return {
            "index": index,
            "id": self.id,
            "kind": md.get("kind", "law"),
            "law_id": md.get("law_id"),
            "title": md.get("law_title") or md.get("filename") or "Document",
            "short_title": md.get("short_title") or md.get("filename"),
            "section": md.get("section") or (f"Part {md.get('part', 0) + 1}" if md.get("kind") == "user_doc" else ""),
            "category": md.get("category"),
            "snippet": plain_snippet(body),
            "score": round(self.rerank_score if self.rerank_score is not None else self.score, 4),
        }


def reciprocal_rank_fusion(ranked_lists: list[list[Document]], k: int = RRF_K) -> list[tuple[Document, float]]:
    scores: dict[str, float] = {}
    docs: dict[str, Document] = {}
    for ranked in ranked_lists:
        for rank, doc in enumerate(ranked):
            key = doc.metadata.get("chunk_id") or doc.id or doc.page_content[:80]
            docs[key] = doc
            scores[key] = scores.get(key, 0.0) + 1.0 / (k + rank + 1)
    return sorted(((docs[key], s) for key, s in scores.items()), key=lambda x: x[1], reverse=True)


class Reranker:
    def __init__(self, model_name: str, cache_dir: str):
        from fastembed.rerank.cross_encoder import TextCrossEncoder

        logger.info("Loading reranker %s", model_name)
        self._model = TextCrossEncoder(model_name=model_name, cache_dir=cache_dir)

    def score(self, query: str, docs: list[Document]) -> list[float]:
        if not docs:
            return []
        return [float(s) for s in self._model.rerank(query, [d.page_content for d in docs], batch_size=16)]


@lru_cache
def get_reranker() -> Reranker | None:
    s = get_settings()
    if not s.rerank_enabled:
        return None
    try:
        return Reranker(s.rerank_model, cache_dir=str(s.model_cache_dir))
    except Exception:  # degrade gracefully to fusion-only ranking
        logger.exception("Reranker unavailable; continuing without it")
        return None


class HybridRetriever:
    def __init__(self, use_reranker: bool = True):
        self.settings = get_settings()
        self.store = get_laws_store()
        self.bm25 = BM25Index(chunk_corpus(get_corpus()))
        self.use_reranker = use_reranker

    def _dense(self, query: str, k: int, where: dict | None = None) -> list[Document]:
        return self.store.similarity_search(query, k=k, filter=where)

    def retrieve(
        self,
        queries: list[str],
        *,
        category: str | None = None,
        k: int | None = None,
        rerank_query: str | None = None,
    ) -> list[RetrievedChunk]:
        t0 = time.perf_counter()
        s = self.settings
        k = k or s.final_k
        queries = [q for q in dict.fromkeys(q.strip() for q in queries) if q]
        if not queries:
            return []
        expansions = [e for e in (expand_query(q) for q in queries) if e]
        queries = list(dict.fromkeys(queries + expansions))
        lists: list[list[Document]] = []
        for q in queries:
            lists.append(self._dense(q, s.retrieval_k))
            lists.append([d for d, _ in self.bm25.search(q, s.retrieval_k)])
            if category:
                lists.append(self._dense(q, max(4, s.retrieval_k // 2), where={"category": category}))
        fused = reciprocal_rank_fusion(lists)[: max(k * 4, 20)]
        results = [RetrievedChunk(document=d, score=sc) for d, sc in fused]

        q = rerank_query or queries[0]
        if not rerank_query and expansions:
            q = f"{q} ({expansions[0]})"  # give the English-only cross-encoder something it understands
        # The cross-encoder is English-only: for Urdu-script queries the multilingual fusion ranking is better.
        ascii_ratio = sum(ch.isascii() for ch in q) / max(len(q), 1)
        reranker = get_reranker() if (self.use_reranker and ascii_ratio > 0.7) else None
        if reranker and results:
            scores = reranker.score(q, [r.document for r in results])
            for r, sc in zip(results, scores, strict=True):
                r.rerank_score = sc
            results.sort(key=lambda r: r.rerank_score or 0.0, reverse=True)
            kept = [r for r in results if (r.rerank_score or 0.0) >= s.min_rerank_score]
            results = kept or results[:2]
        results = results[:k]
        logger.info(
            "retrieval queries=%d candidates=%d returned=%d ms=%.0f",
            len(queries),
            len(fused),
            len(results),
            (time.perf_counter() - t0) * 1000,
        )
        return results


def search_user_documents(query: str, doc_ids: list[str], k: int = 4) -> list[RetrievedChunk]:
    if not doc_ids:
        return []
    store = get_user_docs_store()
    where = {"doc_id": doc_ids[0]} if len(doc_ids) == 1 else {"doc_id": {"$in": doc_ids}}
    hits = store.similarity_search_with_relevance_scores(query, k=k, filter=where)
    return [RetrievedChunk(document=d, score=float(sc)) for d, sc in hits]


_retriever: HybridRetriever | None = None


def get_retriever() -> HybridRetriever:
    global _retriever
    if _retriever is None:
        _retriever = HybridRetriever()
    return _retriever


def reset_retriever() -> None:
    global _retriever
    _retriever = None
