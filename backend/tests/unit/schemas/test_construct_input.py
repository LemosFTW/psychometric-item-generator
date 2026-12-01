import pytest
from pydantic import ValidationError

from app.schemas.constructs import ConstructInput


def test_given_lowercase_acronym_with_spaces_when_validating_then_it_is_trimmed_upper() -> None:
    # Given
    data = {"name": "Autoeficácia", "acronym": "  ae1 "}

    # When
    construct = ConstructInput.model_validate(data)

    # Then
    assert construct.acronym == "AE1"


@pytest.mark.parametrize("acronym", ["", "A E", "AE-1", "Á", "A" * 21])
def test_given_invalid_acronym_when_validating_then_input_is_rejected(acronym: str) -> None:
    # Given
    data = {"name": "Autoeficácia", "acronym": acronym}

    # When / Then
    with pytest.raises(ValidationError):
        ConstructInput.model_validate(data)


def test_given_blank_optional_fields_when_validating_then_they_become_not_informed() -> None:
    # Given
    data = {
        "name": " Autoeficácia ",
        "acronym": "AE",
        "definition": "   ",
        "reference_examples": ["Sinto-me capaz.", " ", ""],
        "item_referent": "",
    }

    # When
    construct = ConstructInput.model_validate(data)

    # Then
    assert construct.name == "Autoeficácia"
    assert construct.definition is None
    assert construct.reference_examples == ["Sinto-me capaz."]
    assert construct.item_referent is None


def test_given_blank_name_when_validating_then_input_is_rejected() -> None:
    # Given
    data = {"name": "   ", "acronym": "AE"}

    # When / Then
    with pytest.raises(ValidationError):
        ConstructInput.model_validate(data)
