import pytest
from pydantic import ValidationError

from app.schemas.scales import ScaleInput


def test_given_blank_description_and_objective_when_validating_then_they_become_not_informed() -> (
    None
):
    # Given
    data = {"name": "Escala", "description": " ", "objective": "", "item_language": "pt-BR"}

    # When
    scale = ScaleInput.model_validate(data)

    # Then
    assert scale.description is None
    assert scale.objective is None


@pytest.mark.parametrize("missing_field", ["name", "item_language"])
def test_given_required_field_left_blank_when_validating_then_input_is_rejected(
    missing_field: str,
) -> None:
    # Given
    data = {"name": "Escala", "item_language": "pt-BR"} | {missing_field: "  "}

    # When / Then
    with pytest.raises(ValidationError):
        ScaleInput.model_validate(data)
