"""Structured evaluation error classification and provider configuration validation."""
from __future__ import annotations

EMPTY_DOCUMENT_MESSAGE = "The submitted document is empty or contains no readable text."
OCR_UNAVAILABLE_MESSAGE = (
    "This document appears to be scanned or image-based, and OCR dependencies "
    "(Tesseract / Poppler) are not installed on the server. Manual review is required."
)
CORRUPT_DOCUMENT_MESSAGE = (
    "The submitted document could not be read. It may be corrupted or in an unsupported format."
)

# Error codes that are safe to retry automatically with bounded exponential backoff.
TRANSIENT_ERROR_CODES = frozenset({"PROVIDER_UNAVAILABLE", "RATE_LIMITED", "TIMEOUT"})


class EvaluationError(Exception):
    """Sanitized evaluation error carrying a machine-readable code and retry hint."""

    def __init__(self, code: str, message: str, *, retryable: bool = False):
        super().__init__(message)
        self.code = code
        self.message = message
        self.retryable = retryable

    def format_stored(self) -> str:
        return f"[{self.code}] {self.message}"


def validate_provider_config(provider_name: str, api_key: str, model: str) -> None:
    """Fail fast before evaluation starts if provider configuration is invalid."""
    name = (provider_name or "").strip().lower()
    if name == "fake":
        return
    if name != "gemini":
        raise EvaluationError(
            "INVALID_PROVIDER",
            f"Unsupported AI provider configured: '{name or 'unset'}'.",
            retryable=False,
        )
    if not (api_key or "").strip():
        raise EvaluationError(
            "MISSING_API_KEY",
            "Gemini API key is not configured. Set AI_API_KEY in backend/.env and restart the backend.",
            retryable=False,
        )
    if not (model or "").strip():
        raise EvaluationError(
            "INVALID_MODEL",
            "AI model is not configured. Set AI_MODEL in backend/.env and restart the backend.",
            retryable=False,
        )


def classify_provider_error(exc: Exception) -> EvaluationError:
    """Map provider/network exceptions to sanitized, actionable EvaluationError instances."""
    if isinstance(exc, EvaluationError):
        return exc

    raw = str(exc) or exc.__class__.__name__
    low = raw.lower()

    if "no api key" in low or "missing api key" in low:
        return EvaluationError(
            "MISSING_API_KEY",
            "Gemini API key is missing. Set AI_API_KEY in backend/.env and restart the backend.",
            retryable=False,
        )

    if (
        "api key not valid" in low
        or "invalid api key" in low
        or "401" in low
        or "unauthenticated" in low
        or "permission_denied" in low
        or "403" in low
    ):
        return EvaluationError(
            "INVALID_API_KEY",
            "Gemini API authentication failed. Verify AI_API_KEY in backend/.env.",
            retryable=False,
        )

    if "404" in low or "not_found" in low or "no longer available" in low or "model not found" in low:
        return EvaluationError(
            "MODEL_NOT_FOUND",
            "Configured AI model is unavailable or not supported for this account. Check AI_MODEL in backend/.env.",
            retryable=False,
        )

    # Distinguish permanent quota exhaustion from transient rate limiting.
    if (
        "exceeded your current quota" in low
        or "quota exceeded" in low
        or "billing" in low
        or "insufficient quota" in low
        or "free_tier_requests" in low
        or "limit: 0" in low
    ):
        return EvaluationError(
            "QUOTA_EXCEEDED",
            "AI provider quota is exhausted. Check your API billing or quota limits before retrying.",
            retryable=False,
        )

    if "429" in low or "resource_exhausted" in low or "rate limit" in low or "too many requests" in low:
        return EvaluationError(
            "RATE_LIMITED",
            "AI provider rate limit reached. Please try again shortly.",
            retryable=True,
        )

    if "503" in low or "unavailable" in low or "high demand" in low or "overloaded" in low:
        return EvaluationError(
            "PROVIDER_UNAVAILABLE",
            "AI provider is temporarily unavailable due to high demand. Please retry shortly.",
            retryable=True,
        )

    if "timeout" in low or "timed out" in low or "deadline exceeded" in low or "504" in low:
        return EvaluationError(
            "TIMEOUT",
            "AI provider request timed out. Please retry.",
            retryable=True,
        )

    if "jsondecodeerror" in exc.__class__.__name__.lower() or "expecting value" in low or "criteria" in low:
        return EvaluationError(
            "MALFORMED_RESPONSE",
            "AI provider returned an invalid response format. Please retry evaluation.",
            retryable=False,
        )

    return EvaluationError(
        "PROVIDER_ERROR",
        "AI evaluation failed due to an unexpected provider error. Check backend logs for details.",
        retryable=False,
    )
