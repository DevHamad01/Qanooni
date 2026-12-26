# Qanooni: AI Legal Assistant for Pakistan

Qanooni answers everyday legal questions about Pakistani law in **English, Urdu and Roman Urdu**. It grounds
every answer in a curated corpus of Pakistani statutes and cites the sections it relied on. It also analyses
uploaded legal documents (rent agreements, notices, contracts) and points people to the right kind of lawyer.

It has two parts:

- **`backend/`**: a FastAPI service that runs a corrective-RAG agent built with **LangGraph**, on a hybrid
  retrieval pipeline (dense + BM25 + cross-encoder rerank) over a Chroma vector store.
- **`src/`**: an Angular 22 web app (standalone components, signals, Tailwind v4) that streams answers token by
  token over Server-Sent Events.

> Qanooni gives general legal information, not legal advice. The lawyer directory contains sample data.

---

## Features

| Area | What it does |
| --- | --- |
| **Legal chat** (`/chat`) | Streaming answers with inline `[n]` citations linked to statute sections, live agent status ("Searching Pakistani laws…"), stored conversation history, retry/stop, voice input, and emergency guidance (helplines first) for urgent situations. |
| **Document analysis** (`/scan`) | Upload a PDF, DOCX, XLSX, CSV, TXT or image (images are read by a vision model), or paste text. The result includes a structured summary, key clauses, rights, obligations, red flags with severity, and next steps, all checked against the relevant laws. You can then ask follow-up questions about the document in chat. |
| **Law library** (`/laws`) | 15 statutes, browsable by category, with keyword and semantic search across sections, plus "Ask about this law". |
| **Find a lawyer** (`/lawyers`) | Filter by city and specialisation. The chat suggests a specialisation based on the question. |
| **Auth** | Optional Firebase email/Google login. Without Firebase, guest mode keeps each browser's chats separate. |

---

## Architecture

```text
Angular SPA ──/api (SSE)──► FastAPI
                             │
                             ├─ LangGraph agent  (AsyncSqliteSaver checkpointer = conversation memory)
                             │     analyze ─► retrieve ─► grade ─┬─► generate ─► END
                             │        │                          └─► rewrite ─► retrieve (max 1 retry)
                             │        └─► respond_direct (greetings / off-topic)
                             │
                             ├─ Hybrid retriever
                             │     multi-query + Roman-Urdu glossary expansion
                             │     ├─ dense: Chroma + multilingual MiniLM embeddings (FastEmbed / ONNX)
                             │     ├─ dense, filtered by the predicted legal category
                             │     └─ sparse: BM25
                             │     ─► Reciprocal Rank Fusion ─► cross-encoder rerank ─► top-k
                             │
                             ├─ Document pipeline: extract ─► chunk & index (per user) ─► map-reduce ─► RAG-grounded analysis
                             └─ SQLite: sessions & documents (scoped per user)
```

### AI engineering practices used

- **RAG with citations.** The knowledge base is section-aware Markdown with YAML front-matter, split into
  chunks that carry a contextual header ("Law title — Section"). Answers cite `[n]` sources, and the UI shows
  each source's text.
- **Hybrid retrieval.** Dense and sparse results are fused with RRF, then re-scored by a cross-encoder
  (`ms-marco-MiniLM-L-6-v2`). The reranker is skipped for Urdu-script queries, where it hurts.
- **Multilingual handling.** A multilingual embedding model, plus a Roman-Urdu→English legal glossary
  ("khula", "zamanat", "kirayedar"…) for query expansion. Answers are given in the user's language.
- **Corrective RAG (LangGraph).** An LLM grades whether the retrieved context is relevant. If it isn't, the
  agent rewrites the search query once. If there is still no usable context, it says so instead of guessing.
- **Structured outputs.** Query analysis, relevance grading, query rewriting and document analysis return
  Pydantic schemas.
- **Multi-provider model routing with failover.** Each role has an ordered list of `provider:model`
  candidates, and every call fails over to the next provider on errors such as an outage, a rate limit or a
  removed model:

  | Role | Used for | Chain |
  | --- | --- | --- |
  | main | answers, document analysis | Groq `gpt-oss-120b` → Gemini 3.5 Flash-Lite → Gemini 3.5 Flash |
  | fast | query analysis, grading, rewriting | Groq `gpt-oss-20b` → Gemini 3.5 Flash-Lite |
  | vision | OCR of photos and scans | Gemini 3.5 Flash → Gemini 3.5 Flash-Lite |

  Providers without a key are skipped. Every chain can be changed in `.env`, and every LLM step also has a
  heuristic fallback. The context window is trimmed to fit, and citations and language labels are
  normalised deterministically after the model responds.
- **Versioned prompts** live in `backend/app/llm/prompts.py`.
- **Idempotent ingestion.** The index is rebuilt only when the corpus content fingerprint changes.
- **Evaluation.** A golden set of 31 English, Roman Urdu and Urdu questions measures hit@k, MRR and section
  hits; an optional LLM judge scores faithfulness, relevance and citation validity (see
  [`backend/evals/`](backend/evals/README.md)).
