"""Test doubles that stand in for LLM providers, so no test reaches the network."""

import json
from collections.abc import Sequence
from typing import Any

import httpx

from app.connectors import ConnectorConfig, ConnectorError, GenerationRequest, LLMConnector
from app.connectors.base import HttpCall, ProviderInfo
from app.connectors.registry import CONNECTOR_CLASSES


class ProviderStub:
    """Answers every HTTP request with one canned response and records what was sent.

    Pass `error` to simulate a transport failure (timeout, refused connection) instead.
    """

    def __init__(
        self,
        status_code: int = 200,
        payload: Any = None,
        text: str | None = None,
        error: Exception | None = None,
    ) -> None:
        self.status_code = status_code
        self.payload = payload
        self.text = text
        self.error = error
        self.requests: list[httpx.Request] = []

    def client(self) -> httpx.Client:
        """An HTTP client whose requests go to this stub instead of the network."""
        return httpx.Client(transport=httpx.MockTransport(self._handle))

    @property
    def last_request(self) -> httpx.Request:
        return self.requests[-1]

    @property
    def last_body(self) -> Any:
        return json.loads(self.last_request.content)

    def _handle(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        if self.error is not None:
            raise self.error
        if self.text is not None:
            return httpx.Response(self.status_code, text=self.text)
        return httpx.Response(self.status_code, json=self.payload)


def offline_client() -> httpx.Client:
    """An HTTP client that fails any request, used where no provider call is expected."""

    def refuse(request: httpx.Request) -> httpx.Response:
        raise AssertionError(f"Unexpected network call in a test: {request.url}")

    return httpx.Client(transport=httpx.MockTransport(refuse))


class FakeConnector(LLMConnector):
    """Connector that answers from a list of replies, or raises a preset error."""

    info = ProviderInfo(
        provider_type="fake",
        display_name="Fake",
        default_base_url="http://fake.invalid",
        requires_api_key=False,
        supports_temperature=True,
    )

    def __init__(
        self, replies: Sequence[str] = ("OK",), error: ConnectorError | None = None
    ) -> None:
        super().__init__(ConnectorConfig(model="fake-model"), offline_client())
        self.replies = list(replies)
        self.error = error
        self.prompts: list[str] = []

    def generate(self, request: GenerationRequest) -> str:
        self.prompts.append(request.prompt)
        if self.error is not None:
            raise self.error
        return self.replies.pop(0) if len(self.replies) > 1 else self.replies[0]

    def _build_call(self, request: GenerationRequest) -> HttpCall:
        raise NotImplementedError  # generate is overridden; no HTTP call is built

    def _extract_text(self, payload: dict[str, Any]) -> str:
        raise NotImplementedError


class FakeConnectorFactory:
    """Satisfies ConnectorFactory: knows the real providers but always builds `connector`."""

    def __init__(self, connector: LLMConnector | None = None) -> None:
        self.connector = connector or FakeConnector()
        self.created: list[tuple[str, ConnectorConfig]] = []
        self._providers = {cls.info.provider_type: cls.info for cls in CONNECTOR_CLASSES}

    def providers(self) -> Sequence[ProviderInfo]:
        return list(self._providers.values())

    def provider(self, provider_type: str) -> ProviderInfo | None:
        return self._providers.get(provider_type)

    def create(self, provider_type: str, config: ConnectorConfig) -> LLMConnector:
        self.created.append((provider_type, config))
        return self.connector
