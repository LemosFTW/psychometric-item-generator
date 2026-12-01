import pytest

from app.connectors import ConnectorConfig, ConnectorError, GenerationRequest
from app.connectors.gemini import GeminiConnector
from tests.fakes import ProviderStub

ANSWER = {
    "candidates": [
        {"content": {"role": "model", "parts": [{"text": "Itens gerados"}]}, "finishReason": "STOP"}
    ]
}


def make_connector(stub: ProviderStub, temperature: float | None = None) -> GeminiConnector:
    config = ConnectorConfig(model="gemini-3.8-flash", api_key="g-key", temperature=temperature)
    return GeminiConnector(config, stub.client())


def test_given_connector_when_generating_then_key_goes_in_header_and_not_in_url() -> None:
    # Given
    stub = ProviderStub(payload=ANSWER)
    connector = make_connector(stub, temperature=0.4)

    # When
    text = connector.generate(GenerationRequest(prompt="Gere itens", max_tokens=300))

    # Then
    request = stub.last_request
    assert text == "Itens gerados"
    assert str(request.url) == (
        "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent"
    )
    assert request.headers["x-goog-api-key"] == "g-key"
    assert stub.last_body == {
        "contents": [{"role": "user", "parts": [{"text": "Gere itens"}]}],
        "generationConfig": {"maxOutputTokens": 300, "temperature": 0.4},
    }


def test_given_blocked_prompt_when_generating_then_content_blocked_error() -> None:
    # Given
    connector = make_connector(ProviderStub(payload={"promptFeedback": {"blockReason": "SAFETY"}}))

    # When / Then
    with pytest.raises(ConnectorError, match="SAFETY") as raised:
        connector.generate(GenerationRequest(prompt="Gere itens"))
    assert raised.value.code == "connector_content_blocked"


def test_given_candidate_without_text_when_generating_then_invalid_response_error() -> None:
    # Given
    connector = make_connector(ProviderStub(payload={"candidates": [{"content": {"parts": []}}]}))

    # When / Then
    with pytest.raises(ConnectorError) as raised:
        connector.generate(GenerationRequest(prompt="Gere itens"))
    assert raised.value.code == "connector_invalid_response"
