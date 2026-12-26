"""Persistent Chroma vector stores: one collection for statutes, one for user-uploaded documents."""

from __future__ import annotations

from functools import lru_cache

import chromadb
from chromadb.config import Settings as ChromaSettings
from langchain_chroma import Chroma

from app.core.config import get_settings
from app.rag.embeddings import get_embeddings

LAWS_COLLECTION = "pk_laws"
USER_DOCS_COLLECTION = "user_documents"


@lru_cache
def get_chroma_client() -> chromadb.ClientAPI:
    s = get_settings()
    s.chroma_dir.mkdir(parents=True, exist_ok=True)
    return chromadb.PersistentClient(path=str(s.chroma_dir), settings=ChromaSettings(anonymized_telemetry=False))


def _store(name: str) -> Chroma:
    return Chroma(
        client=get_chroma_client(),
        collection_name=name,
        embedding_function=get_embeddings(),
        collection_metadata={"hnsw:space": "cosine"},
    )


@lru_cache
def get_laws_store() -> Chroma:
    return _store(LAWS_COLLECTION)


@lru_cache
def get_user_docs_store() -> Chroma:
    return _store(USER_DOCS_COLLECTION)


def reset_laws_store() -> Chroma:
    client = get_chroma_client()
    try:
        client.delete_collection(LAWS_COLLECTION)
    except Exception:  # collection may not exist yet
        pass
    get_laws_store.cache_clear()
    return get_laws_store()
