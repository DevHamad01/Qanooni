"""Text extraction from uploaded files. Images are transcribed by a vision LLM (OCR)."""

from __future__ import annotations

import base64
import csv
import io
import logging
from dataclasses import dataclass
from pathlib import PurePath

from langchain_core.messages import HumanMessage

from app.core.errors import ValidationError
from app.llm import prompts
from app.llm.factory import get_llm_provider

logger = logging.getLogger(__name__)

TEXT_EXT = {".txt", ".md"}
IMAGE_EXT = {".png", ".jpg", ".jpeg", ".webp"}
SUPPORTED_EXT = {".pdf", ".docx", ".xlsx", ".csv"} | TEXT_EXT | IMAGE_EXT


@dataclass
class Extracted:
    text: str
    pages: int | None
    mime: str


def _decode(data: bytes) -> str:
    for enc in ("utf-8-sig", "utf-16", "cp1252"):
        try:
            return data.decode(enc)
        except UnicodeDecodeError:
            continue
    return data.decode("utf-8", errors="replace")


def _pdf(data: bytes) -> Extracted:
    from pypdf import PdfReader

    try:
        reader = PdfReader(io.BytesIO(data))
    except Exception as exc:
        raise ValidationError(f"Could not read this PDF ({exc}). Is it password-protected or corrupted?") from exc
    pages = []
    for i, page in enumerate(reader.pages, start=1):
        txt = (page.extract_text() or "").strip()
        if txt:
            pages.append(f"[Page {i}]\n{txt}")
    text = "\n\n".join(pages)
    if len(text.strip()) < 30:
        raise ValidationError(
            "This PDF looks like a scanned image with no selectable text. "
            "Please upload photos (JPG/PNG) of the pages instead so they can be read with OCR."
        )
    return Extracted(text, len(reader.pages), "application/pdf")


def _docx(data: bytes) -> Extracted:
    import docx

    d = docx.Document(io.BytesIO(data))
    parts = [p.text for p in d.paragraphs if p.text.strip()]
    for table in d.tables:
        for row in table.rows:
            parts.append(" | ".join(c.text.strip() for c in row.cells))
    return Extracted("\n".join(parts), None, "application/vnd.openxmlformats-officedocument.wordprocessingml.document")


def _xlsx(data: bytes) -> Extracted:
    from openpyxl import load_workbook

    wb = load_workbook(io.BytesIO(data), read_only=True, data_only=True)
    parts = []
    for ws in wb.worksheets:
        parts.append(f"[Sheet: {ws.title}]")
        for row in ws.iter_rows(values_only=True):
            if any(v is not None for v in row):
                parts.append(" | ".join("" if v is None else str(v) for v in row))
    return Extracted(
        "\n".join(parts), len(wb.worksheets), "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    )


def _csv(data: bytes) -> Extracted:
    rows = csv.reader(io.StringIO(_decode(data)))
    return Extracted("\n".join(" | ".join(r) for r in rows), None, "text/csv")


async def _image(data: bytes, ext: str) -> Extracted:
    mime = "image/jpeg" if ext in {".jpg", ".jpeg"} else f"image/{ext[1:]}"
    b64 = base64.b64encode(data).decode()
    llm = get_llm_provider().get("vision")
    msg = HumanMessage(
        content=[
            {"type": "text", "text": prompts.OCR_PROMPT},
            {"type": "image_url", "image_url": {"url": f"data:{mime};base64,{b64}"}},
        ]
    )
    resp = await llm.ainvoke([msg])
    text = str(resp.content).strip()
    if len(text) < 10:
        raise ValidationError("No readable text was found in this image. Try a clearer, well-lit photo.")
    return Extracted(text, 1, mime)


async def extract_text(filename: str, data: bytes) -> Extracted:
    ext = PurePath(filename).suffix.lower()
    if ext not in SUPPORTED_EXT:
        raise ValidationError(
            f"Unsupported file type '{ext or 'unknown'}'. Supported: PDF, DOCX, TXT, CSV, XLSX, PNG, JPG, WEBP."
        )
    if not data:
        raise ValidationError("The uploaded file is empty.")
    if ext == ".pdf":
        result = _pdf(data)
    elif ext == ".docx":
        result = _docx(data)
    elif ext == ".xlsx":
        result = _xlsx(data)
    elif ext == ".csv":
        result = _csv(data)
    elif ext in TEXT_EXT:
        result = Extracted(_decode(data), None, "text/plain")
    else:
        result = await _image(data, ext)
    result.text = result.text.replace("\x00", "").strip()
    if not result.text:
        raise ValidationError("No text could be extracted from this file.")
    return result
