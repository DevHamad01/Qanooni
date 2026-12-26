"""Idempotent ingestion: (re)builds the statute index only when the corpus or chunking/embedding
config changed. Run manually with ``python -m app.rag.ingest [--force]``; also invoked at startup."""

from __future__ import annotations

import argparse
import json
import logging
import time

from app.core.config import get_settings
from app.core.logging import setup_logging
from app.rag.chunking import chunk_corpus
from app.rag.corpus import corpus_fingerprint, get_corpus
from app.rag.vectorstore import get_laws_store, reset_laws_store

logger = logging.getLogger(__name__)


def _meta_path():
    return get_settings().data_dir / "index_meta.json"


def current_fingerprint() -> str:
    s = get_settings()
    return corpus_fingerprint(extra=f"{s.embedding_model}|{s.chunk_size}|{s.chunk_overlap}|v2")


def index_status() -> dict:
    path = _meta_path()
    meta = json.loads(path.read_text()) if path.exists() else {}
    fp = current_fingerprint()
    return {
        "ready": meta.get("fingerprint") == fp,
        "fingerprint": fp,
        "chunks": meta.get("chunks", 0),
        "laws": meta.get("laws", 0),
        "built_at": meta.get("built_at"),
    }


def ingest(force: bool = False) -> dict:
    status = index_status()
    if status["ready"] and not force:
        try:
            if get_laws_store()._collection.count() == status["chunks"]:
                logger.info("Index up to date (%s chunks)", status["chunks"])
                return status
        except Exception:
            logger.warning("Index metadata present but collection unreadable; rebuilding")
    t0 = time.perf_counter()
    corpus = get_corpus()
    chunks = chunk_corpus(corpus)
    store = reset_laws_store()
    batch = 64
    for i in range(0, len(chunks), batch):
        part = chunks[i : i + batch]
        store.add_documents(part, ids=[c.metadata["chunk_id"] for c in part])
    meta = {
        "fingerprint": status["fingerprint"],
        "chunks": len(chunks),
        "laws": len(corpus),
        "built_at": time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime()),
    }
    _meta_path().write_text(json.dumps(meta, indent=2))
    logger.info("Indexed %d chunks from %d laws in %.1fs", len(chunks), len(corpus), time.perf_counter() - t0)
    return {**meta, "ready": True}


if __name__ == "__main__":
    setup_logging()
    parser = argparse.ArgumentParser(description="Build the Pakistani-law vector index")
    parser.add_argument("--force", action="store_true", help="Rebuild even if the index is current")
    print(json.dumps(ingest(force=parser.parse_args().force), indent=2))
