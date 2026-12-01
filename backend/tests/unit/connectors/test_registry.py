from app.connectors import ConnectorConfig, ConnectorRegistry
from app.connectors.anthropic import AnthropicConnector
from tests.fakes import FakeConnector, offline_client


def test_given_default_registry_when_listing_providers_then_three_providers_are_offered() -> None:
    # Given
    registry = ConnectorRegistry(offline_client())

    # When
    provider_types = [provider.provider_type for provider in registry.providers()]

    # Then
    assert provider_types == ["openai_compatible", "anthropic", "gemini"]


def test_given_unknown_type_when_looking_up_provider_then_none() -> None:
    # Given
    registry = ConnectorRegistry(offline_client())

    # When
    provider = registry.provider("does_not_exist")

    # Then
    assert provider is None


def test_given_registered_type_when_creating_then_connector_shares_registry_client() -> None:
    # Given
    client = offline_client()
    registry = ConnectorRegistry(client)

    # When
    connector = registry.create("anthropic", ConnectorConfig(model="claude-opus-5-5"))

    # Then
    assert isinstance(connector, AnthropicConnector)
    assert connector.http_client is client


def test_given_new_connector_class_when_registering_then_it_needs_no_other_change() -> None:
    # Given: RNF01, a provider is added by passing its class to the registry
    registry = ConnectorRegistry(offline_client(), classes=[FakeConnector])

    # When
    provider = registry.provider("fake")

    # Then
    assert provider is FakeConnector.info
