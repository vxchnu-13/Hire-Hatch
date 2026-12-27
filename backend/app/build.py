"""Feature 2: an ATS-friendly resume built from the structured profile. No AI, so nothing is invented."""
import os

import httpx
from fastapi import APIRouter, Depends, Header, HTTPException

from app import chat
from app.resume import current_user

router = APIRouter()


def clean(value) -> str:
    return " ".join(str(value or "").split())


def points(value) -> list[str]:
    return [f"- {p}" for p in (clean(x.lstrip(" -*•")) for x in str(value or "").splitlines()) if p]


def joined(row: dict, keys, sep=" | ") -> str:
    return sep.join(clean(row.get(k)) for k in keys if clean(row.get(k)))


def build_resume(name: str, d: dict) -> str:
    """One column, standard headings, plain text: what applicant tracking systems read best."""
    rows = lambda key: [r for r in d.get(key) or [] if isinstance(r, dict)]
    out = [clean(name), joined(d, ("city", "phone", "email"))]
    links = joined(d, ("linkedin", "github", "portfolio"))
    if links:
        out.append(links)

    def section(title, lines):
        lines = [x for x in lines if x]
        if lines:
            out.extend(["", title, *lines])

    section("SUMMARY", [clean(d.get("summary"))])
    section("SKILLS", [f"Skills: {clean(d.get('skills'))}" if clean(d.get("skills")) else ""])
    section("EDUCATION", [x for r in rows("education") for x in (
        joined(r, ("degree", "years")), joined(r, ("school",)) + (f" | Score: {clean(r.get('score'))}" if clean(r.get("score")) else ""))])
    section("EXPERIENCE", [x for r in rows("experience") for x in (joined(r, ("title", "company", "years")), *points(r.get("points")))])
    section("PROJECTS", [x for r in rows("projects") for x in (
        joined(r, ("name",)), f"Tools: {clean(r.get('tools'))}" if clean(r.get("tools")) else "",
        *points(r.get("points")), f"Link: {clean(r.get('link'))}" if clean(r.get("link")) else "")])
    section("CERTIFICATIONS", [f"- {joined(r, ('name', 'issuer', 'year'), ', ')}" for r in rows("certifications")])
    section("LANGUAGES", [f"Languages: {clean(d.get('languages'))}" if clean(d.get("languages")) else ""])
    return "\n".join(out)


def missing(name: str, d: dict) -> list[str]:
    need = [("full name", clean(name)), ("phone", clean(d.get("phone"))), ("email", clean(d.get("email"))),
            ("skills", clean(d.get("skills"))), ("education", d.get("education"))]
    return [label for label, value in need if not value]


@router.post("/api/resume/build")
def build(user=Depends(current_user), authorization: str = Header(default="")):
    try:
        res = httpx.get(
            f"{os.getenv('SUPABASE_URL')}/rest/v1/profiles",
            params={"select": "full_name,details", "id": f"eq.{user['id']}"},
            headers={"apikey": os.getenv("SUPABASE_SERVICE_ROLE_KEY", ""), "Authorization": authorization},
            timeout=10,
        )
        res.raise_for_status()
        row = (res.json() or [{}])[0]
    except (httpx.HTTPError, ValueError):
        raise HTTPException(502, "Could not read your profile. Check that 007_profile.sql was run.")
    name, d = row.get("full_name") or "", row.get("details") or {}
    gaps = missing(name, d)
    if gaps:
        raise HTTPException(400, f"Add your {', '.join(gaps)} on the Profile page and click Save details first.")
    return {"content": build_resume(name, d), "role": clean(d.get("role"))[:40] or "ATS"}
