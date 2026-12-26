"""Knowledge-base loader.

Each statute is one markdown file with YAML front-matter. The front-matter is the single source of
truth for the Law Library UI *and* the metadata attached to every retrieval chunk.
"""

from __future__ import annotations

import hashlib
import re
from dataclasses import dataclass, field
from functools import lru_cache
from pathlib import Path

import yaml

from app.core.config import get_settings

_FRONT_MATTER = re.compile(r"^---\s*\n(.*?)\n---\s*\n(.*)$", re.DOTALL)


@dataclass(frozen=True)
class LawSection:
    heading: str
    content: str


@dataclass(frozen=True)
class LawDocument:
    id: str
    title: str
    short_title: str
    category: str
    year: int | None
    jurisdiction: str
    size: str
    description: str
    highlight: str
    key_provisions: list[str]
    source: str | None
    body: str
    path: Path
    sections: list[LawSection] = field(default_factory=list)

    def summary(self) -> dict:
        return {
            "id": self.id,
            "title": self.title,
            "short_title": self.short_title,
            "category": self.category,
            "year": self.year,
            "jurisdiction": self.jurisdiction,
            "size": self.size,
            "description": self.description,
            "highlight": self.highlight,
            "key_provisions": self.key_provisions,
            "source": self.source,
        }


def _split_sections(body: str) -> list[LawSection]:
    sections: list[LawSection] = []
    current_heading: str | None = None
    buf: list[str] = []
    for line in body.splitlines():
        if line.startswith("## "):
            if current_heading is not None:
                sections.append(LawSection(current_heading, "\n".join(buf).strip()))
            current_heading, buf = line[3:].strip(), []
        elif line.startswith("# "):
            continue
        else:
            buf.append(line)
    if current_heading is not None:
        sections.append(LawSection(current_heading, "\n".join(buf).strip()))
    return sections


def parse_law_file(path: Path) -> LawDocument:
    raw = path.read_text(encoding="utf-8")
    match = _FRONT_MATTER.match(raw)
    if not match:
        raise ValueError(f"{path.name}: missing YAML front-matter")
    meta = yaml.safe_load(match.group(1)) or {}
    body = match.group(2).strip()
    for required in ("id", "title", "category", "description"):
        if not meta.get(required):
            raise ValueError(f"{path.name}: front-matter field '{required}' is required")
    return LawDocument(
        id=str(meta["id"]),
        title=str(meta["title"]),
        short_title=str(meta.get("short_title") or meta["title"]),
        category=str(meta["category"]),
        year=int(meta["year"]) if meta.get("year") else None,
        jurisdiction=str(meta.get("jurisdiction", "")),
        size=str(meta.get("size", "")),
        description=str(meta["description"]).strip(),
        highlight=str(meta.get("highlight", "")),
        key_provisions=[str(k) for k in meta.get("key_provisions", [])],
        source=meta.get("source"),
        body=body,
        path=path,
        sections=_split_sections(body),
    )


def load_corpus(directory: Path | None = None) -> list[LawDocument]:
    directory = directory or get_settings().knowledge_base_dir
    docs = [parse_law_file(p) for p in sorted(directory.glob("*.md"))]
    ids = [d.id for d in docs]
    if len(ids) != len(set(ids)):
        raise ValueError("Duplicate law ids in knowledge base")
    return docs


def corpus_fingerprint(directory: Path | None = None, extra: str = "") -> str:
    """Content hash of the corpus + chunking config -> lets ingestion be idempotent."""
    directory = directory or get_settings().knowledge_base_dir
    h = hashlib.sha256(extra.encode())
    for p in sorted(directory.glob("*.md")):
        h.update(p.name.encode())
        h.update(p.read_bytes())
    return h.hexdigest()[:16]


@lru_cache
def get_corpus() -> tuple[LawDocument, ...]:
    return tuple(load_corpus())


def get_law(law_id: str) -> LawDocument | None:
    return next((d for d in get_corpus() if d.id == law_id), None)
