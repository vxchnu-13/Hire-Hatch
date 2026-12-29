import base64
import binascii
import io
import json
import os
import re
from pathlib import Path
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, Response
from fpdf import FPDF
from pydantic import BaseModel, Field, ValidationError

from app import chat
from app.resume import current_user

router = APIRouter()


class Lesson(BaseModel):
    title: str
    body: str


class Question(BaseModel):
    q: str
    options: list[str] = Field(min_length=2, max_length=4)
    answer: int = Field(ge=0, le=3)


class Course(BaseModel):
    roadmap: list[str] = Field(min_length=1)
    lessons: list[Lesson] = Field(min_length=1)
    quiz: list[Question] = Field(min_length=3)
    project: str


class CourseRequest(BaseModel):
    skill: str = Field(min_length=1, max_length=60)
    language: Literal["English", "Tamil", "Tanglish", "Hindi"]


PROMPT = (
    "Create a short beginner course on the skill the user names. Write in {language} "
    "(Tanglish means Tamil written in English letters); keep code and technical terms in English. "
    'Reply with JSON only: {{"roadmap": ["step"], "lessons": [{{"title": "", "body": ""}}], '
    '"quiz": [{{"q": "", "options": ["", "", "", ""], "answer": 0}}], "project": "one small task"}}. '
    "Give 5 roadmap steps, 3 lessons of about 150 words with an example, and 5 quiz questions "
    "answerable from the lessons. answer is the index of the correct option."
)


@router.post("/api/course")
def course(req: CourseRequest, user=Depends(current_user)):
    def read(raw: str) -> Course:
        try:
            data = Course.model_validate(json.loads(re.search(r"\{.*\}", raw, re.S).group()))
            if any(q.answer >= len(q.options) for q in data.quiz):
                raise ValueError("bad answer index")
        except (AttributeError, ValueError, ValidationError):
            raise HTTPException(502, "Gemini gave an incomplete course. Try again.")
        return data

    return chat.ask_cached(PROMPT.format(language=req.language), [chat.Message(role="user", content=req.skill)], read)


