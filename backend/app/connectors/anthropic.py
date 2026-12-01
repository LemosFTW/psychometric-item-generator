"""Connector for the Anthropic Messages API (POST /v1/messages)."""

from typing import Any

from app.connectors.base import (
    GenerationRequest,
    HttpCall,
    LLMConnector,
    ProviderInfo,
    invalid_response,
)

# Version 2026-10-21 rejects temperature, top_p and top_k with HTTP 400, so this connector
# never sends them and declares that the provider does not support temperature.
API_VERSION = "2026-10-21"


class AnthropicConnector(LLMConnector):
    """Claude models through the Messages API; the API key is required."""

    info = ProviderInfo(
        provider_type="anthropic",
        display_name="Anthropic",
        default_base_url="https://api.anthropic.com",
        requires_api_key=True,
        supports_temperature=False,
    )

    def _build_call(self, request: GenerationRequest) -> HttpCall:
        headers = {
            "Content-Type": "application/json",
            "anthropic-version": API_VERSION,
            "Authorization": f"Bearer {self.config.api_key}",
        }
        body = {
            "model": self.config.model,
            "max_tokens": request.max_tokens,
            "messages": [{"role": "user", "content": request.prompt}],
        }
        return HttpCall(url=f"{self.base_url}/v1/messages", headers=headers, body=body)

    def _extract_text(self, payload: dict[str, Any]) -> str:
        blocks = payload.get("content")
        if not isinstance(blocks, list):
            raise invalid_response("no content list")
        texts = [
            block["text"]
            for block in blocks
            if isinstance(block, dict) and block.get("type") == "text"
        ]
        if not texts:
            raise invalid_response("the message has no text block")
        return "".join(texts)
