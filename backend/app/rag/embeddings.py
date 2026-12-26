"""Local, multilingual embeddings via FastEmbed (ONNX, CPU-friendly, no API key or cost).

The multilingual MiniLM model maps English, Urdu and Roman-Urdu text into the same vector space,
so a question typed in Urdu can still match English statute text.
"""

from __future__ import annotations

import logging
from functools import lru_cache

from langchain_core.embeddings import Embeddings

from app.core.config import get_settings

logger = logging.getLogger(__name__)


class FastEmbedEmbeddings(Embeddings):
    def __init__(self, model_name: str, cache_dir: str | None = None):
        from fastembed import TextEmbedding

        logger.info("Loading embedding model %s", model_name)
        self._model = TextEmbedding(model_name=model_name, cache_dir=cache_dir)
        self.model_name = model_name

    def embed_documents(self, texts: list[str]) -> list[list[float]]:
        return [v.tolist() for v in self._model.embed(texts, batch_size=32)]

    def embed_query(self, text: str) -> list[float]:
        return next(iter(self._model.query_embed(text))).tolist()


@lru_cache
def get_embeddings() -> Embeddings:
    s = get_settings()
    return FastEmbedEmbeddings(s.embedding_model, cache_dir=str(s.model_cache_dir))
