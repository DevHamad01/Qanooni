"""FastAPI application factory."""

from __future__ import annotations

import asyncio
import logging
import time
import uuid
from contextlib import AsyncExitStack, asynccontextmanager

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse
from langgraph.checkpoint.base import BaseCheckpointSaver

from app.agent.graph import build_graph
from app.api.routes import chat, documents, health, laws
from app.core.config import get_settings
from app.core.errors import AppError
from app.core.logging import request_id_var, setup_logging

logger = logging.getLogger("qanooni")


def create_app(*, checkpointer: BaseCheckpointSaver | None = None, run_ingest: bool = True) -> FastAPI:
    settings = get_settings()
    setup_logging(settings.log_level, json_logs=settings.environment == "production")

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        async with AsyncExitStack() as stack:
            if run_ingest:
                from app.rag.ingest import ingest
                from app.rag.retriever import get_reranker, get_retriever

                await asyncio.to_thread(ingest)
                await asyncio.to_thread(get_retriever)  # warm BM25 + embeddings
                await asyncio.to_thread(get_reranker)
            saver = checkpointer
            if saver is None:
                from langgraph.checkpoint.sqlite.aio import AsyncSqliteSaver

                saver = await stack.enter_async_context(
                    AsyncSqliteSaver.from_conn_string(str(settings.checkpoint_path))
                )
            app.state.graph = build_graph(saver)
            logger.info("Qanooni API ready (llm_configured=%s)", settings.llm_configured)
            yield

    app = FastAPI(
        title=f"{settings.app_name} API",
        version="1.0.0",
        description="RAG + LangGraph legal assistant for Pakistani law",
        lifespan=lifespan,
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
        expose_headers=["X-Request-Id"],
    )

    @app.middleware("http")
    async def request_context(request: Request, call_next):
        rid = request.headers.get("X-Request-Id") or uuid.uuid4().hex[:12]
        token = request_id_var.set(rid)
        t0 = time.perf_counter()
        try:
            response = await call_next(request)
        finally:
            request_id_var.reset(token)
        response.headers["X-Request-Id"] = rid
        if request.url.path != "/api/health":
            logger.info(
                "%s %s -> %s %.0fms",
                request.method,
                request.url.path,
                response.status_code,
                (time.perf_counter() - t0) * 1000,
            )
        return response

    @app.exception_handler(AppError)
    async def app_error_handler(_: Request, exc: AppError):
        return JSONResponse(status_code=exc.status_code, content={"error": {"code": exc.code, "message": exc.message}})

    @app.exception_handler(RequestValidationError)
    async def validation_handler(_: Request, exc: RequestValidationError):
        first = exc.errors()[0] if exc.errors() else {}
        field = ".".join(str(p) for p in first.get("loc", [])[1:])
        msg = first.get("msg", "Invalid request")
        return JSONResponse(
            status_code=422,
            content={"error": {"code": "invalid_input", "message": f"{field}: {msg}" if field else msg}},
        )

    @app.exception_handler(Exception)
    async def unhandled(_: Request, exc: Exception):
        logger.exception("Unhandled error")
        return JSONResponse(
            status_code=500,
            content={"error": {"code": "internal_error", "message": "Something went wrong. Please try again."}},
        )

    for r in (health.router, chat.router, documents.router, laws.router):
        app.include_router(r, prefix="/api")
    return app


app = create_app()
