"""Gemini provider with deterministic settings, error classification, and bounded retries."""
import json
import logging
import time
from google import genai
from google.genai import types

from app.evaluation.errors import EvaluationError, classify_provider_error

logger = logging.getLogger("app.evaluation.gemini")

MAX_TRANSIENT_ATTEMPTS = 3
BASE_BACKOFF_SECONDS = 1.0
MAX_BACKOFF_SECONDS = 8.0


class GeminiProvider:
    name = "gemini"

    def __init__(self, api_key: str, model: str, *, max_attempts: int = MAX_TRANSIENT_ATTEMPTS):
        if not (api_key or "").strip():
            raise EvaluationError(
                "MISSING_API_KEY",
                "Gemini API key is not configured. Set AI_API_KEY in backend/.env and restart the backend.",
                retryable=False,
            )
        self.model = model
        self.max_attempts = max(1, max_attempts)
        self._client = genai.Client(api_key=api_key)

    def generate_json(self, system: str, user: str) -> dict:
        last_err: EvaluationError | None = None
        for attempt in range(1, self.max_attempts + 1):
            try:
                resp = self._client.models.generate_content(
                    model=self.model,
                    contents=user,
                    config=types.GenerateContentConfig(
                        system_instruction=system,
                        temperature=0.0,
                        response_mime_type="application/json",
                    ),
                )
                text = (resp.text or "").strip()
                if not text:
                    raise EvaluationError(
                        "MALFORMED_RESPONSE",
                        "AI provider returned an empty response.",
                        retryable=False,
                    )
                return json.loads(text)
            except json.JSONDecodeError as exc:
                raise EvaluationError(
                    "MALFORMED_RESPONSE",
                    "AI provider returned an invalid JSON response.",
                    retryable=False,
                ) from exc
            except Exception as exc:
                classified = classify_provider_error(exc)
                last_err = classified
                if not classified.retryable or attempt >= self.max_attempts:
                    raise classified from exc
                delay = min(BASE_BACKOFF_SECONDS * (2 ** (attempt - 1)), MAX_BACKOFF_SECONDS)
                logger.warning(
                    "Transient Gemini error (%s) on attempt %d/%d; retrying in %.1fs",
                    classified.code,
                    attempt,
                    self.max_attempts,
                    delay,
                )
                time.sleep(delay)

        assert last_err is not None
        raise last_err
