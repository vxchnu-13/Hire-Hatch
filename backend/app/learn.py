import json
import re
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
    raw = chat.ask_gemini(PROMPT.format(language=req.language), [chat.Message(role="user", content=req.skill)])
    try:
        data = Course.model_validate(json.loads(re.search(r"\{.*\}", raw, re.S).group()))
        if any(q.answer >= len(q.options) for q in data.quiz):
            raise ValueError("bad answer index")
    except (AttributeError, ValueError, ValidationError):
        raise HTTPException(502, "Gemini gave an incomplete course. Try again.")
    return data


class Certificate(BaseModel):
    name: str = Field(min_length=1, max_length=60)
    skill: str = Field(min_length=1, max_length=60)
    date: str = Field(max_length=30)
    score: int = Field(ge=0, le=100)


@router.post("/api/certificate")
def certificate(c: Certificate, user=Depends(current_user)):
    pdf = FPDF(orientation="L", format="A4")
    pdf.add_page()
    pdf.set_fill_color(252, 236, 207)
    pdf.rect(0, 0, 297, 210, "F")
    pdf.set_draw_color(68, 45, 29)
    pdf.set_line_width(2)
    pdf.rect(10, 10, 277, 190)
    pdf.set_text_color(68, 45, 29)
    pdf.set_y(40)
    for text, size, style in [
        ("HireHatch", 16, "B"), ("Certificate of Completion", 34, "B"), ("awarded to", 14, ""),
        (c.name, 28, "B"), ("for completing a self-paced course in", 14, ""), (c.skill, 24, "B"),
        (f"Quiz score {c.score}%  |  {c.date}", 12, ""), ("Self-learning record. Not an accredited certification.", 9, "I"),
    ]:
        pdf.set_font("Helvetica", style, size)
        safe = text.encode("latin-1", "replace").decode("latin-1")
        pdf.cell(0, size * 0.7, safe, align="C", new_x="LMARGIN", new_y="NEXT")
    return Response(bytes(pdf.output()), media_type="application/pdf")