class Certificate(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    skill: str = Field(min_length=1, max_length=60)
    date: str = Field(max_length=30)
    score: int = Field(ge=0, le=100)


COFFEE, GOLD, CREAM = (68, 45, 29), (168, 128, 72), (253, 247, 235)


def signature_file() -> Path | io.BytesIO | None:
    """The owner's signature image. Kept out of git; on Render put it in SIGNATURE_B64 as base64 text."""
    encoded = os.getenv("SIGNATURE_B64", "").strip()
    if encoded:
        try:
            return io.BytesIO(base64.b64decode(encoded, validate=True))
        except binascii.Error:
            print("SIGNATURE_B64 is not valid base64")
    for path in (os.getenv("SIGNATURE_FILE"), Path(__file__).resolve().parents[1] / "signature.png", "/etc/secrets/signature.png"):
        if path and Path(path).is_file():
            return Path(path)
    return None


def latin(text: str) -> str:
    return text.encode("latin-1", "replace").decode("latin-1")


@router.post("/api/certificate")
def certificate(c: Certificate, user=Depends(current_user)):
    pdf = FPDF(orientation="L", format="A4")
    pdf.set_auto_page_break(False)
    pdf.add_page()
    pdf.set_fill_color(*CREAM)
    pdf.rect(0, 0, 297, 210, "F")

    # coffee and gold ribbons in two opposite corners
    for points, color in ((((0, 0), (92, 0), (0, 92)), GOLD), (((0, 0), (84, 0), (0, 84)), COFFEE),
                          (((297, 210), (205, 210), (297, 118)), GOLD), (((297, 210), (213, 210), (297, 126)), COFFEE)):
        pdf.set_fill_color(*color)
        pdf.polygon(points, style="F")
    pdf.set_fill_color(*CREAM)
    pdf.rect(12, 12, 273, 186, "F")
    for color, width, inset in ((COFFEE, 1.2, 12), (GOLD, 0.4, 15)):
        pdf.set_draw_color(*color)
        pdf.set_line_width(width)
        pdf.rect(inset, inset, 297 - 2 * inset, 210 - 2 * inset)

    # logo: three steps up, as in the app
    pdf.set_fill_color(*COFFEE)
    pdf.rect(141, 21, 15, 15, "F", round_corners=True, corner_radius=3.5)
    for x, top, color in ((143.6, 29.5, (202, 168, 130)), (147.1, 27, (241, 214, 170)), (150.6, 24.5, (252, 236, 207))):
        pdf.set_fill_color(*color)
        pdf.rect(x, top, 2.8, 33 - top, "F")

    def line(y, text, size, style="", font="Times", color=COFFEE, spacing=0):
        pdf.set_font(font, style, size)
        pdf.set_text_color(*color)
        pdf.set_char_spacing(spacing)
        text = latin(text)
        while pdf.get_string_width(text) > 225 and size > 10:  # long names still fit
            size -= 1
            pdf.set_font_size(size)
        pdf.set_xy(20, y)
        pdf.cell(257, 10, text, align="C")
        pdf.set_char_spacing(0)

    def flourish(y, half, gap=0):
        """A thin gold rule with a small diamond in the middle, or one rule each side of some words."""
        pdf.set_draw_color(*GOLD)
        pdf.set_fill_color(*GOLD)
        pdf.set_line_width(0.5)
        if gap:
            pdf.line(148.5 - half, y, 148.5 - gap, y)
            pdf.line(148.5 + gap, y, 148.5 + half, y)
        else:
            pdf.line(148.5 - half, y, 148.5 + half, y)
            pdf.polygon(((148.5, y - 1.8), (150.3, y), (148.5, y + 1.8), (146.7, y)), style="F")

    line(38, "HIREHATCH", 11, "B", "Helvetica", GOLD, spacing=4)
    line(50, "CERTIFICATE", 40, "B", spacing=5)
    line(65, "OF COMPLETION", 13, "", "Times", GOLD, spacing=3)
    flourish(70, 70, gap=34)
    line(79, "This certificate is proudly presented to", 14, "I")
    line(94, c.name, 38, "BI")
    flourish(110, 75)
    line(116, "for successfully completing the self-paced course in", 14, "I")
    line(129, c.skill, 24, "B")
    line(141, f"with a quiz score of {c.score}%", 13)

    # medal: ribbons, scalloped rim and a star
    pdf.set_fill_color(*COFFEE)
    pdf.polygon(((141, 170), (148, 172), (143.5, 187), (140, 183.5), (135.5, 185.5)), style="F")
    pdf.polygon(((156, 170), (149, 172), (153.5, 187), (157, 183.5), (161.5, 185.5)), style="F")
    pdf.set_fill_color(*GOLD)
    pdf.star(148.5, 168, r_in=13.5, r_out=15.5, corners=28, style="F")
    pdf.set_fill_color(*CREAM)
    pdf.ellipse(137.5, 157, 22, 22, "F")
    pdf.set_fill_color(*GOLD)
    pdf.ellipse(138.7, 158.2, 19.6, 19.6, "F")
    pdf.set_fill_color(*CREAM)
    pdf.star(148.5, 168.3, r_in=3.2, r_out=7.5, corners=5, rotate_degrees=180, style="F")

    def block(x, value, label):
        pdf.set_draw_color(*COFFEE)
        pdf.set_line_width(0.4)
        pdf.line(x, 175, x + 66, 175)
        pdf.set_text_color(*COFFEE)
        pdf.set_font("Times", "", 14)
        pdf.set_xy(x, 166)
        pdf.cell(66, 8, latin(value), align="C")
        pdf.set_font("Helvetica", "", 9)
        pdf.set_xy(x, 176)
        pdf.cell(66, 6, latin(label), align="C")

    block(48, c.date, "Date of completion")
    signature = signature_file()
    if signature:
        pdf.image(signature, x=184, y=149, w=66, h=25, keep_aspect_ratio=True)
        signer = os.getenv("SIGNER_NAME", "").strip()
        block(184, "", f"{signer}, Founder, HireHatch" if signer else "Founder, HireHatch")
    line(188, "Self-learning record. Not an accredited certification.", 8, "I", "Helvetica", GOLD)
    return Response(bytes(pdf.output()), media_type="application/pdf")
