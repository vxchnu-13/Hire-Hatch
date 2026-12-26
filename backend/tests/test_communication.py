import json

from app import chat
from app.communication import CommunicationRequest, communication, report


def test_score_and_pace():
    raw = json.dumps({"fluency": 8, "grammar": 6, "vocabulary": 7, "clarity": 99,
                      "good": ["a"], "improve": ["b"], "corrections": []})
    out = report(raw, ["one two three four five six"], [6.0])
    assert out.startswith("**Communication score: 78/100**")
    assert "60 words per minute" in out and "pronunciation" in out


def test_questions_need_no_ai(monkeypatch):
    monkeypatch.setattr(chat, "ask_gemini", lambda *a, **k: 1 / 0)
    start = {"role": "user", "content": "Start"}
    for n in range(5):
        req = CommunicationRequest(messages=[start] + [{"role": "user", "content": "a"}] * n)
        assert communication(req, user={})["reply"].startswith(f"Question {n + 1} of 5.")
