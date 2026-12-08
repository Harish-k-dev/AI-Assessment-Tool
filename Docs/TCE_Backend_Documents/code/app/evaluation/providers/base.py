from typing import Protocol


class LLMProvider(Protocol):
    name: str
    model: str

    def generate_json(self, system: str, user: str) -> dict:
        """Return parsed JSON. Raise on transport errors so the worker can retry."""
        ...


class FakeProvider:
    """Used in tests and mock runs. Returns a canned response."""
    name = "fake"
    model = "fake-1"

    def __init__(self, response: dict):
        self.response = response

    def generate_json(self, system: str, user: str) -> dict:
        return self.response
