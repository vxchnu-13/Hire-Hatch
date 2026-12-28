import json
from pathlib import Path

import httpx

from app import chat, rag
from eval.run_rag import metrics

CASES = json.loads((Path(__file__).parents[1] / "eval" / "rag_cases.json").read_text(encoding="utf-8"))


def test_notes_are_split_and_every_label_exists():
    chunks = rag.load_chunks()
    assert len({c["id"] for c in chunks}) == len(chunks) >= 15
    assert {c["title"] for c in CASES if c["title"]} <= {c["title"] for c in chunks}


def test_search_failure_gives_no_notes(monkeypatch):
    for name in ("SUPABASE_URL", "SUPABASE_SERVICE_ROLE_KEY", "GEMINI_API_KEY"):
        monkeypatch.setenv(name, "x")
    monkeypatch.setattr(httpx, "post", lambda url, **k: httpx.Response(500, request=httpx.Request("POST", url)))
    assert rag.search("How do I write a resume?", "Bearer t") == []


def test_chat_gets_the_notes_and_names_them(monkeypatch):
    seen = []
    monkeypatch.setattr(chat, "load_profile", lambda *a: {})
    monkeypatch.setattr(rag, "search", lambda *a: [{"title": "A note", "body": "Note body", "similarity": 0.9}])
    monkeypatch.setattr(chat, "ask_gemini", lambda system, *a, **k: seen.append(system) or "Advice.")
    request = chat.ChatRequest(messages=[chat.Message(role="user", content="How do I write a resume?")])
    reply = chat.chat(request, {"id": "u"}, "Bearer t")["reply"]
    assert "Note body" in seen[0]
    assert reply == "Advice.\n\nFrom HireHatch notes: A note"


def test_metrics():
    assert metrics([["a", "b"], ["a", "b"]], ["a", "b"]) == {"hit@1": 0.5, "hit@3": 1.0, "mrr": 0.75}
