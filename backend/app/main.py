import os
from pathlib import Path

from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.build import router as build_router
from app.chat import router as chat_router
from app.communication import router as communication_router
from app.followup import router as followup_router
from app.interview import router as interview_router
from app.learn import router as learn_router
from app.match import router as match_router
from app.parse import router as parse_router
from app.resume import router as resume_router
from app.tailor import router as tailor_router

load_dotenv(Path(__file__).resolve().parents[2] / ".env")

app = FastAPI(title="HireHatch API")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_ORIGIN", "http://localhost:5173")],
    allow_methods=["*"],
    allow_headers=["*"],
)
app.include_router(build_router)
app.include_router(resume_router)
app.include_router(communication_router)
app.include_router(followup_router)
app.include_router(interview_router)
app.include_router(learn_router)
app.include_router(tailor_router)
app.include_router(match_router)
app.include_router(parse_router)
app.include_router(chat_router)


@app.get("/api/health")
def health():
    return {"status": "ok", "service": "hirehatch-api"}
