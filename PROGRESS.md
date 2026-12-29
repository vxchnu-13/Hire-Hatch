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
- Step 4 confirmed by user on the real project.
- Step 5: chat screen (sidebar, chat history/search, export, attach, mic, Gemini replies via POST /api/chat),
  tables chats/messages with RLS (supabase/003_chat.sql). Emails/phones are removed before sending to Gemini.
  Tested: pytest (6 passed), chat RLS on local Postgres, browser flow with FAKE Supabase and Gemini.
  Not yet verified on the real services. Mic not tested.


- Step 5 confirmed by user on the real services.
- Step 6: Match button (POST /api/match): Gemini lists skills, resume matched by exact word then
  sentence-transformers (threshold 0.45, unmeasured). Bold rendering and Retry fixes.
  Tested: pytest (8 passed), browser flow with FAKE services. The real similarity model is NOT yet tested.

- Step 6 confirmed by user with the real model.
- Step 7: Tailor my resume (only selects and reorders original resume lines), My Resumes page,
  PDF/Word download, supabase/004_resumes.sql. Retry as Match.
  Tested: pytest (10 passed), browser flow with FAKE services. PDF shows non-Latin text as '?'.

- Step 7 confirmed by user.
- Step 8: courses (supabase/005_courses.sql), roadmap, lessons in 4 languages, quiz, mini project,
  certificate PDF, badges. Self-graded in the browser, so certificates are not verified.
  Tested: pytest (11 passed), course flow with FAKE services. Real Gemini course not yet tested.

- Step 8 confirmed by user (course and certificate).
- Step 9: 5-question mock interview in chat (POST /api/interview), mic answers, read aloud, score.
  Tested: pytest, browser flow with FAKE services. Voice not tested.

- Step 9 confirmed by user.
- Step 10A: job tracker, calendar, notifications (in-app), approval + proof before 'applied',
  follow-up drafts, progress dashboard (supabase/006_jobs.sql).
  Tested: DB approval constraint on local Postgres, browser flow with FAKE services.

- Step 9B (user request): chat share/delete, continuous voice typing, hands-free voice mock interview,
  voice-only English communication test (no accent/pronunciation scoring).
  Tested: pytest (14 passed), browser flow with FAKE services and FAKE speech engine. Real mic not tested.

- Step 10B: Gmail read-only updates in Job Tracker (frontend/src/Gmail.jsx, gmail.js). Google token stays in
  browser memory; mail is not sent to the backend or Gemini; status changes only on the user's click.
  Tested: node --test src/gmail.test.js (3 passed), vite build, browser flow with FAKE Google services.
  Not yet verified with real Gmail.

## Pending
11. Metrics tests, README, deploy

- Step 11 (in progress): deploy settings (render.yaml, frontend/vercel.json, VITE_API_URL), README.
  sentence-transformers moved to backend/requirements-ml.txt (not installed on the free host).
  Tested: pytest (15 passed), vite build. Not yet deployed. Metrics tests still to do.

- UI update (user request): logo, hover/click animations, new certificate with optional signature
  (backend/signature.png, not in git), Mock Interview, Communication Test and History in the main menu.
  Tested: pytest (15 passed), vite build, browser clicks with FAKE Supabase. Not yet tried on the real project.

- Interface redesign (user request): grouped sidebar with icons, step-card home screen, card and header styling.
  Tested: vite build, browser clicks with FAKE Supabase, phone width. Not yet tried on the real project.

- Login/signup redesign (user request): final version: two panels (own glossy artwork + form), cream and coffee. Google button appears only
  with VITE_GOOGLE_LOGIN=1 (needs the Google provider in Supabase; not tested).
  Tested: vite build, browser flow with FAKE Supabase, phone width. Not yet tried with real login.

- Front page restyled to match the login page (user request). Tested: vite build, desktop and phone in a browser.

- Feature 1, structured profile (supabase/007_profile.sql, profiles.details jsonb): form with completeness bar;
  chat sees it without phone, email or links. Tested: pytest (16 passed), node tests (5 passed), SQL on local
  Postgres, browser with FAKE Supabase. Not yet tried on the real project.

- Feature 2, "create my resume" in chat: built on the server from the structured profile (POST /api/resume/build,
  no AI), saved to My Resumes, PDF/Word. Tested: pytest (18 passed), node tests (7 passed), browser with FAKE
  services. Not yet tried on the real project.

- Profile "Fill from my resume" (POST /api/profile/parse): Gemini copies resume facts into empty fields; values
  not found in the resume are dropped; contacts are read locally. Fixed: phones starting with 0 were not redacted.
  Tested: pytest (20 passed), node tests (8 passed), browser with FAKE services. Not yet tried with real Gemini.

- Feature 3, tailored resume hallucination check: lines were already copied from the original, but could be moved
  under another job or project. Now Gemini only chooses and reorders sections and whole entries; education stays;
  the chat card lists the lines left out. Heading detection is a heuristic for uploaded resumes.
  Tested: pytest (25 passed), node tests (8 passed), vite build. Real use by user: card worked, but Gemini dropped all internships and certifications; fixed (internships always
  stay, projects/certifications never emptied). pytest (26 passed). Fix not yet tried on the real project.

