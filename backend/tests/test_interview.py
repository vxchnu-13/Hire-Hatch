import json

import pytest
from fastapi import HTTPException

from app.interview import report


def test_score_is_computed_and_clamped():
    out = report(json.dumps({"scores": [10, 8, 0, 99, -3], "good": ["clear"], "improve": ["examples"]}))
    assert out.startswith("**Interview score: 56/100**")


def test_incomplete_scores_rejected():
    with pytest.raises(HTTPException):
        report('{"scores": [5], "good": [], "improve": []}')


def test_questions_adapt_only_after_an_answer(monkeypatch):
    from app import chat, interview

    seen = []
    monkeypatch.setattr(chat, "ask_gemini", lambda system, *a, **k: seen.append(system) or "Next question?")
    monkeypatch.setattr(chat, "load_resume", lambda *a: "Python")
    start = [chat.Message(role="user", content="Start.")]
    answered = start + [chat.Message(role="assistant", content="Q1?"), chat.Message(role="user", content="No idea.")]
    for messages in (start, answered):
        interview.interview(interview.InterviewRequest(role="Intern", messages=messages), {"id": "u"}, "")
    assert interview.ADAPT not in seen[0]
    assert interview.ADAPT in seen[1]
