import json

from fastapi.testclient import TestClient

from app.chat import redact
from app.main import app
from app.parse import parse_details

RESUME = """Asha K
Chennai | 09876543210 | asha@example.com | linkedin.com/in/asha-k
Skills: Python, SQL
Projects
Shield: Built a detection tool using Python."""


def test_invented_values_are_dropped():
    raw = "```json\n" + json.dumps({"skills": "Python, Kubernetes, SQL", "projects": [
        {"name": "Shield", "points": "Built a detection tool using Python.\nServed 10000 users"}],
        "experience": [{"title": "Senior Engineer", "company": "Google"}]}) + "\n```"
    d = parse_details(raw, RESUME)
    assert d["skills"] == "Python, SQL"
    assert d["projects"][0]["points"] == "Built a detection tool using Python."
    assert d["experience"] == []
    assert d["phone"] == "09876543210" and d["linkedin"] == "https://linkedin.com/in/asha-k"


def test_phone_with_leading_zero_is_hidden_from_ai():
    assert redact("call 09876543210") == "call [phone]"
    assert TestClient(app).post("/api/profile/parse").status_code == 401


def test_list_answers_other_key_names_and_glued_words():
    raw = json.dumps({"skills": ["Python", "SQL"], "Project": [], "projects": [{"name": "Shield", "points": ["Built a detection tool using Python."]}],
                      "certificates": [{"name": "Detection tool"}]})
    d = parse_details(raw, RESUME.replace("detection tool", "detectiontool"))
    assert d["skills"] == "Python, SQL"
    assert d["projects"][0]["points"] == "Built a detection tool using Python."
    assert d["certifications"][0]["name"] == "Detection tool"


def test_summary_keeps_its_commas():
    d = parse_details(json.dumps({"summary": "Python, SQL. Built a tool."}), RESUME + " Built a tool.")
    assert d["summary"] == "Python, SQL. Built a tool."
