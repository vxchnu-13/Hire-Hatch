from fastapi.testclient import TestClient

from app.build import build_resume, missing
from app.main import app
from app.tailor import to_docx, to_pdf

DETAILS = {"phone": "9876543210", "email": "a@b.com", "city": "Chennai", "skills": "SQL, AWS",
           "education": [{"degree": "B.E ECE", "school": "ABC College", "years": "2024 - 2028", "score": "7.5"}],
           "projects": [{"name": "Shield", "points": "- Built it\n\n• Tested it", "tools": "Python"}]}


def test_resume_uses_only_profile_values():
    text = build_resume("Asha K", DETAILS)
    assert text.splitlines()[:2] == ["Asha K", "Chennai | 9876543210 | a@b.com"]
    assert "Skills: SQL, AWS" in text and "- Built it\n- Tested it" in text
    assert "EXPERIENCE" not in text and "SUMMARY" not in text
    assert to_pdf(text).startswith(b"%PDF") and to_docx(text).startswith(b"PK")


def test_missing_and_login():
    assert missing("", {}) == ["full name", "phone", "email", "skills", "education"]
    assert missing("Asha", DETAILS) == []
    assert TestClient(app).post("/api/resume/build").status_code == 401
