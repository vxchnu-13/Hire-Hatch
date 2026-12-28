"""Retrieval: career notes are embedded with Gemini, stored in Supabase (pgvector) and the closest ones are
given to the chat. If any step fails, chat carries on without notes."""
import os
from pathlib import Path

import httpx

KNOWLEDGE = Path(__file__).resolve().parents[1] / "knowledge"
DIMENSIONS = 768  # must match vector(768) in supabase/008_knowledge.sql
TOP_K = 3
MIN_SIMILARITY = 0.62  # from python -m eval.run_rag: right notes scored 0.69+, off-topic 0.56 or less


def load_chunks() -> list[dict]:
    """One chunk per '## heading' in backend/knowledge."""
    chunks = []
    for path in sorted(KNOWLEDGE.glob("*.md")):
        for block in path.read_text(encoding="utf-8").split("\n## "):
            title, _, body = block.removeprefix("## ").partition("\n")
            if body.strip():
                chunks.append({"id": f"{path.stem}: {title.strip()}", "title": title.strip(), "body": body.strip()})
    return chunks


def as_query(text: str) -> str:
    return f"task: search result | query: {text}"


def as_document(chunk: dict) -> str:
    return f"title: {chunk['title']} | text: {chunk['body']}"


def embed(text: str) -> list[float]:
    model = os.getenv("GEMINI_EMBED_MODEL") or "gemini-embedding-2"
    base = os.getenv("GEMINI_BASE_URL", "https://generativelanguage.googleapis.com")
    res = httpx.post(
        f"{base}/v1beta/models/{model}:embedContent",
        headers={"x-goog-api-key": os.getenv("GEMINI_API_KEY", "")},
        json={"content": {"parts": [{"text": text}]}, "embedContentConfig": {"outputDimensionality": DIMENSIONS}},
        timeout=20,
    )
    res.raise_for_status()
    return res.json()["embedding"]["values"]


def search(question: str, authorization: str) -> list[dict]:
    url, key = os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if not (url and key and os.getenv("GEMINI_API_KEY")) or len(question.strip()) < 12:
        return []
    try:
        res = httpx.post(
            f"{url}/rest/v1/rpc/match_knowledge",
            headers={"apikey": key, "Authorization": authorization},
            json={"query": str(embed(as_query(question[:2000]))), "match_count": TOP_K},
            timeout=10,
        )
        res.raise_for_status()
        return [row for row in res.json() if row["similarity"] >= MIN_SIMILARITY]
    except Exception as err:  # notes are a bonus: never break the chat over them
        print("notes search skipped:", err)
        return []
