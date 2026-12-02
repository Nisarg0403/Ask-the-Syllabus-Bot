import os
import json
import sqlite3
import datetime
from typing import List, Dict, Any, Optional
from app.core.config import CHAT_DB_FILE


class ChatStore:
    """SQLite persistence for chat sessions, messages, and user feedback."""

    def __init__(self, db_path: str = CHAT_DB_FILE):
        self.db_path = db_path
        os.makedirs(os.path.dirname(self.db_path), exist_ok=True)
        self._init_db()

    def _connect(self):
        conn = sqlite3.connect(self.db_path)
        conn.row_factory = sqlite3.Row
        return conn

    def _init_db(self):
        with self._connect() as conn:
            conn.execute("""
                CREATE TABLE IF NOT EXISTS chat_sessions (
                    session_id TEXT PRIMARY KEY,
                    title TEXT NOT NULL,
                    created_at TEXT NOT NULL,
                    updated_at TEXT NOT NULL
                )
            """)
            conn.execute("""
                CREATE TABLE IF NOT EXISTS chat_messages (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT NOT NULL,
                    sender TEXT NOT NULL,
                    text TEXT NOT NULL,
                    sources_json TEXT DEFAULT '[]',
                    model TEXT DEFAULT '',
                    response_time TEXT DEFAULT '',
                    created_at TEXT NOT NULL,
                    FOREIGN KEY (session_id) REFERENCES chat_sessions(session_id) ON DELETE CASCADE
                )
            """)
            conn.execute("""
                CREATE TABLE IF NOT EXISTS message_feedback (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    session_id TEXT,
                    message_index INTEGER,
                    rating TEXT NOT NULL,
                    query TEXT DEFAULT '',
                    model TEXT DEFAULT '',
                    created_at TEXT NOT NULL
                )
            """)
            conn.commit()

    def list_sessions(self) -> List[Dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT session_id, title, created_at, updated_at FROM chat_sessions ORDER BY updated_at DESC LIMIT 50"
            ).fetchall()
            return [dict(r) for r in rows]

    def get_session_messages(self, session_id: str) -> List[Dict[str, Any]]:
        with self._connect() as conn:
            rows = conn.execute(
                "SELECT sender, text, sources_json, model, response_time, created_at FROM chat_messages WHERE session_id = ? ORDER BY id ASC",
                (session_id,)
            ).fetchall()
            result = []
            for r in rows:
                d = dict(r)
                try:
                    d["sources"] = json.loads(d.pop("sources_json") or "[]")
                except Exception:
                    d["sources"] = []
                result.append(d)
            return result

    def save_session(self, session_id: str, title: str, messages: List[Dict[str, Any]]) -> None:
        now = datetime.datetime.now(datetime.timezone.utc).isoformat()
        clean_title = (title or "New Chat").strip()[:80]
        with self._connect() as conn:
            existing = conn.execute(
                "SELECT session_id FROM chat_sessions WHERE session_id = ?", (session_id,)
            ).fetchone()
            if existing:
                conn.execute(
                    "UPDATE chat_sessions SET title = ?, updated_at = ? WHERE session_id = ?",
                    (clean_title, now, session_id)
                )
                conn.execute("DELETE FROM chat_messages WHERE session_id = ?", (session_id,))
            else:
                conn.execute(
                    "INSERT INTO chat_sessions (session_id, title, created_at, updated_at) VALUES (?, ?, ?, ?)",
                    (session_id, clean_title, now, now)
                )

            for m in messages:
                if m.get("isStreaming"):
                    continue
                conn.execute(
                    "INSERT INTO chat_messages (session_id, sender, text, sources_json, model, response_time, created_at) VALUES (?, ?, ?, ?, ?, ?, ?)",
                    (
                        session_id,
                        m.get("sender", "user"),
                        m.get("text", ""),
                        json.dumps(m.get("sources") or []),
                        m.get("model", ""),
                        m.get("responseTime", ""),
                        m.get("timeString", now)
                    )
                )
            conn.commit()

    def delete_session(self, session_id: str) -> None:
        with self._connect() as conn:
            conn.execute("DELETE FROM chat_messages WHERE session_id = ?", (session_id,))
            conn.execute("DELETE FROM chat_sessions WHERE session_id = ?", (session_id,))
            conn.commit()

    def save_feedback(
        self,
        rating: str,
        session_id: Optional[str] = None,
        message_index: Optional[int] = None,
        query: str = "",
        model: str = ""
    ) -> None:
        now = datetime.datetime.now(datetime.timezone.utc).isoformat()
        with self._connect() as conn:
            conn.execute(
                "INSERT INTO message_feedback (session_id, message_index, rating, query, model, created_at) VALUES (?, ?, ?, ?, ?, ?)",
                (session_id, message_index, rating, query[:300], model, now)
            )
            conn.commit()
