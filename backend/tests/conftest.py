from __future__ import annotations

import os
import shutil
import tempfile
from pathlib import Path

# Isolate test data (SQLite, Chroma) from the developer's data dir, but reuse downloaded models.
_BACKEND = Path(__file__).resolve().parents[1]
_TMP = Path(tempfile.mkdtemp(prefix="qanooni-tests-"))
os.environ["DATA_DIR"] = str(_TMP)
os.environ["MODEL_CACHE_DIR"] = str(_BACKEND / "data" / "models")
os.environ["GROQ_API_KEY"] = ""  # tests never call a real provider
os.environ["GOOGLE_API_KEY"] = ""
os.environ["RATE_LIMIT_PER_MINUTE"] = "1000"
os.environ["ENVIRONMENT"] = "test"

import pytest  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from langgraph.checkpoint.memory import InMemorySaver  # noqa: E402

from app.llm.factory import set_llm_provider  # noqa: E402
from tests.fakes import FakeProvider, make_fake  # noqa: E402


@pytest.fixture(scope="session", autouse=True)
def built_index():
    from app.rag.ingest import ingest

    ingest()
    yield
    shutil.rmtree(_TMP, ignore_errors=True)


@pytest.fixture
def fake_llm():
    model = make_fake()
    set_llm_provider(FakeProvider(model))
    yield model
    set_llm_provider(None)


@pytest.fixture
def client():
    from app.main import create_app

    app = create_app(checkpointer=InMemorySaver(), run_ingest=False)
    with TestClient(app) as c:
        c.headers.update({"X-Guest-Id": "test-user-123"})
        yield c
