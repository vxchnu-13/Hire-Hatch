from app.learn import Certificate, certificate


def test_certificate_pdf():
    res = certificate(Certificate(name="Vishnu", skill="Docker", date="25 Dec 2026", score=80), user={})
    assert res.body.startswith(b"%PDF")
