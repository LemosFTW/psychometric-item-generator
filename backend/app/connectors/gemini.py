"""Connector for the Google Gemini API (models/{model}:generateContent)."""

from typing import Any

from app.connectors.base import (
    GenerationRequest,
    HttpCall,
    LLMConnector,
    ProviderInfo,
    invalid_response,
)
from app.connectors.errors import ConnectorError


class GeminiConnector(LLMConnector):
    """Gemini models through generateContent; the API key is required.

    The key goes in the x-goog-api-key header rather than in the URL, so it never shows up
    in request logs.
    """

    info = ProviderInfo(
        provider_type="gemini",
        display_name="Google Gemini",
        default_base_url="https://generativelanguage.googleapis.com/v1beta",
        requires_api_key=True,
        supports_temperature=True,
    )

    def _build_call(self, request: GenerationRequest) -> HttpCall:
        headers = {"Content-Type": "application/json", "x-goog-api-key": self.config.api_key or ""}
        generation_config: dict[str, Any] = {"maxOutputTokens": request.max_tokens}
        if self.config.temperature is not None:
            generation_config["temperature"] = self.config.temperature
        body = {
            "contents": [{"role": "user", "parts": [{"text": request.prompt}]}],
            "generationConfig": generation_config,
        }
        url = f"{self.base_url}/models/{self.config.model}:generateContent"
        return HttpCall(url=url, headers=headers, body=body)

    def _extract_text(self, payload: dict[str, Any]) -> str:
        """Return the text of the first candidate.

        Steps:
            1. A blocked prompt comes back with promptFeedback.blockReason and no
               candidates -> connector_content_blocked.
            2. Find candidates[0].content.parts; missing -> invalid response.
            3. Join the text of every part; no text at all -> invalid response.
        """
        # 1.
        block_reason = (payload.get("promptFeedback") or {}).get("blockReason")
        if block_reason:
            raise ConnectorError(
                "connector_content_blocked", f"The provider blocked the prompt ({block_reason})."
            )
        # 2.
        try:
            parts = payload["candidates"][0]["content"]["parts"]
        except (KeyError, IndexError, TypeError) as error:
            raise invalid_response("no candidates[0].content.parts") from error
        # 3.
        texts = [part["text"] for part in parts if isinstance(part, dict) and "text" in part]
        if not texts:
            raise invalid_response("the candidate has no text")
        return "".join(texts)
