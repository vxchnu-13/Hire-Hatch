"""How often does retrieval find the right note? Run from the backend folder (uses Gemini quota):

    python -m eval.run_rag

Compares embeddings with a plain shared-words baseline, and shows where to put MIN_SIMILARITY.
The cosine similarity is the same one pgvector's <=> operator gives, so no database is needed.
"""
import json
import math
import re
import time
from pathlib import Path

from dotenv import load_dotenv

from app import rag

HERE = Path(__file__).parent


def cosine(a, b):
    return sum(x * y for x, y in zip(a, b)) / (math.hypot(*a) * math.hypot(*b))


def shared_words(question, chunk):
    words = lambda text: {w for w in re.findall(r"[a-z]+", text.lower()) if len(w) > 2}
    return len(words(question) & words(chunk["title"] + " " + chunk["body"]))


def metrics(ranked, wanted):
    """ranked: titles best first for each question; wanted: the right title for each."""
    places = [r.index(w) + 1 for r, w in zip(ranked, wanted)]
    n = len(places)
    return {"hit@1": sum(p == 1 for p in places) / n, "hit@3": sum(p <= 3 for p in places) / n,
            "mrr": sum(1 / p for p in places) / n}


def paced(text):
    time.sleep(1)
    return rag.embed(text)


def main():
    load_dotenv(HERE.parents[1] / ".env")
    chunks = rag.load_chunks()
    cases = json.loads((HERE / "rag_cases.json").read_text(encoding="utf-8"))
    vectors = [paced(rag.as_document(c)) for c in chunks]
    wanted, by_words, by_meaning, right, noise = [], [], [], [], []
    for case in cases:
        query = paced(rag.as_query(case["q"]))
        scored = sorted(((cosine(query, v), c["title"]) for v, c in zip(vectors, chunks)), reverse=True)
        if case["title"] is None:
            noise.append(scored[0][0])
            continue
        wanted.append(case["title"])
        by_meaning.append([title for _, title in scored])
        by_words.append([c["title"] for c in sorted(chunks, key=lambda c: -shared_words(case["q"], c))])
        right.append(next(s for s, title in scored if title == case["title"]))
    lines = ["# Retrieval evaluation", "",
             f"{len(chunks)} notes, {len(wanted)} labelled questions, {len(noise)} off-topic ones.", "",
             "| Method | hit@1 | hit@3 | MRR |", "|---|---|---|---|"]
    for name, ranked in (("Shared words", by_words), ("Gemini embeddings", by_meaning)):
        m = metrics(ranked, wanted)
        lines.append(f"| {name} | {m['hit@1']:.2f} | {m['hit@3']:.2f} | {m['mrr']:.2f} |")
    lines += ["", "## Threshold", "", "| MIN_SIMILARITY | Right note kept | Off-topic given notes |", "|---|---|---|"]
    for t in (0.45, 0.5, 0.55, 0.6, 0.65, 0.7, 0.75):
        lines.append(f"| {t} | {sum(s >= t for s in right) / len(right):.2f} | {sum(s >= t for s in noise) / len(noise):.2f} |")
    lines += ["", f"Right note similarity: {min(right):.2f} to {max(right):.2f}. Off-topic best: {min(noise):.2f} to {max(noise):.2f}."]
    text = "\n".join(lines) + "\n"
    (HERE / "rag_results.md").write_text(text, encoding="utf-8")
    print(text)


if __name__ == "__main__":
    main()
