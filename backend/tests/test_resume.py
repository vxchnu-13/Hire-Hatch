import io

from docx import Document
from fastapi.testclient import TestClient

from app.main import app
from app.resume import current_user

client = TestClient(app)


def post(name, data):
    app.dependency_overrides[current_user] = lambda: {"id": "u"}
    try:
        return client.post("/api/resume/extract", files={"file": (name, data)})
    finally:
        app.dependency_overrides.clear()


def pdf(text):
    stream = f"BT /F1 12 Tf 10 100 Td ({text}) Tj ET".encode()
    objs = [b"<</Type/Catalog/Pages 2 0 R>>", b"<</Type/Pages/Kids[3 0 R]/Count 1>>",
            b"<</Type/Page/Parent 2 0 R/MediaBox[0 0 200 200]/Contents 4 0 R/Resources<</Font<</F1 5 0 R>>>>>>",
            b"<</Length %d>>stream\n" % len(stream) + stream + b"\nendstream",
            b"<</Type/Font/Subtype/Type1/BaseFont/Helvetica>>"]
    out, offsets = b"%PDF-1.4\n", []
    for i, o in enumerate(objs, 1):
        offsets.append(len(out))
        out += b"%d 0 obj" % i + o + b"endobj\n"
    xref = len(out)
    out += b"xref\n0 6\n0000000000 65535 f \n" + b"".join(b"%010d 00000 n \n" % x for x in offsets)
    return out + b"trailer<</Size 6/Root 1 0 R>>\nstartxref\n%d\n%%%%EOF" % xref


def test_docx_and_pdf():
    buf = io.BytesIO()
    d = Document()
    d.add_paragraph("Python, SQL")
    d.add_table(rows=1, cols=1).cell(0, 0).text = "In a table"
    d.save(buf)
    text = post("cv.docx", buf.getvalue()).json()["text"]
    assert "Python, SQL" in text and "In a table" in text
    assert "Hello resume" in post("cv.pdf", pdf("Hello resume")).json()["text"]


def test_rejects_bad_files():
    assert post("cv.txt", b"x").status_code == 400
    assert post("cv.pdf", b"not a pdf").status_code == 422
    assert post("cv.pdf", b"x" * (5 * 1024 * 1024 + 1)).status_code == 413


def test_needs_login():
    assert client.post("/api/resume/extract", files={"file": ("cv.pdf", b"x")}).status_code == 401
