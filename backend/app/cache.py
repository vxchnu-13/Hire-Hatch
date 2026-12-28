"""Small in-memory cache for AI answers, so repeating a request does not use the free quota again.
It empties when the server restarts."""
import hashlib
import json
import time
from collections import OrderedDict

TTL = 24 * 60 * 60  # seconds
SIZE = 200
store: OrderedDict[str, tuple[float, str]] = OrderedDict()


def key(*parts) -> str:
    return hashlib.sha256(json.dumps(parts).encode()).hexdigest()


def get(name: str) -> str | None:
    item = store.get(name)
    if not item or time.monotonic() - item[0] > TTL:
        store.pop(name, None)
        return None
    store.move_to_end(name)
    return item[1]


def put(name: str, value: str) -> None:
    store[name] = (time.monotonic(), value)
    store.move_to_end(name)
    while len(store) > SIZE:
        store.popitem(last=False)
