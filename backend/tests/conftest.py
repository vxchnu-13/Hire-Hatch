import pytest

from app import cache, chat


@pytest.fixture(autouse=True)
def fresh_ai_state():
    """Saved answers and resting models must not leak from one test into the next."""
    cache.store.clear()
    chat.resting.clear()
