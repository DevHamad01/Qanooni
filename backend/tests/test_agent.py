from __future__ import annotations

from langchain_core.messages import AIMessage, HumanMessage
from langgraph.checkpoint.memory import InMemorySaver

from app.agent.graph import build_graph
from app.agent.nodes import heuristic_analysis
from app.agent.schemas import QueryAnalysis, RelevanceGrade
from app.llm.factory import set_llm_provider
from tests.fakes import FakeProvider, make_fake

CFG = {"configurable": {"thread_id": "t1"}}


async def test_legal_question_is_answered_with_sources(fake_llm):
    graph = build_graph(InMemorySaver())
    out = await graph.ainvoke({"messages": [HumanMessage("Police refused to register my FIR")]}, CFG)
    final = out["messages"][-1]
    assert isinstance(final, AIMessage)
    sources = final.additional_kwargs["sources"]
    assert sources and sources[0]["index"] == 1
    assert any(s["law_id"] == "crpc-1898" for s in sources)
    assert final.additional_kwargs["suggested_specialization"] == "Criminal"
    # the generator prompt carries numbered context
    gen_prompt = fake_llm.calls[-1][-1].content
    assert '<source id="1"' in gen_prompt


async def test_conversation_memory_persists_across_turns(fake_llm):
    graph = build_graph(InMemorySaver())
    await graph.ainvoke({"messages": [HumanMessage("Police refused to register my FIR")]}, CFG)
    out = await graph.ainvoke({"messages": [HumanMessage("What about bail?")]}, CFG)
    assert len(out["messages"]) == 4
    gen_messages = fake_llm.calls[-1]
    assert any("Police refused" in str(m.content) for m in gen_messages)


async def test_out_of_scope_skips_retrieval(fake_llm):
    graph = build_graph(InMemorySaver())
    out = await graph.ainvoke({"messages": [HumanMessage("Give me a biryani recipe")]}, CFG)
    assert out["messages"][-1].additional_kwargs["sources"] == []
    assert out.get("documents") in (None, [])


async def test_greeting_uses_no_routing_llm_call():
    model = make_fake(reply="Hello! How can I help?")
    set_llm_provider(FakeProvider(model))
    try:
        graph = build_graph(InMemorySaver())
        out = await graph.ainvoke({"messages": [HumanMessage("salam")]}, CFG)
        assert out["intent"] == "greeting"
        assert len(model.calls) == 1  # only the reply
    finally:
        set_llm_provider(None)


async def test_corrective_rag_rewrites_once_when_nothing_relevant():
    model = make_fake(structured={RelevanceGrade: lambda m: RelevanceGrade(relevant_ids=[])})
    set_llm_provider(FakeProvider(model))
    try:
        graph = build_graph(InMemorySaver())
        out = await graph.ainvoke({"messages": [HumanMessage("obscure question")]}, CFG)
        assert out["rewrites"] == 1
        assert out["messages"][-1].additional_kwargs["sources"] == []
        assert "No relevant statute excerpts" in model.calls[-1][-1].content
    finally:
        set_llm_provider(None)


async def test_analysis_failure_falls_back_to_heuristic():
    def boom(_):
        raise RuntimeError("tool calling failed")

    model = make_fake(structured={QueryAnalysis: boom})
    set_llm_provider(FakeProvider(model))
    try:
        graph = build_graph(InMemorySaver())
        out = await graph.ainvoke({"messages": [HumanMessage("Police refused to register my FIR")]}, CFG)
        assert out["intent"] == "legal_question"
        assert out["messages"][-1].additional_kwargs["sources"]
    finally:
        set_llm_provider(None)


def test_heuristic_detects_urdu_script_and_greetings():
    assert heuristic_analysis("میرا مسئلہ", False).language == "urdu"
    assert heuristic_analysis("hello!", False).intent == "greeting"
    assert heuristic_analysis("hello", True).intent == "legal_question"


def test_normalize_citations_and_answer_category():
    from app.agent.nodes import _answer_category, normalize_citations

    assert normalize_citations("Rent is due【1】 and appeal ［2］ lies.") == "Rent is due[1] and appeal [2] lies."
    sources = [
        {"index": 1, "kind": "law", "category": "Property"},
        {"index": 2, "kind": "law", "category": "Civil"},
        {"index": 3, "kind": "user_doc", "category": None},
    ]
    assert _answer_category("tenant must pay [1]", sources) == "Property"
    assert _answer_category("contract [2] and [2]", sources) == "Civil"
    assert _answer_category("no citations at all", sources) == "Property"  # best-ranked law
    assert _answer_category("x", []) is None
