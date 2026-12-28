import io

from docx import Document
from pypdf import PdfReader

from app.build import build_resume
from app.tailor import assemble, left_out, split_lines, to_docx, to_pdf

CV = "Vishnu\nv@x.com\nSKILLS\nPython and\nsql tools\nPROJECTS\nDeepShield — web app"

DETAILS = {
    "city": "Nagercoil", "skills": "Python, SQL",
    "education": [{"degree": "B.E. ECE", "school": "VSB COLLEGE"}],
    "experience": [{"title": "Intern", "company": "BSNL", "points": "Saw telecom networks."},
                   {"title": "Intern", "company": "AT Broadband", "points": "Configured routers."}],
    "projects": [{"name": "PyBank", "tools": "Python, SQLite", "points": "Hashed passwords with bcrypt."},
                 {"name": "DeepShield", "points": "Built a security dashboard.", "link": "https://example.com/d"}],
    "certifications": [{"name": "Networks", "issuer": "NPTEL"}, {"name": "Cloud", "issuer": "AWS"}],
}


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


def resume():
    lines = split_lines(build_resume("Vishnu", DETAILS))
    return lines, lines.index


def test_bullets_never_move_to_another_entry():
    lines, at = resume()
    # the model tries to put PyBank's bullet under DeepShield and the BSNL bullet under AT Broadband
    picked = [at("DeepShield"), at("- Hashed passwords with bcrypt."), at("Intern | AT Broadband"), at("- Saw telecom networks.")]
    out = assemble(lines, picked).splitlines()
    for bullet, owner in (("- Hashed passwords with bcrypt.", "PyBank"), ("- Built a security dashboard.", "DeepShield"),
                          ("- Saw telecom networks.", "Intern | BSNL"), ("- Configured routers.", "Intern | AT Broadband")):
        above = out[: out.index(bullet)]
        titles = [x for x in above if x in ("PyBank", "DeepShield", "Intern | BSNL", "Intern | AT Broadband")]
        assert titles[-1] == owner
    assert out.index("DeepShield") < out.index("PyBank")
    assert out.index("PROJECTS") < out.index("EXPERIENCE")


def test_education_stays_and_left_out_is_listed():
    lines, at = resume()
    out = assemble(lines, [at("- Networks, NPTEL"), "Docker expert", 999])
    assert "VSB COLLEGE" in out and "- Cloud, AWS" not in out
    assert set(out.splitlines()) <= set(lines)
    assert "- Cloud, AWS" in left_out(lines, out)


def test_uploaded_resume_without_bullets_or_known_headings():
    lines = ["Vishnu", "Work Experience", "Intern, BSNL", "Saw telecom networks."]
    assert assemble(lines, [3]).splitlines() == lines
    plain = ["Vishnu", "v@x.com", "Some text", "More text"]
    assert assemble(plain, [3]).splitlines() == plain


def test_internships_and_certifications_are_never_dropped():
    lines, at = resume()
    out = assemble(lines, [at("PyBank")])  # the model picked nothing else
    for x in ("Intern | BSNL", "Intern | AT Broadband", "- Networks, NPTEL", "- Cloud, AWS"):
        assert x in out
    assert "DeepShield" not in out
