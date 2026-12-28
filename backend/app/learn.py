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


def signature_file() -> Path | None:
    """The owner's signature image. Kept out of git; on Render add it as a Secret File."""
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
    for color, width, inset in ((COFFEE, 3, 9), (GOLD, 0.8, 14), (GOLD, 0.3, 16)):
        pdf.set_draw_color(*color)
        pdf.set_line_width(width)
        pdf.rect(inset, inset, 297 - 2 * inset, 210 - 2 * inset)
    pdf.set_fill_color(*GOLD)
    for x in (14, 283):
        for y in (14, 196):
            pdf.ellipse(x - 3, y - 3, 6, 6, "F")

    # logo: three steps up, as in the app
    pdf.set_fill_color(*COFFEE)
    pdf.rect(139.5, 22, 18, 18, "F", round_corners=True, corner_radius=4)
    for x, top, color in ((142.5, 33.5, (202, 168, 130)), (146.75, 30.5, (241, 214, 170)), (151, 27.5, (252, 236, 207))):
        pdf.set_fill_color(*color)
        pdf.rect(x, top, 3.5, 37 - top, "F")

    def line(y, text, size, style="", font="Times", color=COFFEE):
        pdf.set_font(font, style, size)
        pdf.set_text_color(*color)
        text = latin(text)
        while pdf.get_string_width(text) > 240 and size > 10:  # long names still fit
            size -= 1
            pdf.set_font_size(size)
        pdf.set_xy(20, y)
        pdf.cell(257, 10, text, align="C")

    line(42, "H I R E H A T C H", 12, "B", "Helvetica", GOLD)
    line(56, "Certificate of Completion", 36, "B")
    line(74, "This certificate is proudly presented to", 14, "I")
    line(91, c.name, 34, "BI")
    pdf.set_draw_color(*GOLD)
    pdf.set_line_width(0.6)
    pdf.line(75, 106, 222, 106)
    line(110, "for successfully completing the self-paced course in", 14, "I")
    line(124, c.skill, 24, "B")
    line(137, f"with a quiz score of {c.score}%", 13)

    def block(x, value, label):
        pdf.set_draw_color(*COFFEE)
        pdf.set_line_width(0.4)
        pdf.line(x, 173, x + 70, 173)
        pdf.set_text_color(*COFFEE)
        pdf.set_font("Times", "", 13)
        pdf.set_xy(x, 164)
        pdf.cell(70, 8, latin(value), align="C")
        pdf.set_font("Helvetica", "", 9)
        pdf.set_xy(x, 174)
        pdf.cell(70, 6, latin(label), align="C")

    block(40, c.date, "Date of completion")
    signature = signature_file()
    if signature:
        pdf.image(str(signature), x=197, y=150, w=50, h=22, keep_aspect_ratio=True)
        signer = os.getenv("SIGNER_NAME", "").strip()
        block(187, "", f"{signer}, Founder, HireHatch" if signer else "Founder, HireHatch")
    line(184, "Self-learning record. Not an accredited certification.", 9, "I", "Helvetica", GOLD)
    return Response(bytes(pdf.output()), media_type="application/pdf")
