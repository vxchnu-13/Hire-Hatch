import io

from docx import Document
from pypdf import PdfReader

from app.tailor import assemble, split_lines, to_docx, to_pdf

CV = "Vishnu\nv@x.com\nSKILLS\nPython and\nsql tools\nPROJECTS\nDeepShield — web app"


def test_only_original_lines():
    lines = split_lines(CV)
    assert "Python and sql tools" in lines
    out = assemble(lines, [4, 5, 99, -1, "Invented Docker expert", 2, 3, 3])
    assert set(out.splitlines()) <= set(lines)
    assert out.splitlines()[:3] == ["Vishnu", "v@x.com", "PROJECTS"]
    assert out.count("Python") == 1


def test_downloads():
    assert "DeepShield" in PdfReader(io.BytesIO(to_pdf(CV))).pages[0].extract_text()
    assert any("DeepShield" in p.text for p in Document(io.BytesIO(to_docx(CV))).paragraphs)