- **Testing.** 46 offline tests use a fake chat model, so CI never calls a paid API.
- **Production basics.**
  - SSE streaming that stops when the client disconnects.
  - Per-user rate limiting and data scoping.
  - Firebase ID-token verification.
  - Structured JSON logs with request IDs.
  - Typed error responses.
  - Optional LangSmith tracing.
  - API keys never reach the browser.

### Retrieval quality (golden set)

| Configuration | hit@1 | hit@3 | MRR | Roman Urdu hit@3 |
| --- | --- | --- | --- | --- |
| Hybrid (dense + BM25, RRF) + cross-encoder | 0.806 | 0.935 | 0.871 | 0.75 |
| + Roman-Urdu query expansion, KB wording fixes | **0.903** | **1.000** | **0.952** | **1.00** |

---

## Getting started

### Prerequisites

- Node.js 22.22+ or 24.15+, and npm
- Python 3.12 with [uv](https://docs.astral.sh/uv/)
- An API key for [Groq](https://console.groq.com/keys), [Google Gemini](https://aistudio.google.com/apikey) or both (both gives automatic failover). Image OCR needs Gemini.

### 1. Configure

```bash
cp .env.example .env        # set GROQ_API_KEY and/or GOOGLE_API_KEY (Firebase is optional)
```

Both the backend and the Angular build read the repo-root `.env`. Only public values (Firebase web config,
API URL) are passed to the browser.

### 2. Backend

```bash
cd backend
uv sync                                  # install dependencies
uv run python -m app.rag.ingest          # optional: the API also indexes on startup
uv run python -m uvicorn app.main:app --reload --reload-dir app --port 8010
```

The first start downloads the embedding and reranker models (about 330 MB, cached in `backend/data/models`).
Check the service at <http://127.0.0.1:8010/api/health>. Interactive API docs are at `/docs`.

### 3. Frontend

```bash
npm install
npm start                                # http://localhost:4200, with /api proxied to 127.0.0.1:8010
```

The same tasks are available as npm scripts from the repo root:

| Script | Runs |
| --- | --- |
| `npm start` | Angular dev server |
| `npm run api` | FastAPI with auto-reload on port 8010 |
| `npm run api:ingest` | (Re)build the vector index |
| `npm run api:test` | Backend test suite |
| `npm run api:eval` | Retrieval evaluation on the golden set |
| `npm run build` | Production build of the web app |

Without any LLM key, the law library and lawyer directory still work. Chat and document analysis
return a clear "AI model is not configured" message.

---

## API

| Method | Path | Purpose |
| --- | --- | --- |
| GET | `/api/health` | Status, model config, index size |
| POST | `/api/chat/stream` | Ask a question (SSE events: `session`, `status`, `retrieved`, `token`, `done`, `error`) |
| POST | `/api/chat` | Same as above, without streaming |
| GET / PATCH / DELETE | `/api/chat/sessions[/{id}]` | List, read, rename and delete conversations |
| POST | `/api/documents` | Upload a document (up to 10 MB) |
| POST | `/api/documents/{id}/analyze` | Structured legal analysis of an uploaded document |
| POST | `/api/documents/analyze-text` | Analyse pasted text |
| GET | `/api/laws`, `/api/laws/{id}`, `/api/laws/search?q=` | Law library and semantic search |
| GET | `/api/lawyers?city=&specialization=&q=` | Lawyer directory |

Authentication: send `Authorization: Bearer <Firebase ID token>`, or `X-Guest-Id: <uuid>` in guest mode.

---

## Project structure

```text
backend/
  app/
    agent/        LangGraph state, nodes, graph (corrective RAG)
    rag/          corpus loader, chunking, embeddings, Chroma, BM25, query expansion, hybrid retriever, ingest
    documents/    text extraction (PDF/DOCX/XLSX/CSV/images), analyzer (map-reduce + RAG)
    llm/          model factory (routing + fallback), versioned prompts
    api/routes/   health, chat (SSE), documents, laws & lawyers
    core/         settings, logging, errors, auth & rate limiting
    services/     SQLite store for sessions & documents
  knowledge_base/laws/   15 Pakistani statutes as section-structured Markdown
  evals/          golden set + evaluation runner
  tests/          offline test suite (fake LLM)
src/app/
  core/           API services (SSE client), models, auth, interceptor, guard
  features/       home, chat, documents (scan), laws, lawyers, auth, legal
  layouts/        navbar, footer
  shared/         markdown pipe (sanitised, citation-aware)
```

## Adding a law

1. Add `backend/knowledge_base/laws/<id>.md` with the same front-matter as the existing files and `## Section …`
   headings.
2. Restart the API, or run `npm run api:ingest`. The content fingerprint change triggers re-indexing.
3. Add questions about the new law to `backend/evals/golden_set.jsonl` and run `npm run api:eval`.

## License

Private / internal project.
