"""Centralised, typed application settings (12-factor: everything comes from the environment)."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic import Field
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]
REPO_DIR = BACKEND_DIR.parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        # Backend-local .env wins over the repo-root .env (shared with the Angular app).
        env_file=(REPO_DIR / ".env", BACKEND_DIR / ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    # --- App -------------------------------------------------------------------------------
    app_name: str = "Qanooni AI"
    environment: str = Field(default="development", description="development | production | test")
    log_level: str = "INFO"
    cors_origins: list[str] = ["http://localhost:4200", "http://127.0.0.1:4200"]

    # --- LLM (provider-agnostic via langchain init_chat_model) ------------------------------
    groq_api_key: str | None = None
    llm_provider: str = "groq"
    # Large model: final answers + document analysis. Small model: routing, rewriting, grading.
    llm_model: str = "llama-3.3-70b-versatile"
    llm_fast_model: str = "llama-3.1-8b-instant"
    llm_fallback_model: str | None = "openai/gpt-oss-120b"
    llm_vision_model: str = "meta-llama/llama-4-scout-17b-16e-instruct"
    llm_temperature: float = 0.2
    llm_max_tokens: int = 2048
    llm_timeout_s: float = 60.0
    llm_max_retries: int = 2

    # --- RAG -------------------------------------------------------------------------------
    knowledge_base_dir: Path = BACKEND_DIR / "knowledge_base" / "laws"
    data_dir: Path = BACKEND_DIR / "data"
    model_cache_dir: Path = BACKEND_DIR / "data" / "models"  # downloaded ONNX models (shared across data dirs)
    embedding_model: str = "sentence-transformers/paraphrase-multilingual-MiniLM-L12-v2"
    rerank_enabled: bool = True
    rerank_model: str = "Xenova/ms-marco-MiniLM-L-6-v2"
    chunk_size: int = 1200
    chunk_overlap: int = 150
    retrieval_k: int = 12  # candidates per retriever before fusion
    final_k: int = 5  # documents handed to the generator
    min_rerank_score: float = -6.0  # cross-encoder logits below this are dropped as noise
    max_history_messages: int = 12  # context-window budget for conversation memory

    # --- Documents -------------------------------------------------------------------------
    max_upload_mb: int = 10
    max_document_chars: int = 120_000
    analysis_direct_chars: int = 14_000  # above this, map-reduce the document

    # --- Security --------------------------------------------------------------------------
    auth_required: bool = False
    firebase_project_id: str | None = None
    rate_limit_per_minute: int = 20

    # --- Observability (LangSmith is picked up automatically from LANGSMITH_* env vars) ---
    langsmith_tracing: bool = False

    @property
    def llm_configured(self) -> bool:
        if self.llm_provider == "groq":
            return bool(self.groq_api_key) and not self.groq_api_key.startswith("your_")
        return True

    @property
    def chroma_dir(self) -> Path:
        return self.data_dir / "chroma"

    @property
    def sqlite_path(self) -> Path:
        return self.data_dir / "qanooni.db"

    @property
    def checkpoint_path(self) -> Path:
        return self.data_dir / "checkpoints.db"


@lru_cache
def get_settings() -> Settings:
    settings = Settings()
    settings.data_dir.mkdir(parents=True, exist_ok=True)
    return settings
