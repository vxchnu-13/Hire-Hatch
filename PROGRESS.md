# HireHatch progress

## Done
- Step 1: Vite + React + Tailwind frontend, FastAPI backend, /api/health, .env.example, .gitignore.
  Tested: pytest (1 passed), vite build, health call through the dev proxy.
- Step 2: landing page matching docs/design/landing.png, mobile layout.
  Tested: vite build; screenshots at 720x450 and 375x812, no sideways scroll.
  Sign in / Sign up / Find my next step are placeholders until Step 3.
- Step 3: sign up, login, forgot/reset password, protected /app, profiles table with RLS (supabase/001_profiles.sql).
  Tested: build; auth screens in a browser against a FAKE Supabase; RLS on local Postgres with stubbed auth.
  Real Supabase: login confirmed by user. Password reset not yet confirmed.
- Step 4: PDF/DOCX upload, text extraction (POST /api/resume/extract), edit, save to Profile,
  private 'resumes' bucket (supabase/002_resume.sql).
  Tested: pytest (4 passed), RLS on local Postgres with stubs, browser flow with FAKE Supabase.
  Not yet verified on the real project. Scanned (image) resumes are not supported.

## Pending
5. Chat (docs/design/chat.png): icon sidebar (Profile, My Resumes, Job Tracker, Calendar, My Learnings,
   My Certificates, Badges, Notifications, Progress Dashboard), New chat/search/history column,
   Export chat, Attach, mic, Send, Gemini replies
6. JD match score, matched/missing skills with resume evidence
7. Tailored resume (true facts only), saved by role name, PDF and Word download
8. Roadmap, lessons in user's language, quiz, mini project, certificate, badge
9. Text and voice mock interview with score
10. Job tracker, calendar, Gmail read-only, notifications, apply only after approval, proof, follow-ups
11. Precision/recall/F1 and faithfulness tests, README, deploy

## Decisions
- Stack: React, Vite, Tailwind 4, FastAPI, Supabase, Gemini, sentence-transformers.
- sentence-transformers gets installed at Step 6 (heavy, not needed before).
- The screenshots in docs/design are the UI spec: match them closely.
- Colors: coffee #442D1D, cream #FCECCF, plus tints in frontend/src/index.css.
- After each step: test, update this file, commit, push, wait for "ok".

## Next step
User runs 002_resume.sql and tries an upload. Then Step 5: chat (needs GEMINI_API_KEY in .env).
