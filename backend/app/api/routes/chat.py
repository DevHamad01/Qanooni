"""Chat API: sessions + streaming (Server-Sent Events) over the LangGraph agent."""

from __future__ import annotations

import json
import logging
import time
from collections.abc import AsyncIterator

from fastapi import APIRouter, Depends, Request
from langchain_core.messages import AIMessage, AIMessageChunk, HumanMessage, RemoveMessage
from pydantic import BaseModel, Field, field_validator
from sse_starlette.sse import EventSourceResponse

from app.agent import nodes
from app.agent.graph import STATUS_LABELS
from app.api.deps import get_graph, require_llm
from app.core.errors import AppError, NotFoundError
from app.core.security import CurrentUser, get_current_user, rate_limited_user
from app.services.store import get_store

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/chat", tags=["chat"])

MAX_MESSAGE_CHARS = 4000


class ChatRequest(BaseModel):
    message: str = Field(min_length=1, max_length=MAX_MESSAGE_CHARS)
    session_id: str | None = None
    doc_ids: list[str] = Field(default_factory=list, max_length=3)

    @field_validator("message")
    @classmethod
    def _strip(cls, v: str) -> str:
        v = v.strip()
        if not v:
            raise ValueError("Message cannot be empty")
        return v


class SessionUpdate(BaseModel):
    title: str = Field(min_length=1, max_length=120)


def _serialize_message(m) -> dict | None:
    if isinstance(m, HumanMessage):
        return {
            "id": m.id,
            "role": "user",
            "content": m.content,
            "attachments": m.additional_kwargs.get("attachments", []),
        }
    if isinstance(m, AIMessage):
        return {
            "id": m.id,
            "role": "assistant",
            "content": m.content,
            "sources": m.additional_kwargs.get("sources", []),
            "category": m.additional_kwargs.get("category"),
            "suggested_specialization": m.additional_kwargs.get("suggested_specialization"),
        }
    return None


def _config(session_id: str, user: CurrentUser) -> dict:
    return {
        "configurable": {"thread_id": session_id},
        "recursion_limit": 25,
        "run_name": "qanoon_chat_turn",
        "metadata": {"user_id": user.id, "session_id": session_id},
        "tags": ["chat"],
    }


def _resolve_session(req: ChatRequest, user: CurrentUser) -> tuple[dict, bool]:
    store = get_store()
    if req.session_id:
        session = store.get_session(req.session_id, user.id)
        if not session:
            raise NotFoundError("Chat session not found.")
        return session, False
    return store.create_session(user.id, title=_title_from(req.message)), True


def _title_from(message: str) -> str:
    title = " ".join(message.split())
    return title if len(title) <= 60 else title[:57].rsplit(" ", 1)[0] + "…"


def _attachments(doc_ids: list[str], user: CurrentUser) -> list[dict]:
    store = get_store()
    out = []
    for did in doc_ids:
        doc = store.get_document(did, user.id)
        if not doc:
            raise NotFoundError("Attached document not found. Please upload it again.")
        out.append({"id": did, "filename": doc["filename"]})
    return out


async def _input(graph, config: dict, req: ChatRequest, attachments: list[dict]) -> dict:
    """Graph input for a new turn.

    If the previous turn was interrupted (client disconnected before the answer was saved), the thread ends
    with an unanswered HumanMessage. Drop it so history keeps strict user/assistant alternation and a retry
    doesn't duplicate the question.
    """
    messages: list = []
    state = await graph.aget_state(config)
    history = state.values.get("messages", []) if state else []
    if history and isinstance(history[-1], HumanMessage) and history[-1].id:
        messages.append(RemoveMessage(id=history[-1].id))
    messages.append(HumanMessage(req.message, additional_kwargs={"attachments": attachments}))
    return {"messages": messages, "doc_ids": [a["id"] for a in attachments]}


# ------------------------------------------------------------------------------------------- sessions
@router.get("/sessions")
async def list_sessions(user: CurrentUser = Depends(get_current_user)) -> list[dict]:
    return get_store().list_sessions(user.id)


@router.get("/sessions/{session_id}")
async def get_session(session_id: str, request: Request, user: CurrentUser = Depends(get_current_user)) -> dict:
    session = get_store().get_session(session_id, user.id)
    if not session:
        raise NotFoundError("Chat session not found.")
    state = await get_graph(request).aget_state(_config(session_id, user))
    msgs = [m for m in (_serialize_message(x) for x in state.values.get("messages", [])) if m]
    return {**session, "messages": msgs}


