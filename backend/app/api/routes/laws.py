from __future__ import annotations

import asyncio

from fastapi import APIRouter, Query

from app.core.errors import NotFoundError
from app.data.lawyers import CITIES, SPECIALIZATIONS, search_lawyers
from app.rag.corpus import get_corpus, get_law
from app.rag.retriever import get_retriever

router = APIRouter(tags=["laws"])

CATEGORY_ORDER = ["Constitutional", "Criminal", "Civil", "Family", "Property", "Digital", "Labor", "Consumer"]


@router.get("/laws")
async def list_laws(category: str | None = None) -> dict:
    laws = [d.summary() for d in get_corpus() if not category or d.category == category]
    laws.sort(key=lambda d: (CATEGORY_ORDER.index(d["category"]) if d["category"] in CATEGORY_ORDER else 99,
                             d["year"] or 0))
    return {"categories": CATEGORY_ORDER, "laws": laws}


@router.get("/laws/search")
async def search_laws(
    q: str = Query(min_length=2, max_length=300), category: str | None = None, k: int = Query(6, ge=1, le=12)
) -> dict:
    """Semantic + keyword search over statute sections (no LLM needed)."""
    chunks = await asyncio.to_thread(get_retriever().retrieve, [q], category=category, k=k)
    return {"query": q, "results": [c.to_source(i) for i, c in enumerate(chunks, start=1)]}


@router.get("/laws/{law_id}")
async def get_law_detail(law_id: str) -> dict:
    law = get_law(law_id)
    if not law:
        raise NotFoundError("Law not found.")
    return {**law.summary(), "sections": [{"heading": s.heading, "content": s.content} for s in law.sections]}


@router.get("/lawyers")
async def list_lawyers(
    q: str | None = Query(None, max_length=100),
    city: str | None = None,
    specialization: str | None = None,
) -> dict:
    return {
        "cities": CITIES,
        "specializations": SPECIALIZATIONS,
        "lawyers": search_lawyers(q, city, specialization),
    }
