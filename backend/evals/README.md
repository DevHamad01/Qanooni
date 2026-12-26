# Evaluations

`golden_set.jsonl` holds 31 real-world questions in English, Roman Urdu and Urdu, each labelled with the
statute (and section) that should be retrieved.

```bash
uv run python -m evals.run_eval                          # retrieval: hit@k, MRR, section hit, by language
uv run python -m evals.run_eval --generation --limit 10  # + end-to-end answers judged by an LLM (needs GROQ_API_KEY)
```

Results are written to `evals/results/` (git-ignored). Re-run after changing the corpus, chunking, embedding
model, retrieval parameters or prompts, and compare against the baseline below.

## Baseline (2026-12-26)

| Configuration                                  | hit@1 | hit@3 | MRR   | Roman Urdu hit@3 |
|------------------------------------------------|-------|-------|-------|------------------|
| Hybrid (dense + BM25, RRF) + cross-encoder      | 0.806 | 0.935 | 0.871 | 0.75             |
| + Roman-Urdu query expansion, KB wording fixes  | 0.903 | 1.000 | 0.952 | 1.00             |

Generation metrics reported with `--generation`: LLM-judged faithfulness (1–5), relevance (1–5),
citation rate, citation validity (every `[n]` refers to a real source) and whether the expected statute
reached the generator's context.
