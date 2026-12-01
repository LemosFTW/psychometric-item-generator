"""Registry of connector types: the only place that lists the available providers.

Adding a provider means writing a new `LLMConnector` subclass and adding it to
`CONNECTOR_CLASSES`; nothing else in the program changes (RNF01).
"""

from collections.abc import Iterable, Sequence

import httpx

from app.connectors.anthropic import AnthropicConnector
from app.connectors.base import ConnectorConfig, LLMConnector, ProviderInfo
from app.connectors.gemini import GeminiConnector
from app.connectors.openai_compatible import OpenAICompatibleConnector

CONNECTOR_CLASSES: tuple[type[LLMConnector], ...] = (
    OpenAICompatibleConnector,
    AnthropicConnector,
    GeminiConnector,
)


class ConnectorRegistry:
    """Maps each provider type to its connector class and builds connectors."""

    def __init__(
        self, http_client: httpx.Client, classes: Iterable[type[LLMConnector]] = CONNECTOR_CLASSES
    ) -> None:
        """Register `classes`; every connector built here shares `http_client`."""
        self.http_client = http_client
        self._classes = {cls.info.provider_type: cls for cls in classes}

    def providers(self) -> Sequence[ProviderInfo]:
        """Describe every registered provider, in registration order."""
        return [cls.info for cls in self._classes.values()]

    def provider(self, provider_type: str) -> ProviderInfo | None:
        """Describe one provider, or return None if the type is not registered."""
        cls = self._classes.get(provider_type)
        return cls.info if cls else None

    def create(self, provider_type: str, config: ConnectorConfig) -> LLMConnector:
        """Build a connector; the type must be registered (check with `provider`)."""
        return self._classes[provider_type](config, self.http_client)
