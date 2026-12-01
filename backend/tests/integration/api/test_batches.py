import json
from typing import Any

import pytest
from fastapi.testclient import TestClient

from app.connectors import ConnectorRegistry
from tests.fakes import ProviderStub


def chat_answer(content: str) -> dict[str, Any]:
    return {"choices": [{"message": {"role": "assistant", "content": content}}]}


ITEMS = {"items": [{"text": f"Sinto-me capaz {n}", "reversed": n == 1} for n in range(1, 6)]}


@pytest.fixture
def provider() -> ProviderStub:
    return ProviderStub(payload=chat_answer(json.dumps(ITEMS)))


@pytest.fixture
def connector_registry(provider: ProviderStub) -> ConnectorRegistry:
    return ConnectorRegistry(provider.client())


@pytest.fixture
def batches_url(client: TestClient) -> str:
    scale = client.post("/api/scales", json={"name": "Escala", "item_language": "pt-BR"}).json()
    construct = client.post(
        f"/api/scales/{scale['id']}/constructs",
        json={"name": "Autoeficácia", "acronym": "AE", "definition": "Crença na capacidade."},
    ).json()
    client.post(
        "/api/connectors",
        json={"name": "Local", "provider_type": "openai_compatible", "model": "llama3"},
    )
    return f"/api/scales/{scale['id']}/constructs/{construct['id']}/batches"


def test_given_ready_construct_when_posting_batch_then_it_starts_running_and_finishes_in_background(
    client: TestClient, batches_url: str, provider: ProviderStub
) -> None:
    # Given
    data = {"requested_count": 5, "reversed_ratio": 0.2, "response_format": {"type": "likert"}}

    # When
    started = client.post(batches_url, json=data)
    finished = client.get(f"{batches_url}/{started.json()['id']}")

    # Then
    assert started.status_code == 202
    assert started.json()["status"] == "running"
    assert finished.json()["status"] == "completed"
    assert finished.json()["item_count"] == 5
    assert finished.json()["raw_response"] == json.dumps(ITEMS)
    assert provider.last_body["messages"][0]["content"] == started.json()["prompt"]


def test_given_model_answering_prose_when_posting_batch_then_batch_fails_with_code(
    client: TestClient, batches_url: str, provider: ProviderStub
) -> None:
    # Given
    provider.payload = chat_answer("Desculpe, não consigo gerar itens agora.")

    # When
    started = client.post(batches_url, json={"requested_count": 5})
    finished = client.get(f"{batches_url}/{started.json()['id']}").json()

    # Then
    assert (finished["status"], finished["error_code"]) == ("failed", "batch_invalid_response")
    assert finished["item_count"] == 0


def test_given_unknown_response_format_when_posting_batch_then_request_is_rejected(
    client: TestClient, batches_url: str
) -> None:
    # Given
    data = {"requested_count": 5, "response_format": {"type": "emoji"}}

    # When
    response = client.post(batches_url, json=data)

    # Then
    assert response.status_code == 422


def test_given_construct_without_definition_when_posting_batch_then_422_with_code(
    client: TestClient, batches_url: str
) -> None:
    # Given
    scale_id = batches_url.split("/")[3]
    construct = client.post(
        f"/api/scales/{scale_id}/constructs", json={"name": "Rascunho", "acronym": "RA"}
    ).json()

    # When
    response = client.post(
        f"/api/scales/{scale_id}/constructs/{construct['id']}/batches",
        json={"requested_count": 5},
    )

    # Then
    assert response.status_code == 422
    assert response.json()["code"] == "construct_without_definition"
