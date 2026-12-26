"""Small SQLite repository for chat-session metadata and uploaded documents.

Conversation *content* lives in the LangGraph checkpointer (agent memory); this store keeps the
user-facing index (titles, ownership, timestamps) and extracted document text.
"""

from __future__ import annotations

import json
import sqlite3
import threading
import time
import uuid
from functools import lru_cache
from pathlib import Path

from app.core.config import get_settings

_SCHEMA = """
CREATE TABLE IF NOT EXISTS sessions (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    title TEXT NOT NULL,
    created_at REAL NOT NULL,
    updated_at REAL NOT NULL,
    message_count INTEGER NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON sessions(user_id, updated_at DESC);
CREATE TABLE IF NOT EXISTS documents (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL,
    filename TEXT NOT NULL,
    mime TEXT NOT NULL,
    chars INTEGER NOT NULL,
    pages INTEGER,
    text TEXT NOT NULL,
    analysis TEXT,
    created_at REAL NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_documents_user ON documents(user_id, created_at DESC);
"""


class Store:
    def __init__(self, path: Path):
        self._conn = sqlite3.connect(str(path), check_same_thread=False)
        self._conn.row_factory = sqlite3.Row
        self._lock = threading.Lock()
        with self._lock:
            self._conn.executescript(_SCHEMA)
            self._conn.commit()

    def _exec(self, sql: str, params: tuple = ()) -> list[sqlite3.Row]:
        with self._lock:
            cur = self._conn.execute(sql, params)
            rows = cur.fetchall()
            self._conn.commit()
            return rows

    # ------------------------------------------------------------------ sessions
    def create_session(self, user_id: str, title: str = "New chat") -> dict:
        now = time.time()
        sid = str(uuid.uuid4())
        self._exec(
            "INSERT INTO sessions (id, user_id, title, created_at, updated_at) VALUES (?,?,?,?,?)",
            (sid, user_id, title[:120], now, now),
        )
        return self.get_session(sid, user_id)  # type: ignore[return-value]

    def get_session(self, sid: str, user_id: str) -> dict | None:
        rows = self._exec("SELECT * FROM sessions WHERE id=? AND user_id=?", (sid, user_id))
        return dict(rows[0]) if rows else None

    def list_sessions(self, user_id: str, limit: int = 50) -> list[dict]:
        rows = self._exec(
            "SELECT * FROM sessions WHERE user_id=? ORDER BY updated_at DESC LIMIT ?", (user_id, limit)
        )
        return [dict(r) for r in rows]

    def touch_session(self, sid: str, *, title: str | None = None, added_messages: int = 0) -> None:
        if title:
            self._exec(
                "UPDATE sessions SET title=?, updated_at=?, message_count=message_count+? WHERE id=?",
                (title[:120], time.time(), added_messages, sid),
            )
        else:
            self._exec(
                "UPDATE sessions SET updated_at=?, message_count=message_count+? WHERE id=?",
                (time.time(), added_messages, sid),
            )

    def rename_session(self, sid: str, user_id: str, title: str) -> bool:
        with self._lock:
            cur = self._conn.execute(
                "UPDATE sessions SET title=? WHERE id=? AND user_id=?", (title[:120], sid, user_id)
            )
            self._conn.commit()
            return cur.rowcount > 0

    def delete_session(self, sid: str, user_id: str) -> bool:
        with self._lock:
            cur = self._conn.execute("DELETE FROM sessions WHERE id=? AND user_id=?", (sid, user_id))
            self._conn.commit()
            return cur.rowcount > 0

    # ----------------------------------------------------------------- documents
    def add_document(self, user_id: str, filename: str, mime: str, text: str, pages: int | None) -> dict:
        did = str(uuid.uuid4())
        self._exec(
            "INSERT INTO documents (id, user_id, filename, mime, chars, pages, text, created_at) "
            "VALUES (?,?,?,?,?,?,?,?)",
            (did, user_id, filename, mime, len(text), pages, text, time.time()),
        )
        return self.get_document(did, user_id)  # type: ignore[return-value]

    def get_document(self, did: str, user_id: str) -> dict | None:
        rows = self._exec("SELECT * FROM documents WHERE id=? AND user_id=?", (did, user_id))
        if not rows:
            return None
        doc = dict(rows[0])
        doc["analysis"] = json.loads(doc["analysis"]) if doc.get("analysis") else None
        return doc

    def save_analysis(self, did: str, analysis: dict) -> None:
        self._exec("UPDATE documents SET analysis=? WHERE id=?", (json.dumps(analysis, ensure_ascii=False), did))

    def delete_document(self, did: str, user_id: str) -> bool:
        with self._lock:
            cur = self._conn.execute("DELETE FROM documents WHERE id=? AND user_id=?", (did, user_id))
            self._conn.commit()
            return cur.rowcount > 0


@lru_cache
def get_store() -> Store:
    return Store(get_settings().sqlite_path)
