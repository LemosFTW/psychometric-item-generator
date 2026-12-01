import pytest

from app.connectors import ConnectorConfig, ConnectorError, GenerationRequest
from app.connectors.openai_compatible import OpenAICompatibleConnector
from tests.fakes import ProviderStub

ANSWER = {"choices": [{"message": {"role": "assistant", "content": "Itens gerados"}}]}


def make_connector(
    stub: ProviderStub,
    base_url: str | None = None,
    api_key: str | None = None,
    temperature: float | None = None,
) -> OpenAICompatibleConnector:
    config = ConnectorConfig(
        model="llama3", base_url=base_url, api_key=api_key, temperature=temperature
    )
    return OpenAICompatibleConnector(config, stub.client())


def test_given_local_server_without_key_when_generating_then_posts_chat_and_returns_text() -> None:
    # Given
    stub = ProviderStub(payload=ANSWER)
    connector = make_connector(stub, base_url="http://localhost:11434/v1/")

    # When
    text = connector.generate(GenerationRequest(prompt="Gere itens", max_tokens=100))

    # Then
    assert text == "Itens gerados"
    assert str(stub.last_request.url) == "http://localhost:11434/v1/chat/completions"
    assert "authorization" not in stub.last_request.headers
    assert stub.last_body == {
        "model": "llama3",
        "messages": [{"role": "user", "content": "Gere itens"}],
        "max_tokens": 100,
    }


def test_given_key_and_temperature_when_generating_then_sends_bearer_and_temperature() -> None:
    # Given
    stub = ProviderStub(payload=ANSWER)
    connector = make_connector(stub, api_key="sk-test", temperature=0.7)

    # When
    connector.generate(GenerationRequest(prompt="Gere itens"))

    # Then
    assert str(stub.last_request.url) == "https://api.openai.com/v1/chat/completions"
    assert stub.last_request.headers["authorization"] == "Bearer sk-test"
    assert stub.last_body["temperature"] == 0.7


def test_given_answer_without_choices_when_generating_then_invalid_response_error() -> None:
    # Given
    connector = make_connector(ProviderStub(payload={"object": "chat.completion"}))

    # When / Then
    with pytest.raises(ConnectorError) as raised:
        connector.generate(GenerationRequest(prompt="Gere itens"))
    assert raised.value.code == "connector_invalid_response"
