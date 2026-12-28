# HireHatch
AI career agent web app for students and freshers. React + Vite + Tailwind, FastAPI, Supabase, Gemini.

## Features
- Chat career coach that uses your saved resume
- Job post match, resume tailoring (only reorders your own lines), PDF/Word download
- Courses with quiz, certificate and badges
- Mock interview (text or voice) and spoken-English communication test
- Job tracker with calendar, in-app notifications, proof-of-application and follow-up drafts
- Chat answers draw on career notes found by meaning (Gemini embeddings, Supabase pgvector)
- Read-only Gmail updates: mail is read in the browser and not sent to the server or the AI

## Run locally
    cp .env.example .env             # fill in

    cd backend
    python -m venv .venv
    source .venv/bin/activate        # Windows: .venv\Scripts\activate
    pip install -r requirements-dev.txt
    pytest
    uvicorn app.main:app --reload --port 8000

    # second terminal
    cd frontend
    npm install
    npm run dev                      # http://localhost:5173

Supabase: run `supabase/001` to `008` in the SQL Editor, in order.
Then load the career notes: `cd backend && python -m app.ingest`

## Deploy
1. Backend on Render: New > Blueprint > this repo (`render.yaml`). Enter the four values it asks for.
2. Frontend on Vercel: import this repo, Root Directory `frontend`. Set `VITE_SUPABASE_URL`,
   `VITE_SUPABASE_ANON_KEY`, `VITE_GOOGLE_CLIENT_ID`, `VITE_API_URL` (the Render address).
3. Set Render `FRONTEND_ORIGIN` to the Vercel address (no trailing slash).
4. Supabase > Authentication > URL Configuration: add the Vercel address.
5. Google Cloud > Clients: add the Vercel address to Authorized JavaScript origins.

## Limits
- Prompt injection defences reduce the risk but cannot remove it (see `backend/app/guard.py`).
- Free hosting sleeps when idle, so the first request is slow.
- Hosted Match compares exact words only (`requirements-ml.txt` is not installed).
- Gmail access works only for test users until Google verifies the app.
- Certificates are self-graded and not verified. Scanned resumes are not supported.
