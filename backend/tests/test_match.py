from app import match


def test_exact_evidence_and_missing(monkeypatch):
    monkeypatch.setattr(match, "similarity", lambda s, l: [[0.1] * len(l) for _ in s])
    matched, missing, exact_only = match.score(["Python", "Java", "Docker"], "Skills: Python, JavaScript")
    assert [m["skill"] for m in matched] == ["Python"]
    assert matched[0]["evidence"] == "Skills: Python, JavaScript"
    assert missing == ["Java", "Docker"] and not exact_only


def test_similar_and_model_unavailable(monkeypatch):
    monkeypatch.setattr(match, "similarity", lambda s, l: [[0.9] for _ in s])
    assert match.score(["ML"], "Machine Learning")[0][0]["how"] == "similar"
    monkeypatch.setattr(match, "similarity", lambda s, l: None)
    assert match.score(["ML"], "Machine Learning")[1:] == (["ML"], True)
