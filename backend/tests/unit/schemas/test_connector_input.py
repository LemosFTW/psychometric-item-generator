import pytest
from pydantic import ValidationError

from app.schemas.connectors import ConnectorInput

VALID = {"name": "Gemini", "provider_type": "gemini", "model": "gemini-3.8-flash"}


@pytest.mark.parametrize("blank", ["", "   ", None])
def test_given_blank_base_url_when_validating_then_it_becomes_not_informed(
    blank: str | None,
) -> None:
    # Given
    data = VALID | {"base_url": blank}

    # When
    connector = ConnectorInput.model_validate(data)

    # Then
    assert connector.base_url is None


def test_given_base_url_with_spaces_when_validating_then_it_is_trimmed() -> None:
    # Given
    data = VALID | {"base_url": "  http://localhost:11434/v1  "}

    # When
    connector = ConnectorInput.model_validate(data)

    # Then
    assert connector.base_url == "http://localhost:11434/v1"


@pytest.mark.parametrize("base_url", ["localhost:11434", "http://" + "a" * 500])
def test_given_invalid_or_too_long_base_url_when_validating_then_input_is_rejected(
    base_url: str,
) -> None:
    # Given
    data = VALID | {"base_url": base_url}

    # When / Then
    with pytest.raises(ValidationError):
        ConnectorInput.model_validate(data)
