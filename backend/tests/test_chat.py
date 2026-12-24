from fastapi.testclient import TestClient

from app.chat import redact
from app.main import app

client = TestClient(app)


def test_chat_needs_login():
    assert client.post("/api/chat", json={"messages": [{"role": "user", "content": "hi"}]}).status_code == 401


def test_redact_keeps_years_removes_contacts():
    out = redact("a.b@x.com 98765 43210 +91 9876543210 2024-2028 CGPA 7.5")
    assert out == "[email] [phone] [phone] 2024-2028 CGPA 7.5"
