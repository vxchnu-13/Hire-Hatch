import json

from app import match
from eval.run_match import HERE, evaluate, report

DATA = json.loads((HERE / "match_cases.json").read_text(encoding="utf-8"))


def test_every_labelled_skill_is_in_its_post():
    for post in DATA["posts"]:
        assert all(skill in post["jd"] for skill in post["skills"])


def test_metrics(monkeypatch):
    monkeypatch.setattr(match, "similarity", lambda s, l: [[0.0] * len(l) for _ in s])
    posts = [{"resume": "a", "skills": {"Python": True, "Docker": False, "ML": True, "SQL": False}}]
    r = evaluate(posts, {"a": "Python and SQL"}, 0.45)
    assert (r["precision"], r["recall"], r["score_error"]) == (0.5, 0.5, 0)
    assert r["wrong"] == ["ML (missed)", "SQL (wrongly matched)"]


def test_report_restores_threshold(monkeypatch):
    monkeypatch.setattr(match, "similarity", lambda s, l: [[0.5] * len(l) for _ in s])
    before = match.THRESHOLD
    assert "Best threshold" in report(DATA, False)
    assert match.THRESHOLD == before
