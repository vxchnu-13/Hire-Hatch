"""Embed backend/knowledge and save it in Supabase. Run from the backend folder after editing the notes:

    python -m app.ingest
"""
import os
import time
from pathlib import Path

import httpx
from dotenv import load_dotenv

from app import rag


def main():
    load_dotenv(Path(__file__).resolve().parents[2] / ".env")
    url, key = os.environ["SUPABASE_URL"], os.environ["SUPABASE_SERVICE_ROLE_KEY"]
    headers = {"apikey": key, "Prefer": "resolution=merge-duplicates"}
    if key.startswith("eyJ"):  # the older service_role keys are also sent as a bearer token
        headers["Authorization"] = f"Bearer {key}"
    chunks = rag.load_chunks()
    rows = []
    for chunk in chunks:
        rows.append({**chunk, "embedding": str(rag.embed(rag.as_document(chunk)))})
        print(f"{len(rows)}/{len(chunks)} {chunk['title']}", flush=True)
        time.sleep(1)  # stay under the free limit
    table = f"{url}/rest/v1/knowledge"
    httpx.post(table, headers=headers, json=rows, timeout=30).raise_for_status()
    # remove notes that are no longer in the files
    keep = ",".join('"' + c["id"].replace('"', '\\"') + '"' for c in chunks)
    httpx.delete(table, headers=headers, params={"id": f"not.in.({keep})"}, timeout=30).raise_for_status()
    print(f"Saved {len(rows)} notes.")


if __name__ == "__main__":
    main()
