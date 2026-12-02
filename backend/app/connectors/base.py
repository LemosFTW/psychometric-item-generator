"""The interface every LLM connector implements (RNF01)."""

from abc import ABC, abstractmethod
from dataclasses import dataclass
from typing import Any, ClassVar

import httpx

from app.connectors.errors import ConnectorError

# Longest excerpt of a provider's error message passed on to the user.
MAX_PROVIDER_MESSAGE = 300


@dataclass(frozen=True)
class ProviderInfo:
    """What the program and the client need to know about one provider type."""

    provider_type: str
    display_name: str
    default_base_url: str
    requires_api_key: bool
    supports_temperature: bool


@dataclass(frozen=True)
class ConnectorConfig:
    """Settings of one configured connector, with the API key already decrypted."""

    model: str
    base_url: str | None = None
    api_key: str | None = None
    temperature: float | None = None
    timeout_seconds: float = 120


@dataclass(frozen=True)
class GenerationRequest:
    """What the program asks of a model, independent of any provider."""

    prompt: str
    max_tokens: int = 8192


@dataclass(frozen=True)
class HttpCall:
    """One HTTP request to a provider, built by each connector."""

    url: str
    headers: dict[str, str]
    body: dict[str, Any]


class LLMConnector(ABC):
    """Sends prompts to one provider and returns the text of the answer.

    Subclasses only translate between the program's request and the provider's API
    (`_build_call` and `_extract_text`); sending the request and turning transport and HTTP
    failures into `ConnectorError` is shared here, so every provider fails the same way.
    """

    info: ClassVar[ProviderInfo]

    def __init__(self, config: ConnectorConfig, http_client: httpx.Client) -> None:
        """Bind the connector to its settings and to the shared HTTP client."""
        self.config = config
        self.http_client = http_client

    @property
    def base_url(self) -> str:
        """The configured address, or the provider's public one."""
        return (self.config.base_url or self.info.default_base_url).rstrip("/")

    def generate(self, request: GenerationRequest) -> str:
        """Send the prompt and return the model's text; raise ConnectorError on failure.

        Steps:
            1. Translate the request into the provider's HTTP call (subclass).
            2. Send it and get the JSON answer (see `_post`; same for every provider).
            3. Pull the generated text out of the answer (subclass).
        """
        # 1.
        call = self._build_call(request)
        # 2.
        payload = self._post(call)
        # 3.
        return self._extract_text(payload)

    def test_connection(self) -> None:
        """Make a short request; raise ConnectorError if the provider cannot answer (F1)."""
        # The answer is one word, but models that think first spend tokens before it, so
        # a tight limit would make a working connector fail the test.
        self.generate(GenerationRequest(prompt="Reply with the word OK.", max_tokens=1024))

    @abstractmethod
    def _build_call(self, request: GenerationRequest) -> HttpCall:
        """Translate the request into the provider's HTTP call."""

    @abstractmethod
    def _extract_text(self, payload: dict[str, Any]) -> str:
        """Return the generated text from the provider's JSON answer."""

    def _post(self, call: HttpCall) -> dict[str, Any]:
        """Send the call and return its JSON object, turning every failure into ConnectorError.

        Steps:
            1. Send the request with the connector's time limit:
                1.1. no answer in time -> connector_timeout;
                1.2. no connection (wrong address, server off) -> connector_unreachable.
            2. HTTP error status -> a code by status (see `_error_for`), carrying the
               provider's own message.
            3. Read the body as a JSON object; anything else -> connector_invalid_response.
        """
        # 1.
        try:
            response = self.http_client.post(
                call.url, headers=call.headers, json=call.body, timeout=self.config.timeout_seconds
            )
        except httpx.TimeoutException as error:
            # 1.1.
            raise ConnectorError(
                "connector_timeout",
                f"The provider did not answer within {self.config.timeout_seconds:g} seconds.",
            ) from error
        except httpx.TransportError as error:
            # 1.2.
            raise ConnectorError(
                "connector_unreachable",
                f"Could not reach {self.base_url}; check the address and that the server is on.",
            ) from error
        # 2.
        if response.is_error:
            raise self._error_for(response)
        # 3.
        return _json_object(response)

    def _error_for(self, response: httpx.Response) -> ConnectorError:
        """Map an HTTP error answer to a ConnectorError; providers may refine it."""
        return _http_error(response)


def _http_error(response: httpx.Response) -> ConnectorError:
    detail = _provider_message(response)
    if response.status_code in (401, 403):
        return ConnectorError(
            "connector_auth_failed", f"The provider rejected the API key or access: {detail}"
        )
    if response.status_code == 404:
        return ConnectorError(
            "connector_model_not_found", f"The provider did not find the model or address: {detail}"
        )
    if response.status_code == 429:
        return ConnectorError(
            "connector_rate_limited", f"The provider is limiting requests: {detail}"
        )
    return ConnectorError(
        "connector_request_failed",
        f"The provider answered with HTTP {response.status_code}: {detail}",
    )


def _provider_message(response: httpx.Response) -> str:
    # OpenAI, Anthropic and Gemini all report errors as {"error": {"message": ...}}.
    try:
        message = str(response.json()["error"]["message"])
    except (ValueError, KeyError, TypeError):
        message = response.text or response.reason_phrase
    return message[:MAX_PROVIDER_MESSAGE]


def _json_object(response: httpx.Response) -> dict[str, Any]:
    try:
        payload = response.json()
    except ValueError as error:
        raise invalid_response("the answer is not JSON") from error
    if not isinstance(payload, dict):
        raise invalid_response("the answer is not a JSON object")
    return payload


def invalid_response(reason: str) -> ConnectorError:
    """Error for an answer whose shape does not match the provider's API."""
    return ConnectorError(
        "connector_invalid_response", f"Unexpected answer from the provider: {reason}."
    )
