"""Offline evaluation harness.

Retrieval (no API key needed):
    python -m evals.run_eval
Reports hit@1/3/5 at statute level, section-level hit@5 and MRR, broken down by language.

End-to-end generation (needs GROQ_API_KEY):
    python -m evals.run_eval --generation --limit 10
Runs the full LangGraph agent and scores each answer with an LLM judge for faithfulness to the
retrieved sources and relevance to the question, and checks citation validity deterministically.
"""

from __future__ import annotations

import argparse
import asyncio
import json
import logging
import re
import statistics
import time
from collections import defaultdict
from pathlib import Path

from pydantic import BaseModel, Field

from app.core.logging import setup_logging
from app.rag.ingest import ingest
from app.rag.retriever import get_retriever

HERE = Path(__file__).parent
CITATION = re.compile(r"\[(\d+)\]")


def load_set(path: Path) -> list[dict]:
    return [json.loads(line) for line in path.read_text(encoding="utf-8").splitlines() if line.strip()]


def _section_match(doc_md: dict, expected: str) -> bool:
    return bool(expected) and expected.lower() in f"{doc_md.get('section', '')}".lower()


def eval_retrieval(items: list[dict], k: int = 5) -> dict:
    retriever = get_retriever()
    rows = []
    for it in items:
        t0 = time.perf_counter()
        results = retriever.retrieve([it["question"]], k=k)
        ms = (time.perf_counter() - t0) * 1000
        law_ids = [r.document.metadata["law_id"] for r in results]
        rank = next((i + 1 for i, lid in enumerate(law_ids) if lid == it["expected_law"]), None)
        sec_hit = any(
            r.document.metadata["law_id"] == it["expected_law"]
            and _section_match(r.document.metadata, it["expected_section"])
            for r in results
        )
        rows.append(
            {
                "id": it["id"],
                "lang": it["lang"],
                "rank": rank,
                "section_hit": sec_hit if it["expected_section"] else None,
                "top": [
                    f"{r.document.metadata['short_title']} | {r.document.metadata['section']}" for r in results[:3]
                ],
                "ms": round(ms),
            }
        )

    def summarize(rs: list[dict]) -> dict:
        n = len(rs)
        sec = [r["section_hit"] for r in rs if r["section_hit"] is not None]
        return {
            "n": n,
            "hit@1": round(sum(1 for r in rs if r["rank"] == 1) / n, 3),
            "hit@3": round(sum(1 for r in rs if r["rank"] and r["rank"] <= 3) / n, 3),
            "hit@5": round(sum(1 for r in rs if r["rank"] and r["rank"] <= 5) / n, 3),
            "mrr": round(sum(1 / r["rank"] for r in rs if r["rank"]) / n, 3),
            "section_hit@5": round(sum(sec) / len(sec), 3) if sec else None,
            "p50_ms": round(statistics.median(r["ms"] for r in rs)),
        }

    by_lang = defaultdict(list)
    for r in rows:
        by_lang[r["lang"]].append(r)
    return {
        "overall": summarize(rows),
        "by_language": {lang: summarize(rs) for lang, rs in by_lang.items()},
        "failures": [r for r in rows if not r["rank"] or r["rank"] > 3],
        "rows": rows,
    }


class JudgeVerdict(BaseModel):
    faithfulness: int = Field(ge=1, le=5, description="5 = every legal claim is supported by the sources")
    relevance: int = Field(ge=1, le=5, description="5 = directly and fully answers the question")
    unsupported_claims: list[str] = Field(default_factory=list)


JUDGE_SYSTEM = """You evaluate a legal assistant's answer. Score 1-5:
- faithfulness: are the legal claims (sections, penalties, procedures) supported by the SOURCES? Penalise \
invented sections or numbers.
- relevance: does the answer address the user's question helpfully?
List any unsupported claims."""


