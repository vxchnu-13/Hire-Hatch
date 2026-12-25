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
