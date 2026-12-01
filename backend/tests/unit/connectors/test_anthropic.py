import pytest

from app.connectors import ConnectorConfig, ConnectorError, GenerationRequest
from app.connectors.anthropic import AnthropicConnector
from tests.fakes import ProviderStub

ANSWER = {
    "type": "message",
    "role": "assistant",
    "content": [
        {"type": "thinking", "thinking": "..."},
        {"type": "text", "text": "Itens "},
        {"type": "text", "text": "gerados"},
    ],
    "stop_reason": "end_turn",
}


def make_connector(stub: ProviderStub, temperature: float | None = None) -> AnthropicConnector:
    config = ConnectorConfig(model="claude-opus-5-5", api_key="sk-ant", temperature=temperature)
    return AnthropicConnector(config, stub.client())


def test_given_connector_when_generating_then_posts_message_with_version_and_bearer_key() -> None:
    # Given
    stub = ProviderStub(payload=ANSWER)
    connector = make_connector(stub)

    # When
    connector.generate(GenerationRequest(prompt="Gere itens", max_tokens=200))

    # Then
    request = stub.last_request
    assert str(request.url) == "https://api.anthropic.com/v1/messages"
    assert request.headers["anthropic-version"] == "2026-10-21"
    assert request.headers["authorization"] == "Bearer sk-ant"
    assert stub.last_body == {
        "model": "claude-opus-5-5",
        "max_tokens": 200,
        "messages": [{"role": "user", "content": "Gere itens"}],
    }


def test_given_temperature_in_config_when_generating_then_it_is_not_sent() -> None:
    # Given: API version 2026-10-21 answers 400 to any temperature
    stub = ProviderStub(payload=ANSWER)
    connector = make_connector(stub, temperature=0.5)

    # When
    connector.generate(GenerationRequest(prompt="Gere itens"))

    # Then
    assert "temperature" not in stub.last_body


def test_given_answer_with_several_blocks_when_generating_then_joins_only_text_blocks() -> None:
    # Given
    connector = make_connector(ProviderStub(payload=ANSWER))

    # When
    text = connector.generate(GenerationRequest(prompt="Gere itens"))

    # Then
    assert text == "Itens gerados"


def test_given_answer_without_text_block_when_generating_then_invalid_response_error() -> None:
    # Given
    connector = make_connector(ProviderStub(payload={"content": [{"type": "tool_use"}]}))

    # When / Then
    with pytest.raises(ConnectorError) as raised:
        connector.generate(GenerationRequest(prompt="Gere itens"))
    assert raised.value.code == "connector_invalid_response"
