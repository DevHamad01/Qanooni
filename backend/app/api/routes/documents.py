from __future__ import annotations

import asyncio
import logging
from typing import Literal

from fastapi import APIRouter, Depends, File, UploadFile
from pydantic import BaseModel, Field

from app.api.deps import require_llm
from app.core.config import get_settings
from app.core.errors import NotFoundError, ValidationError
from app.core.security import CurrentUser, get_current_user, rate_limited_user
from app.documents.analyzer import analyze_text, delete_user_document_index, index_user_document
from app.documents.extract import IMAGE_EXT, extract_text
from app.services.store import get_store

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/documents", tags=["documents"])

LanguageOpt = Literal["english", "urdu", "roman_urdu"]


class AnalyzeRequest(BaseModel):
    language: LanguageOpt = "english"


class AnalyzeTextRequest(BaseModel):
    text: str = Field(min_length=20, max_length=120_000)
    language: LanguageOpt = "english"


def _public(doc: dict) -> dict:
    return {
        "id": doc["id"],
        "filename": doc["filename"],
        "mime": doc["mime"],
        "chars": doc["chars"],
        "pages": doc["pages"],
        "preview": doc["text"][:1500],
        "created_at": doc["created_at"],
        "analysis": doc.get("analysis"),
    }


@router.post("", status_code=201)
async def upload_document(file: UploadFile = File(...), user: CurrentUser = Depends(rate_limited_user)) -> dict:
    s = get_settings()
    data = await file.read(s.max_upload_mb * 1024 * 1024 + 1)
    if len(data) > s.max_upload_mb * 1024 * 1024:
        raise ValidationError(f"File is larger than {s.max_upload_mb} MB.")
    filename = (file.filename or "document").replace("\\", "/").split("/")[-1][:200]
    if any(filename.lower().endswith(ext) for ext in IMAGE_EXT):
        require_llm()  # OCR needs the vision model
    extracted = await extract_text(filename, data)
    text = extracted.text[: s.max_document_chars]
    doc = get_store().add_document(user.id, filename, extracted.mime, text, extracted.pages)
    chunks = await asyncio.to_thread(index_user_document, doc["id"], user.id, filename, text)
    logger.info("document uploaded id=%s chars=%d chunks=%d", doc["id"], len(text), chunks)
    return {**_public(doc), "truncated": len(extracted.text) > len(text)}


@router.get("/{doc_id}")
async def get_document(doc_id: str, user: CurrentUser = Depends(get_current_user)) -> dict:
    doc = get_store().get_document(doc_id, user.id)
    if not doc:
        raise NotFoundError("Document not found.")
    return _public(doc)


@router.post("/{doc_id}/analyze")
async def analyze_document(
    doc_id: str, body: AnalyzeRequest | None = None, user: CurrentUser = Depends(rate_limited_user)
) -> dict:
    require_llm()
    store = get_store()
    doc = store.get_document(doc_id, user.id)
    if not doc:
        raise NotFoundError("Document not found.")
    result = await analyze_text(doc["text"], filename=doc["filename"], language=(body or AnalyzeRequest()).language)
    store.save_analysis(doc_id, result)
    return {"document": _public({**doc, "analysis": result}), **result}


@router.post("/analyze-text")
async def analyze_pasted_text(body: AnalyzeTextRequest, user: CurrentUser = Depends(rate_limited_user)) -> dict:
    require_llm()
    return await analyze_text(body.text, filename="pasted text", language=body.language)


@router.delete("/{doc_id}", status_code=204)
async def delete_document(doc_id: str, user: CurrentUser = Depends(get_current_user)):
    if not get_store().delete_document(doc_id, user.id):
        raise NotFoundError("Document not found.")
    await asyncio.to_thread(delete_user_document_index, doc_id)
