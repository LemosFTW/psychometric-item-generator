"""Failures handled by LLMConnector itself, so they behave the same for every provider."""

import httpx
import pytest

from app.connectors import ConnectorConfig, ConnectorError, GenerationRequest
from app.connectors.openai_compatible import OpenAICompatibleConnector
from tests.fakes import ProviderStub


def generate_with(stub: ProviderStub) -> None:
    config = ConnectorConfig(
        model="llama3", base_url="http://localhost:11434/v1", timeout_seconds=5
    )
    OpenAICompatibleConnector(config, stub.client()).generate(GenerationRequest(prompt="Oi"))


@pytest.mark.parametrize(
    ("status_code", "expected_code"),
    [
        (401, "connector_auth_failed"),
        (403, "connector_auth_failed"),
        (404, "connector_model_not_found"),
        (429, "connector_rate_limited"),
        (500, "connector_request_failed"),
    ],
)
def test_given_http_error_status_when_generating_then_error_code_and_provider_message(
    status_code: int, expected_code: str
) -> None:
    # Given
    stub = ProviderStub(status_code=status_code, payload={"error": {"message": "model 'x' bad"}})

    # When / Then
    with pytest.raises(ConnectorError, match="model 'x' bad") as raised:
        generate_with(stub)
    assert raised.value.code == expected_code


def test_given_provider_too_slow_when_generating_then_timeout_error_names_the_limit() -> None:
    # Given
    stub = ProviderStub(error=httpx.ReadTimeout("slow"))

    # When / Then
    with pytest.raises(ConnectorError, match="within 5 seconds") as raised:
        generate_with(stub)
    assert raised.value.code == "connector_timeout"


def test_given_server_off_when_generating_then_unreachable_error_names_the_address() -> None:
    # Given
    stub = ProviderStub(error=httpx.ConnectError("refused"))

    # When / Then
    with pytest.raises(ConnectorError, match="localhost:11434") as raised:
        generate_with(stub)
    assert raised.value.code == "connector_unreachable"


def test_given_answer_that_is_not_json_when_generating_then_invalid_response_error() -> None:
    # Given
    stub = ProviderStub(text="<html>proxy error</html>")

    # When / Then
    with pytest.raises(ConnectorError) as raised:
        generate_with(stub)
    assert raised.value.code == "connector_invalid_response"


def test_given_error_body_that_is_not_json_when_generating_then_text_is_used_as_message() -> None:
    # Given
    stub = ProviderStub(status_code=502, text="Bad Gateway from proxy")

    # When / Then
    with pytest.raises(ConnectorError, match="Bad Gateway from proxy"):
        generate_with(stub)
