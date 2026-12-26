"""Graph wiring.

    START -> analyze --(legal)--> retrieve -> grade --(relevant)--> generate -> END
                  \\                    ^         \\
                   \\                   |          '--(nothing relevant, once)--> rewrite
                    '--(greeting / out of scope)--> respond_direct -> END
"""

from __future__ import annotations

from langgraph.checkpoint.base import BaseCheckpointSaver
from langgraph.graph import END, START, StateGraph

from app.agent import nodes
from app.agent.state import AgentState

STATUS_LABELS = {
    "analyze": "Understanding your question",
    "retrieve": "Searching Pakistani law",
    "grade": "Checking relevance of sources",
    "rewrite": "Refining the search",
    "generate": "Writing your answer",
    "respond_direct": "Replying",
}


def build_graph(checkpointer: BaseCheckpointSaver | None = None):
    g = StateGraph(AgentState)
    g.add_node("analyze", nodes.analyze)
    g.add_node("retrieve", nodes.retrieve)
    g.add_node("grade", nodes.grade)
    g.add_node("rewrite", nodes.rewrite)
    g.add_node("generate", nodes.generate)
    g.add_node("respond_direct", nodes.respond_direct)

    g.add_edge(START, "analyze")
    g.add_conditional_edges("analyze", nodes.route_after_analyze, ["retrieve", "respond_direct"])
    g.add_edge("retrieve", "grade")
    g.add_conditional_edges("grade", nodes.route_after_grade, ["rewrite", "generate"])
    g.add_edge("rewrite", "retrieve")
    g.add_edge("generate", END)
    g.add_edge("respond_direct", END)
    return g.compile(checkpointer=checkpointer)
