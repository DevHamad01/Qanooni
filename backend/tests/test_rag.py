from __future__ import annotations

import pytest
from langchain_core.documents import Document

from app.rag.bm25 import BM25Index, tokenize
from app.rag.chunking import chunk_corpus
from app.rag.corpus import get_corpus
from app.rag.retriever import get_retriever, reciprocal_rank_fusion

VALID_CATEGORIES = {"Constitutional", "Criminal", "Civil", "Family", "Property", "Digital", "Labor", "Consumer"}


def test_corpus_is_well_formed():
    corpus = get_corpus()
    assert len(corpus) >= 15
    for law in corpus:
        assert law.category in VALID_CATEGORIES, law.id
        assert law.key_provisions, law.id
        assert len(law.sections) >= 3, law.id


def test_chunks_have_contextual_headers_and_unique_ids():
    chunks = chunk_corpus(get_corpus())
    ids = [c.metadata["chunk_id"] for c in chunks]
    assert len(ids) == len(set(ids))
    for c in chunks:
        assert c.page_content.startswith(c.metadata["law_title"])
        assert c.metadata["kind"] == "law"


def test_tokenizer_keeps_section_numbers():
    assert "489-f" in tokenize("Section 489-F PPC dishonoured cheque")


def test_bm25_finds_exact_section():
    docs = [
        Document(page_content=t)
        for t in (
            "Section 489-F dishonestly issuing a cheque",
            "Section 379 theft",
            "Section 420 cheating",
            "Khula decree",
        )
    ]
    hits = BM25Index(docs).search("489-F cheque", k=2)
    assert hits[0][0].page_content.startswith("Section 489-F")


def test_rrf_rewards_agreement_between_retrievers():
    a, b, c = (Document(page_content=x, metadata={"chunk_id": x}) for x in "abc")
    fused = reciprocal_rank_fusion([[a, b, c], [b, a, c], [b, c, a]])
    assert [d.metadata["chunk_id"] for d, _ in fused][0] == "b"


@pytest.mark.parametrize(
    ("query", "expected_law"),
    [
        ("police refusing to register my FIR", "crpc-1898"),
        ("landlord is not returning my security deposit", "tenancy-laws"),
        ("cheque bounced what is the punishment", "ppc-1860"),
        ("someone is blackmailing me with private pictures online", "peca-2016"),
        ("how can a wife get khula", "family-courts-dissolution"),
        ("employer has not paid salary for three months", "labour-laws"),
        ("brother refusing to give sister her share of inheritance", "inheritance-succession"),
        ("میری تنخواہ تین مہینے سے نہیں ملی", "labour-laws"),
    ],
)
def test_hybrid_retrieval_hits_expected_statute(query, expected_law):
    results = get_retriever().retrieve([query], k=3)
    assert expected_law in [r.document.metadata["law_id"] for r in results]


def test_roman_urdu_query_expansion():
    from app.rag.query_expansion import expand_query

    assert "salary" in expand_query("meri tankhwah nahi mili")
    assert "landlord" in expand_query("malik makan advance wapas nahi kar raha")
    assert expand_query("How do I file an FIR?") is None


def test_plain_snippet_strips_markdown_and_truncates():
    from app.rag.retriever import plain_snippet

    md = "## Section 420\n\n**Cheating** and *dishonestly* inducing — see [PPC](http://x).\n- item one\n- item two"
    out = plain_snippet(md)
    assert "**" not in out and "##" not in out and "](" not in out
    assert out.startswith("Section 420 Cheating and dishonestly inducing")
    assert "item one item two" in out
    long = plain_snippet("word " * 200, limit=50)
    assert len(long) <= 51 and long.endswith("…")
