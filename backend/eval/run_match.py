"""Measure job matching against hand-labelled examples. Run from the backend folder:

    python -m eval.run_match            # exact words + similarity model, picks a threshold
    python -m eval.run_match --exact    # exact words only (what the free host does)
    python -m eval.run_match --gemini   # also check the skills Gemini reads from each post (uses quota)
"""
import json
import sys
from pathlib import Path

from dotenv import load_dotenv

from app import match

HERE = Path(__file__).parent
THRESHOLDS = [round(0.30 + 0.05 * i, 2) for i in range(9)]  # 0.30 to 0.70


def evaluate(posts, resumes, threshold):
    """Precision, recall, F1 and average match score error for one threshold."""
    match.THRESHOLD = threshold
    tp = fp = fn = 0
    errors, wrong = [], []
    for post in posts:
        truth = post["skills"]
        matched, _, _ = match.score(list(truth), resumes[post["resume"]])
        found = {m["skill"] for m in matched}
        for skill, has in truth.items():
            tp += has and skill in found
            fp += (not has) and skill in found
            fn += has and skill not in found
            if has != (skill in found):
                wrong.append(f"{skill} ({'missed' if has else 'wrongly matched'})")
        errors.append(abs(len(found) - sum(truth.values())) * 100 / len(truth))
    precision = tp / (tp + fp) if tp + fp else 0.0
    recall = tp / (tp + fn) if tp + fn else 0.0
    f1 = 2 * precision * recall / (precision + recall) if precision + recall else 0.0
    return {"precision": precision, "recall": recall, "f1": f1, "score_error": sum(errors) / len(errors), "wrong": wrong}


def row(name, r):
    return f"| {name} | {r['precision']:.2f} | {r['recall']:.2f} | {r['f1']:.2f} | {r['score_error']:.1f} |"


HEAD = ["| Setting | Precision | Recall | F1 | Score error (points) |", "|---|---|---|---|---|"]


def report(data, exact_only):
    posts, resumes = data["posts"], data["resumes"]
    real = match.similarity
    cache = {}

    def cached(skills, lines):
        key = (tuple(skills), tuple(lines))
        if key not in cache:
            cache[key] = None if exact_only else real(skills, lines)
            if cache[key] is None and not exact_only:
                sys.exit("The similarity model did not load. Run: pip install -r requirements-ml.txt")
        return cache[key]

    original = match.THRESHOLD
    match.similarity = cached
    try:
        total = sum(len(p["skills"]) for p in posts)
        out = ["# Job match evaluation", "", f"{len(posts)} job posts, {total} hand-labelled skills, made-up resumes.", ""]
        if exact_only:
            r = evaluate(posts, resumes, original)
            out += ["## Exact words only", "", *HEAD, row("all posts", r), "", "Wrong: " + "; ".join(r["wrong"])]
        else:
            tune, test = posts[::2], posts[1::2]  # choose on one half, report on the other
            tuned = {t: evaluate(tune, resumes, t) for t in THRESHOLDS}
            best = max(THRESHOLDS, key=lambda t: (tuned[t]["f1"], t))  # tie: stricter threshold
            out += ["## Choosing the threshold (tuning half)", "", *HEAD, *[row(t, tuned[t]) for t in THRESHOLDS]]
            held = evaluate(test, resumes, best)
            now = evaluate(test, resumes, original)
            out += ["", f"## Test half (not used for choosing). Best threshold: {best}", "", *HEAD,
                    row(f"chosen {best}", held), row(f"current {original}", now), "",
                    "Wrong at the chosen threshold: " + "; ".join(held["wrong"])]
        return "\n".join(out) + "\n"
    finally:
        match.similarity, match.THRESHOLD = real, original


def gemini_report(data):
    out = ["", "## Skills Gemini reads from the post", "", "| Post | Found | Extra |", "|---|---|---|"]
    for post in data["posts"]:
        _, skills = match.extract(post["jd"])
        got = {s.lower() for s in skills}
        want = {s.lower() for s in post["skills"]}
        out.append(f"| {post['jd'].split('.')[0]} | {len(want & got)}/{len(want)} | {', '.join(sorted(got - want)) or '-'} |")
    return "\n".join(out) + "\n"


if __name__ == "__main__":
    load_dotenv(HERE.parents[1] / ".env")
    data = json.loads((HERE / "match_cases.json").read_text(encoding="utf-8"))
    text = report(data, "--exact" in sys.argv)
    if "--gemini" in sys.argv:
        text += gemini_report(data)
    name = "results_exact.md" if "--exact" in sys.argv else "results.md"
    (HERE / name).write_text(text, encoding="utf-8")
    print(text)
