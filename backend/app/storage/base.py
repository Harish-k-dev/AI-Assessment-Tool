import os
from pathlib import Path
from typing import Protocol, BinaryIO


class Storage(Protocol):
    def save(self, key: str, data: BinaryIO) -> str: ...
    def open_path(self, key: str) -> str: ...


class LocalStorage:
    """Files on local disk. Swap for an S3 implementation later without touching callers."""

    def __init__(self, root: str):
        self.root = Path(root).resolve()

    def _safe(self, key: str) -> Path:
        p = (self.root / key).resolve()
        if self.root not in p.parents:
            raise ValueError("Invalid storage key")
        return p

    def save(self, key: str, data: BinaryIO) -> str:
        p = self._safe(key)
        p.parent.mkdir(parents=True, exist_ok=True)
        with open(p, "wb") as f:
            while chunk := data.read(1024 * 1024):
                f.write(chunk)
        return key

    def open_path(self, key: str) -> str:
        return str(self._safe(key))
