import httpx
import pytest
from fastapi import HTTPException

from app import cache, chat

ASK = [chat.Message(role="user", content="hi")]


def gemini(monkeypatch, statuses):
    """Fake Gemini: statuses maps a model name to the status it returns. Records which models were called."""
    calls = []

    def post(url, **kwargs):
        model = url.split("/models/")[1].split(":")[0]
        calls.append(model)
        return httpx.Response(statuses.get(model, 200), json={"candidates": [{"content": {"parts": [{"text": model}]}}]})

    monkeypatch.setenv("GEMINI_API_KEY", "test")
    monkeypatch.setenv("GEMINI_MODEL", "main")
    monkeypatch.setenv("GEMINI_FALLBACK_MODEL", "light")
    monkeypatch.setattr(httpx, "post", post)
    return calls


def test_same_request_is_asked_once(monkeypatch):
    calls = gemini(monkeypatch, {})
    assert chat.ask_cached("s", ASK, str) == chat.ask_cached("s", ASK, str) == "main"
    assert calls == ["main"]


def test_rejected_reply_is_not_saved(monkeypatch):
    calls = gemini(monkeypatch, {})

    def reject(raw):
        raise HTTPException(502, "bad")

    for _ in range(2):
        with pytest.raises(HTTPException):
            chat.ask_cached("s", ASK, reject)
    assert len(calls) == 2


def test_busy_model_is_skipped_for_a_while(monkeypatch):
    calls = gemini(monkeypatch, {"main": 429})
    assert chat.ask_gemini("s", ASK) == "light"
    assert chat.ask_gemini("s", ASK) == "light"
    assert calls == ["main", "light", "light"]


def test_quota_message_when_every_model_fails(monkeypatch):
    gemini(monkeypatch, {"main": 429, "light": 404})
    with pytest.raises(HTTPException) as err:
        chat.ask_gemini("s", ASK)
    assert err.value.status_code == 429


def test_old_answers_expire(monkeypatch):
    cache.put("k", "v")
    monkeypatch.setattr(cache, "TTL", -1)
    assert cache.get("k") is None
