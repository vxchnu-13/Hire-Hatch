import base64

from app.learn import Certificate, certificate, signature_file


def test_certificate_pdf():
    res = certificate(Certificate(name="Vishnu", skill="Docker", date="25 Dec 2026", score=80), user={})
    assert res.body.startswith(b"%PDF")


def test_signature_from_environment(monkeypatch):
    png = (b"\x89PNG\r\n\x1a\n\x00\x00\x00\rIHDR\x00\x00\x00\x01\x00\x00\x00\x01\x08\x06\x00\x00\x00\x1f\x15\xc4\x89"
           b"\x00\x00\x00\rIDATx\x9cc\xf8\x0f\x04\x00\t\xfb\x03\xfd\xfbE\x88S\x00\x00\x00\x00IEND\xaeB`\x82")
    monkeypatch.setenv("SIGNATURE_B64", base64.b64encode(png).decode())
    assert signature_file().read() == png
    assert certificate(Certificate(name="A", skill="B", date="1 Jan 2027", score=80), user={}).body.startswith(b"%PDF")
