# HireHatch
AI career agent web app. See PROGRESS.md for status.

## Run
    cp .env.example .env

    cd backend
    python -m venv .venv
    source .venv/bin/activate      # Windows: .venv\Scripts\activate
    pip install -r requirements-dev.txt
    pytest
    uvicorn app.main:app --reload --port 8000

    # second terminal
    cd frontend
    npm install
    npm run dev                    # http://localhost:5173
