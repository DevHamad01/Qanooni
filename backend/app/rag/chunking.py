"""Structure-aware chunking with contextual headers.

Statutes are split on their section headings (never mid-section unless a section is too long), and
every chunk is prefixed with "<Act> — <Section>" so that both the embedding and BM25 see the legal
context the text belongs to ("contextual chunk headers").
"""

from __future__ import annotations

import re

from langchain_core.documents import Document
from langchain_text_splitters import RecursiveCharacterTextSplitter

from app.core.config import get_settings
from app.rag.corpus import LawDocument

_SECTION_REF = re.compile(r"^(?:Section|Sections|Article|Articles|Standing Order)\s+([\w\-–/(). ,]+?)\s+[—-]")


def _section_ref(heading: str) -> str | None:
    m = _SECTION_REF.match(heading)
    return m.group(1).strip() if m else None


def chunk_law(doc: LawDocument, chunk_size: int | None = None, overlap: int | None = None) -> list[Document]:
    s = get_settings()
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=chunk_size or s.chunk_size,
        chunk_overlap=overlap or s.chunk_overlap,
        separators=["\n\n", "\n- ", "\n", ". ", " "],
    )
    chunks: list[Document] = []
    overview = f"{doc.title}\n{doc.description}\nJurisdiction: {doc.jurisdiction}\nKey provisions: " + "; ".join(
        doc.key_provisions
    )
    sections = [("Overview", overview)] + [(sec.heading, sec.content) for sec in doc.sections]
    for idx, (heading, content) in enumerate(sections):
        if not content.strip():
            continue
        for part_no, part in enumerate(splitter.split_text(content)):
            header = f"{doc.title} — {heading}"
            chunk_id = f"{doc.id}::{idx:02d}::{part_no}"
            chunks.append(
                Document(
                    id=chunk_id,
                    page_content=f"{header}\n\n{part}",
                    metadata={
                        "chunk_id": chunk_id,
                        "law_id": doc.id,
                        "law_title": doc.title,
                        "short_title": doc.short_title,
                        "category": doc.category,
                        "section": heading,
                        "section_ref": _section_ref(heading) or "",
                        "source": doc.source or "",
                        "kind": "law",
                    },
                )
            )
    return chunks


def chunk_corpus(docs: list[LawDocument] | tuple[LawDocument, ...]) -> list[Document]:
    out: list[Document] = []
    for d in docs:
        out.extend(chunk_law(d))
    return out


def chunk_text(text: str, metadata: dict, chunk_size: int = 1000, overlap: int = 120) -> list[Document]:
    """Generic chunker for user-uploaded documents."""
    splitter = RecursiveCharacterTextSplitter(chunk_size=chunk_size, chunk_overlap=overlap)
    docs = []
    for i, part in enumerate(splitter.split_text(text)):
        cid = f"{metadata.get('doc_id', 'doc')}::{i}"
        docs.append(Document(id=cid, page_content=part, metadata={**metadata, "chunk_id": cid, "part": i}))
    return docs