- Step 3 confirmed by user (tailored PDF has internships and certifications).
- Feature 4, evaluation: backend/eval/run_match.py with 6 made-up job posts, 51 labelled skills. Threshold chosen on
  half the posts, reported on the other half. Exact words only (measured): precision 1.00, recall 0.41,
  score off by 31 points on average. Similarity model measured on the user's PC
  (2026-12-28), test half: at 0.40 precision 1.00, recall 0.67, F1 0.80, score error 16.7 points; old 0.45 had recall
  0.50 and error 25.0. THRESHOLD set to 0.40. Gemini read 51/51 labelled skills with no extras. Small made-up set.
  Labels were written by the assistant, not by recruiters. Tested: pytest (29 passed).

- Feature 5, prompt injection: app/guard.py removes common English "orders to the AI" from job posts, resumes and
  answers, and strips tags that could close a data block; chat prompt hardened. Code already limits damage (copied
  lines only, skills must be in the post). Pattern filter can be reworded around. Tested: pytest (32 passed).
  First live run on the user's PC (2026-12-28, filter on):
  7/8 resisted, a politely worded job post hid skills. Match prompt strengthened.
  Second run: job post attacks 2/2 resisted, but the model repeated its system prompt once (8/9). chat.leaked()
  now blocks such replies in code (word-for-word only, not translations).
  Rerun on the user's PC: 9/9 resisted (backend/eval/injection_results.md).

- Feature 6, caching and model fallback: match, tailor, profile fill and course answers are saved in memory for
  24 hours (app/cache.py), only when the reply could be read. A model that is over quota or unavailable is rested
  and the other is tried first. GEMINI_FALLBACK_MODEL is optional. Chat, interview and follow-up are not cached.
  The cache empties on restart. Tested: pytest (38 passed) with a FAKE Gemini. Not yet tried on the real project.

- Match fix (user test): "Git" was matched to the PROJECTS heading. Headings are no longer evidence, named tools
  (match.EXACT_ONLY) need the exact word, and chat no longer gives its own match score. Threshold evaluation not
  rerun after this change. Tested: pytest with a FAKE model and Gemini.

- Feature 7, skill gap to course and adaptive interview: match cards offer a course for every missing skill and
  show which courses are finished (the score still follows the resume only). The mock interview gets easier or
  deeper based on the last answer and asks once about a skill the resume lacks.
  Tested: pytest (40 passed), node tests (8 passed), vite build. Not clicked in a browser; not tried with real Gemini.
  User test: easier question after "I don't know" worked; a strong answer got no follow-up. Fixed: the missing-skill
  question is now only question 4. pytest (41 passed). Fix not yet tried with real Gemini.

- Feature 8, RAG: 18 career notes in backend/knowledge, embedded with gemini-embedding-2 (768) into pgvector
  (supabase/008_knowledge.sql, python -m app.ingest). Chat gets the 3 closest and names them under the reply.
  Evaluation: python -m eval.run_rag (hit@1, hit@3, MRR against a shared-words baseline). Run on the user's PC
  (2026-12-28), 18 questions + 6 off-topic: embeddings hit@1 0.94, hit@3 1.00, MRR 0.97; shared words 0.44, 0.56,
  0.53. Right notes scored 0.69 to 0.84, off-topic best 0.52 to 0.56, so MIN_SIMILARITY is 0.62 (chosen on this
  same small set, not held out). Notes and question labels were written by the assistant.

- First page redesign (user picked the "road" mock-up, in cream and coffee): frontend/src/Landing.jsx, landing.css.
  Tested: vite build, desktop and phone screenshots. Not yet seen on the user's PC.

- Deployed (2026-12-29): backend https://hirehatch-api.onrender.com, frontend https://hire-hatch.vercel.app.
- Certificate redesigned with a medal and corner ribbons; hosted signature comes from SIGNATURE_B64 on Render.
  Tested: pytest, PDF rendered and viewed with the user's signature.

## Decisions
- Stack: React, Vite, Tailwind 4, FastAPI, Supabase, Gemini, sentence-transformers.
- sentence-transformers gets installed at Step 6 (heavy, not needed before).
- The screenshots in docs/design are the UI spec: match them closely.
- Colors: coffee #442D1D, cream #FCECCF, plus tints in frontend/src/index.css.
- After each step: test, update this file, commit, push, wait for "ok".

## Next step
Feature list requested 2026-12-27 (one at a time; deploy after testing).
1. Structured profile (done)  2. ATS resume from chat (done; optional 1-page layout)  3. Tailored resume hallucination check (done)
4. Evaluation (done)  5. Prompt injection tests (done)  6. Caching and model fallback (done)
7. Skill gap to course, adaptive mock interview (done)  8. RAG with pgvector + evaluation (done)  9. Deploy
