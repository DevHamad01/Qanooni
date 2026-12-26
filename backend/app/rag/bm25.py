"""Lexical retrieval (BM25). Complements dense vectors for exact terms like "489-F" or "Section 154"."""

from __future__ import annotations

import re

from langchain_core.documents import Document
from rank_bm25 import BM25Okapi

_TOKEN = re.compile(r"[a-z0-9]+(?:-[a-z0-9]+)?", re.IGNORECASE)
_STOP = frozenset(
    "a an the of to in on for and or is are was be by with as at from that this it its my me i you your "
    "what how can do does if not no any into under their his her they them which who will shall may".split()
)


def tokenize(text: str) -> list[str]:
    return [t for t in (m.group(0).lower() for m in _TOKEN.finditer(text)) if t not in _STOP]


class BM25Index:
    def __init__(self, docs: list[Document]):
        self.docs = docs
        self._bm25 = BM25Okapi([tokenize(d.page_content) for d in docs]) if docs else None

    def search(self, query: str, k: int = 10) -> list[tuple[Document, float]]:
        if not self._bm25:
            return []
        tokens = tokenize(query)
        if not tokens:
            return []
        scores = self._bm25.get_scores(tokens)
        ranked = sorted(range(len(scores)), key=lambda i: scores[i], reverse=True)[:k]
        return [(self.docs[i], float(scores[i])) for i in ranked if scores[i] > 0]
