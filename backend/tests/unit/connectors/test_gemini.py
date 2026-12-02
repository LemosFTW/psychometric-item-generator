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


def gemini_error(message: str, reason: str | None = None) -> dict[str, object]:
    details = [{"@type": "type.googleapis.com/google.rpc.ErrorInfo", "reason": reason}]
    return {
        "error": {
            "code": 400,
            "message": message,
            "status": "INVALID_ARGUMENT",
            "details": details if reason else [],
        }
    }


def test_given_invalid_api_key_when_generating_then_auth_failed_error() -> None:
    # Given: Gemini answers a wrong key with 400, not 401
    stub = ProviderStub(
        status_code=400,
        payload=gemini_error("API key not valid. Please pass a valid API key.", "API_KEY_INVALID"),
    )
    connector = make_connector(stub)

    # When / Then
    with pytest.raises(ConnectorError) as raised:
        connector.generate(GenerationRequest(prompt="Gere itens", max_tokens=300))
    assert raised.value.code == "connector_auth_failed"


def test_given_other_bad_request_when_generating_then_request_failed_with_provider_message() -> (
    None
):
    # Given
    stub = ProviderStub(status_code=400, payload=gemini_error("Invalid JSON payload received."))
    connector = make_connector(stub)

    # When / Then
    with pytest.raises(ConnectorError, match="Invalid JSON payload") as raised:
        connector.generate(GenerationRequest(prompt="Gere itens", max_tokens=300))
    assert raised.value.code == "connector_request_failed"
