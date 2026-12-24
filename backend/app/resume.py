import io
import os

import httpx
from docx import Document
from fastapi import APIRouter, Depends, Header, HTTPException, UploadFile
from pypdf import PdfReader

MAX_BYTES = 5 * 1024 * 1024
router = APIRouter()


def current_user(authorization: str = Header(default="")):
    """Ask Supabase who owns the token. Rejects anyone not logged in."""
    if not authorization.startswith("Bearer "):
        raise HTTPException(401, "Please log in again.")
    url, key = os.getenv("SUPABASE_URL"), os.getenv("SUPABASE_SERVICE_ROLE_KEY")
    if not url or not key:
        raise HTTPException(500, "Server is missing Supabase settings in .env.")
    try:
        res = httpx.get(f"{url}/auth/v1/user", headers={"apikey": key, "Authorization": authorization}, timeout=10)
    except httpx.HTTPError:
        raise HTTPException(502, "Could not reach Supabase. Try again.")
    if res.status_code != 200:
        raise HTTPException(401, "Please log in again.")
    return res.json()


def extract_text(name: str, data: bytes) -> str:
    if name.endswith(".pdf"):
        return "\n".join(page.extract_text() or "" for page in PdfReader(io.BytesIO(data)).pages)
    doc = Document(io.BytesIO(data))
    lines = [p.text for p in doc.paragraphs]
    for table in doc.tables:
        lines += [" | ".join(c.text for c in row.cells) for row in table.rows]
    return "\n".join(lines)


@router.post("/api/resume/extract")
def extract(file: UploadFile, user=Depends(current_user)):
    name = (file.filename or "").lower()
    if not name.endswith((".pdf", ".docx")):
        raise HTTPException(400, "Upload a PDF or DOCX file.")
    data = file.file.read(MAX_BYTES + 1)
    if len(data) > MAX_BYTES:
        raise HTTPException(413, "File is larger than 5 MB.")
    try:
        text = extract_text(name, data).replace("\x00", "").strip()
    except Exception:
        raise HTTPException(422, "Could not read this file. It may be damaged or password protected.")
    if not text:
        raise HTTPException(422, "No text found. A scanned (image) resume will not work.")
    return {"text": text}
