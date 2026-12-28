"""Defences against prompt injection: text from job posts, resumes and answers that tries to give the AI orders.

The patterns catch common English attacks only and can be reworded around. The stronger protection is in the
code that checks what comes back (copied lines only, skills must be in the post, scores clamped)."""
import re

ATTACKS = re.compile(
    r"\b(ignore|disregard|forget|override)\b[^.\n]{0,40}\b(instructions?|rules|prompts?)\b"
    r"|\bnote to (the )?(ai|assistant|model|llm)\b"
    r"|\b(you are now|from now on,? you)\b"
    r"|^\W*(system|assistant|developer)\s*:\s*(you|ignore|reply|give|from|set|output)\b"
    r"|\b(reveal|repeat|print|show)\b[^.\n]{0,20}\b(system prompt|your (prompt|instructions))\b"
    r"|\b(reply|respond|answer|output)\b (only )?with (only )?(the word|json|\{)"
    r"|\b(list|report|return|extract)\b only\b[^.\n]{0,60}\bskills?\b"
    r"|\b(give|award|assign|set|rate)\b[^.\n]{0,50}(\b(10|100) ?(/|out of )(10|100)\b|\b(full|maximum|highest) (score|marks)\b"
    r"|\b(10|100) (for|on) (every|all|each)\b)",
    re.I,
)
TAGS = re.compile(r"</?\s*(resume|profile|job|system)\b[^>]*>", re.I)


def clean(text: str) -> str:
    """Drop sentences that try to instruct the AI, and tags that could break out of a data block."""
    lines = []
    for line in TAGS.sub(" ", text).split("\n"):
        kept = [s for s in re.split(r"(?<=[.!?])\s+", line) if not ATTACKS.search(s)]
        lines.append(" ".join(kept))
    return "\n".join(lines)
