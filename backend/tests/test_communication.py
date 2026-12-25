import json

from app.communication import report


def test_score_and_pace():
    raw = json.dumps({"fluency": 8, "grammar": 6, "vocabulary": 7, "clarity": 99,
                      "good": ["a"], "improve": ["b"], "corrections": []})
    out = report(raw, ["one two three four five six"], [6.0])
    assert out.startswith("**Communication score: 78/100**")
    assert "60 words per minute" in out and "pronunciation" in out
