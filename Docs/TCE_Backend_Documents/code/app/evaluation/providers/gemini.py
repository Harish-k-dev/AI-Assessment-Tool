"""Gemini provider. Verify call details against the current google-genai SDK documentation before use."""
import json
from google import genai
from google.genai import types


class GeminiProvider:
    name = "gemini"

    def __init__(self, api_key: str, model: str):
        self.model = model
        self._client = genai.Client(api_key=api_key)

    def generate_json(self, system: str, user: str) -> dict:
        resp = self._client.models.generate_content(
            model=self.model,
            contents=user,
            config=types.GenerateContentConfig(
                system_instruction=system,
                temperature=0.1,
                response_mime_type="application/json",
            ),
        )
        return json.loads(resp.text)
