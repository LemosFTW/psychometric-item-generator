"""Connector for the OpenAI Chat Completions API and the servers that copy it.

Ollama, LM Studio and vLLM expose the same endpoint, so local models use this connector
with their own address (for Ollama, http://localhost:11434/v1).
"""

from typing import Any

from app.connectors.base import (
    GenerationRequest,
    HttpCall,
    LLMConnector,
    ProviderInfo,
    invalid_response,
)


class OpenAICompatibleConnector(LLMConnector):
    """POST {base_url}/chat/completions; the API key is optional for local servers.

    No token limit is sent: OpenAI's reasoning models reject `max_tokens` (they expect
    `max_completion_tokens`), while local servers only know `max_tokens`. Without a limit,
    every server lets the model finish its answer.
    """

    info = ProviderInfo(
        provider_type="openai_compatible",
        display_name="OpenAI-compatible",
        default_base_url="https://api.openai.com/v1",
        requires_api_key=False,
        supports_temperature=True,
    )

    def _build_call(self, request: GenerationRequest) -> HttpCall:
        headers = {"Content-Type": "application/json"}
        if self.config.api_key:
            headers["Authorization"] = f"Bearer {self.config.api_key}"
        body: dict[str, Any] = {
            "model": self.config.model,
            "messages": [{"role": "user", "content": request.prompt}],
        }
        if self.config.temperature is not None:
            body["temperature"] = self.config.temperature
        return HttpCall(url=f"{self.base_url}/chat/completions", headers=headers, body=body)

    def _extract_text(self, payload: dict[str, Any]) -> str:
        try:
            content = payload["choices"][0]["message"]["content"]
        except (KeyError, IndexError, TypeError) as error:
            raise invalid_response("no choices[0].message.content") from error
        if not isinstance(content, str):
            raise invalid_response("the message has no text")
        return content