@router.patch("/sessions/{session_id}")
async def rename_session(session_id: str, body: SessionUpdate, user: CurrentUser = Depends(get_current_user)):
    if not get_store().rename_session(session_id, user.id, body.title.strip()):
        raise NotFoundError("Chat session not found.")
    return get_store().get_session(session_id, user.id)


@router.delete("/sessions/{session_id}", status_code=204)
async def delete_session(session_id: str, request: Request, user: CurrentUser = Depends(get_current_user)):
    if not get_store().delete_session(session_id, user.id):
        raise NotFoundError("Chat session not found.")
    checkpointer = get_graph(request).checkpointer
    if checkpointer is not None and hasattr(checkpointer, "adelete_thread"):
        await checkpointer.adelete_thread(session_id)  # forget the agent memory as well (privacy)


# ------------------------------------------------------------------------------------------- turns
@router.post("")
async def chat(req: ChatRequest, request: Request, user: CurrentUser = Depends(rate_limited_user)) -> dict:
    """Non-streaming variant (used by evals, scripts and clients without SSE)."""
    require_llm()
    session, _ = _resolve_session(req, user)
    attachments = _attachments(req.doc_ids, user)
    graph, config = get_graph(request), _config(session["id"], user)
    result = await graph.ainvoke(await _input(graph, config, req, attachments), config)
    get_store().touch_session(session["id"], added_messages=2)
    return {"session_id": session["id"], "message": _serialize_message(result["messages"][-1])}


@router.post("/stream")
async def chat_stream(req: ChatRequest, request: Request, user: CurrentUser = Depends(rate_limited_user)):
    require_llm()
    session, created = _resolve_session(req, user)
    attachments = _attachments(req.doc_ids, user)
    graph = get_graph(request)
    config = _config(session["id"], user)
    graph_input = await _input(graph, config, req, attachments)

    async def events() -> AsyncIterator[dict]:
        def ev(name: str, data) -> dict:
            return {"event": name, "data": json.dumps(data, ensure_ascii=False)}

        t0 = time.perf_counter()
        streamed_tokens = 0
        final: AIMessage | None = None
        state_view: dict = {}
        if created:
            yield ev("session", get_store().get_session(session["id"], user.id))
        yield ev("status", {"step": "analyze", "label": STATUS_LABELS["analyze"]})
        try:
            async for mode, payload in graph.astream(graph_input, config, stream_mode=["updates", "messages"]):
                if await request.is_disconnected():
                    logger.info("client disconnected; stopping generation")
                    break
                if mode == "messages":
                    chunk, meta = payload
                    if (
                        isinstance(chunk, AIMessageChunk)
                        and meta.get("langgraph_node") in ("generate", "respond_direct")
                        and chunk.content
                    ):
                        streamed_tokens += 1
                        yield ev("token", {"text": chunk.content})
                    continue
                for node, update in (payload or {}).items():
                    if not isinstance(update, dict):
                        continue
                    state_view.update(update)
                    next_step = None
                    if node == "analyze":
                        next_step = nodes.route_after_analyze(state_view)  # type: ignore[arg-type]
                    elif node == "retrieve":
                        next_step = "grade"
                        yield ev("retrieved", {"count": len(update.get("documents", []))})
                    elif node == "grade":
                        next_step = nodes.route_after_grade(state_view)  # type: ignore[arg-type]
                    elif node == "rewrite":
                        next_step = "retrieve"
                    elif node in ("generate", "respond_direct"):
                        final = update["messages"][-1]
                    if next_step:
                        yield ev("status", {"step": next_step, "label": STATUS_LABELS[next_step]})
        except AppError as exc:
            yield ev("error", {"code": exc.code, "message": exc.message})
            return
        except Exception as exc:  # surface a friendly error, keep details in logs
            logger.exception("chat turn failed")
            msg = "The AI service is temporarily unavailable. Please try again in a moment."
            if "rate limit" in str(exc).lower() or "429" in str(exc):
                msg = "The AI provider is rate-limiting requests right now. Please wait a minute and retry."
            yield ev("error", {"code": "generation_failed", "message": msg})
            return

        if final is None:
            return
        if streamed_tokens == 0 and final.content:  # model didn't stream (e.g. fallback) -> send whole answer
            yield ev("token", {"text": final.content})
        get_store().touch_session(session["id"], added_messages=2)
        payload = _serialize_message(final) or {}
        logger.info(
            "chat turn done session=%s tokens_streamed=%d sources=%d ms=%.0f",
            session["id"],
            streamed_tokens,
            len(payload.get("sources", [])),
            (time.perf_counter() - t0) * 1000,
        )
        yield ev("done", {**payload, "session_id": session["id"]})

    return EventSourceResponse(events(), ping=15, headers={"X-Accel-Buffering": "no"})