async def eval_generation(items: list[dict]) -> dict:
    from langchain_core.messages import HumanMessage, SystemMessage
    from langgraph.checkpoint.memory import InMemorySaver

    from app.agent.graph import build_graph
    from app.llm.factory import structured_llm

    graph = build_graph(InMemorySaver())
    judge = structured_llm(JudgeVerdict, "main")
    rows = []
    for i, it in enumerate(items):
        t0 = time.perf_counter()
        out = await graph.ainvoke(
            {"messages": [HumanMessage(it["question"])]}, {"configurable": {"thread_id": f"eval-{i}"}}
        )
        latency = time.perf_counter() - t0
        msg = out["messages"][-1]
        sources = msg.additional_kwargs.get("sources", [])
        cited = {int(n) for n in CITATION.findall(str(msg.content))}
        valid_citations = all(1 <= n <= len(sources) for n in cited)
        src_text = "\n\n".join(f"[{s['index']}] {s['title']} — {s['section']}: {s['snippet']}" for s in sources)
        verdict: JudgeVerdict = await judge.ainvoke(
            [
                SystemMessage(JUDGE_SYSTEM),
                HumanMessage(
                    f"QUESTION:\n{it['question']}\n\nSOURCES:\n{src_text or '(none)'}\n\nANSWER:\n{msg.content}"
                ),
            ]
        )
        rows.append(
            {
                "id": it["id"],
                "lang": it["lang"],
                "latency_s": round(latency, 2),
                "sources": len(sources),
                "citations": sorted(cited),
                "valid_citations": valid_citations,
                "has_citation": bool(cited),
                "expected_law_retrieved": any(s.get("law_id") == it["expected_law"] for s in sources),
                **verdict.model_dump(),
            }
        )
        print(
            f"  {it['id']:<20} faith={verdict.faithfulness} rel={verdict.relevance} cites={sorted(cited)} {latency:.1f}s"
        )
    n = len(rows)
    return {
        "n": n,
        "faithfulness_avg": round(sum(r["faithfulness"] for r in rows) / n, 2),
        "relevance_avg": round(sum(r["relevance"] for r in rows) / n, 2),
        "citation_rate": round(sum(r["has_citation"] for r in rows) / n, 3),
        "citation_validity": round(sum(r["valid_citations"] for r in rows) / n, 3),
        "expected_law_in_context": round(sum(r["expected_law_retrieved"] for r in rows) / n, 3),
        "p50_latency_s": statistics.median(r["latency_s"] for r in rows),
        "rows": rows,
    }


def main() -> None:
    setup_logging("WARNING")
    logging.getLogger("app").setLevel(logging.WARNING)
    p = argparse.ArgumentParser()
    p.add_argument("--generation", action="store_true", help="also run end-to-end answer evaluation (needs LLM key)")
    p.add_argument("--limit", type=int, default=0)
    p.add_argument("--k", type=int, default=5)
    args = p.parse_args()

    items = load_set(HERE / "golden_set.jsonl")
    if args.limit:
        items = items[: args.limit]
    ingest()
    report: dict = {"timestamp": time.strftime("%Y-%m-%dT%H:%M:%S"), "retrieval": eval_retrieval(items, args.k)}
    r = report["retrieval"]
    print("\nRETRIEVAL", json.dumps(r["overall"]))
    for lang, m in r["by_language"].items():
        print(f"  {lang:<11}", json.dumps(m))
    for f in r["failures"]:
        print(f"  MISS {f['id']}: rank={f['rank']} top={f['top']}")
    if args.generation:
        print("\nGENERATION")
        report["generation"] = asyncio.run(eval_generation(items))
        g = {k: v for k, v in report["generation"].items() if k != "rows"}
        print("  ", json.dumps(g))
    out_dir = HERE / "results"
    out_dir.mkdir(exist_ok=True)
    out = out_dir / f"eval-{time.strftime('%Y%m%d-%H%M%S')}.json"
    out.write_text(json.dumps(report, indent=2, ensure_ascii=False), encoding="utf-8")
    print(f"\nSaved {out}")


if __name__ == "__main__":
    main()
