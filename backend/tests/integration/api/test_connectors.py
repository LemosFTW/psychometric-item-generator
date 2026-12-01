from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.connectors import ConnectorRegistry
from tests.fakes import ProviderStub

OPENAI_ANSWER = {"choices": [{"message": {"content": "OK"}}]}
CONNECTOR = {
    "name": "OpenAI",
    "provider_type": "openai_compatible",
    "model": "gpt-4o-mini",
    "api_key": "sk-very-secret",
}


@pytest.fixture
def provider() -> ProviderStub:
    return ProviderStub(payload=OPENAI_ANSWER)


@pytest.fixture
def connector_registry(provider: ProviderStub) -> ConnectorRegistry:
    # Overrides the offline registry of conftest: provider calls reach the stub.
    return ConnectorRegistry(provider.client())


def create_connector(client: TestClient, **overrides: Any) -> dict[str, Any]:
    response = client.post("/api/connectors", json=CONNECTOR | overrides)
    assert response.status_code == 201
    connector: dict[str, Any] = response.json()
    return connector


def test_given_api_key_when_creating_and_listing_connectors_then_key_never_comes_back(
    client: TestClient,
) -> None:
    # Given
    data = CONNECTOR

    # When
    created = client.post("/api/connectors", json=data)
    listed = client.get("/api/connectors")
    fetched = client.get(f"/api/connectors/{created.json()['id']}")

    # Then
    assert created.status_code == 201
    assert created.json()["has_api_key"] is True
    for response in (created, listed, fetched):
        assert "sk-very-secret" not in response.text
        assert "api_key" not in response.text.replace("has_api_key", "")


def test_given_running_app_when_listing_providers_then_each_says_what_its_form_needs(
    client: TestClient,
) -> None:
    # Given: the default registry

    # When
    response = client.get("/api/connectors/providers")

    # Then
    assert response.status_code == 200
    providers = {p["provider_type"]: p for p in response.json()}
    assert set(providers) == {"openai_compatible", "anthropic", "gemini"}
    assert providers["anthropic"]["requires_api_key"] is True
    assert providers["anthropic"]["supports_temperature"] is False
    assert providers["openai_compatible"]["requires_api_key"] is False


def test_given_unsaved_data_when_testing_connection_then_provider_is_called_and_success(
    client: TestClient, provider: ProviderStub
) -> None:
    # Given
    data = CONNECTOR | {"base_url": "http://localhost:11434/v1", "api_key": ""}

    # When
    response = client.post("/api/connectors/test", json=data)

    # Then
    assert response.json() == {"success": True, "code": None, "detail": None}
    assert str(provider.last_request.url) == "http://localhost:11434/v1/chat/completions"
    assert client.get("/api/connectors").json() == []


def test_given_rejected_key_when_testing_stored_connector_then_failure_explains_why(
    client: TestClient, provider: ProviderStub
) -> None:
    # Given
    connector = create_connector(client)
    provider.status_code = 401
    provider.payload = {"error": {"message": "Incorrect API key provided."}}

    # When
    response = client.post(f"/api/connectors/{connector['id']}/test")

    # Then
    assert response.status_code == 200
    body = response.json()
    assert (body["success"], body["code"]) == (False, "connector_auth_failed")
    assert "Incorrect API key provided." in body["detail"]
    assert provider.last_request.headers["authorization"] == "Bearer sk-very-secret"


def test_given_two_connectors_when_setting_default_then_only_that_one_is_default(
    client: TestClient,
) -> None:
    # Given
    create_connector(client, name="Primeiro")
    second = create_connector(client, name="Segundo")

    # When
    response = client.post(f"/api/connectors/{second['id']}/default")

    # Then
    assert response.json()["is_default"] is True
    defaults = [c["name"] for c in client.get("/api/connectors").json() if c["is_default"]]
    assert defaults == ["Segundo"]


def test_given_temperature_for_anthropic_when_creating_connector_then_422_with_code(
    client: TestClient,
) -> None:
    # Given
    data = CONNECTOR | {"provider_type": "anthropic", "temperature": 0.5}

    # When
    response = client.post("/api/connectors", json=data)

    # Then
    assert response.status_code == 422
    assert response.json()["code"] == "connector_temperature_unsupported"


def test_given_connector_when_deleting_it_then_it_is_gone(client: TestClient) -> None:
    # Given
    connector = create_connector(client)

    # When
    response = client.delete(f"/api/connectors/{connector['id']}")

    # Then
    assert response.status_code == 204
    missing = client.get(f"/api/connectors/{connector['id']}")
    assert (missing.status_code, missing.json()["code"]) == (404, "connector_not_found")
