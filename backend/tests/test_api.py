from __future__ import annotations

import io
import json

from app.llm.factory import set_llm_provider


def _sse(text: str) -> list[tuple[str, dict]]:
    events, name = [], None
    for line in text.splitlines():
        if line.startswith("event:"):
            name = line.split(":", 1)[1].strip()
        elif line.startswith("data:") and name:
            events.append((name, json.loads(line.split(":", 1)[1].strip())))
            name = None
    return events


def test_health(client):
    body = client.get("/api/health").json()
    assert body["status"] == "ok"
    assert body["index"]["ready"] is True


def test_laws_list_detail_and_search(client):
    laws = client.get("/api/laws").json()["laws"]
    assert {law["id"] for law in laws} >= {"crpc-1898", "peca-2016"}
    detail = client.get("/api/laws/peca-2016").json()
    assert any("Cyberstalking" in s["heading"] for s in detail["sections"])
    assert client.get("/api/laws/nope").status_code == 404
    results = client.get("/api/laws/search", params={"q": "cyber stalking"}).json()["results"]
    assert results[0]["law_id"] == "peca-2016"


def test_lawyers_filtering(client):
    body = client.get("/api/lawyers", params={"city": "Lahore", "specialization": "Family"}).json()
    assert body["lawyers"] and all(lw["city"] == "Lahore" for lw in body["lawyers"])
    assert all("Family" in lw["specializations"] for lw in body["lawyers"])


def test_chat_requires_configured_llm(client):
    set_llm_provider(None)
    r = client.post("/api/chat/stream", json={"message": "hello"})
    assert r.status_code == 503
    assert r.json()["error"]["code"] == "llm_not_configured"


def test_chat_validation(client, fake_llm):
    r = client.post("/api/chat", json={"message": "   "})
    assert r.status_code == 422
    r = client.post("/api/chat", json={"message": "x" * 5000})
    assert r.status_code == 422


def test_chat_stream_creates_session_and_persists_history(client, fake_llm):
    r = client.post("/api/chat/stream", json={"message": "Police refused to register my FIR"})
    assert r.status_code == 200
    events = _sse(r.text)
    names = [n for n, _ in events]
    assert names[0] == "session"
    assert "status" in names and "token" in names and names[-1] == "done"
    done = events[-1][1]
    assert done["sources"] and done["role"] == "assistant"
    streamed = "".join(d["text"] for n, d in events if n == "token")
    assert "section 154" in streamed

    sid = events[0][1]["id"]
    sessions = client.get("/api/chat/sessions").json()
    assert sessions[0]["id"] == sid and sessions[0]["message_count"] == 2
    history = client.get(f"/api/chat/sessions/{sid}").json()["messages"]
    assert [m["role"] for m in history] == ["user", "assistant"]
    assert history[1]["sources"]

    # follow-up turn reuses the session
    r2 = client.post("/api/chat/stream", json={"message": "and bail?", "session_id": sid})
    assert "session" not in [n for n, _ in _sse(r2.text)]
    assert len(client.get(f"/api/chat/sessions/{sid}").json()["messages"]) == 4


def test_sessions_are_scoped_per_user(client, fake_llm):
    sid = client.post("/api/chat", json={"message": "FIR question"}).json()["session_id"]
    other = {"X-Guest-Id": "someone-else-999"}
    assert client.get(f"/api/chat/sessions/{sid}", headers=other).status_code == 404
    assert client.delete(f"/api/chat/sessions/{sid}", headers=other).status_code == 404
    assert client.patch(f"/api/chat/sessions/{sid}", json={"title": "Renamed"}).json()["title"] == "Renamed"
    assert client.delete(f"/api/chat/sessions/{sid}").status_code == 204
    assert client.get(f"/api/chat/sessions/{sid}").status_code == 404


def test_document_upload_analyze_and_chat_attachment(client, fake_llm):
    text = "TENANCY AGREEMENT\nRent: Rs 50,000 per month.\nThe security deposit is non-refundable in all cases.\n" * 5
    r = client.post("/api/documents", files={"file": ("lease.txt", io.BytesIO(text.encode()), "text/plain")})
    assert r.status_code == 201, r.text
    doc = r.json()
    assert doc["filename"] == "lease.txt" and doc["chars"] > 100

    analysis = client.post(f"/api/documents/{doc['id']}/analyze", json={"language": "english"}).json()
    assert analysis["analysis"]["document_type"] == "Tenancy agreement"
    assert analysis["analysis"]["red_flags"][0]["severity"] == "high"
    assert analysis["sources"]
    assert client.get(f"/api/documents/{doc['id']}").json()["analysis"]

    r = client.post("/api/chat/stream", json={"message": "Is this deposit clause legal?", "doc_ids": [doc["id"]]})
    done = _sse(r.text)[-1][1]
    assert done["sources"][0]["kind"] == "user_doc"

    assert client.delete(f"/api/documents/{doc['id']}").status_code == 204
    assert client.get(f"/api/documents/{doc['id']}").status_code == 404


def test_document_rejects_unsupported_and_empty(client, fake_llm):
    r = client.post("/api/documents", files={"file": ("virus.exe", io.BytesIO(b"MZ..."), "application/octet-stream")})
    assert r.status_code == 422 and "Unsupported" in r.json()["error"]["message"]
    r = client.post("/api/documents", files={"file": ("empty.txt", io.BytesIO(b""), "text/plain")})
    assert r.status_code == 422


def test_analyze_pasted_text(client, fake_llm):
    r = client.post("/api/documents/analyze-text", json={"text": "This legal notice demands payment within 7 days."})
    assert r.status_code == 200
    assert r.json()["analysis"]["overall_risk"] == "high"


def test_rate_limiter():
    import pytest

    from app.core.errors import RateLimitError
    from app.core.security import RateLimiter

    lim = RateLimiter(per_minute=2)
    lim.check("u")
    lim.check("u")
    with pytest.raises(RateLimitError):
        lim.check("u")
    lim.check("other-user")


def test_interrupted_turn_is_replaced_on_retry(client, fake_llm):
    from langchain_core.messages import HumanMessage

    sid = client.post("/api/chat", json={"message": "FIR question"}).json()["session_id"]
    graph = client.app.state.graph
    config = {"configurable": {"thread_id": sid}}
    # simulate a client that disconnected after the question was checkpointed but before the answer
    client.portal.call(
        lambda: graph.aupdate_state(config, {"messages": [HumanMessage("unanswered question")]}, as_node="generate")
    )
    history = client.get(f"/api/chat/sessions/{sid}").json()["messages"]
    assert [m["role"] for m in history] == ["user", "assistant", "user"]

    client.post("/api/chat", json={"message": "unanswered question", "session_id": sid})
    history = client.get(f"/api/chat/sessions/{sid}").json()["messages"]
    assert [m["role"] for m in history] == ["user", "assistant", "user", "assistant"]
