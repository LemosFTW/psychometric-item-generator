from typing import Any

import pytest
from pydantic import ValidationError

from app.schemas.items import ItemUpdate


@pytest.mark.parametrize("field", ["text", "is_reversed", "status", "construct_id"])
def test_given_null_in_field_that_needs_a_value_when_validating_then_update_is_rejected(
    field: str,
) -> None:
    # Given
    data: dict[str, Any] = {field: None}

    # When / Then
    with pytest.raises(ValidationError, match=f"{field} cannot be null"):
        ItemUpdate.model_validate(data)


def test_given_null_duplicate_of_when_validating_then_it_means_clear_the_mark() -> None:
    # Given
    data = {"duplicate_of_id": None}

    # When
    update = ItemUpdate.model_validate(data)

    # Then
    assert update.duplicate_of_id is None
    assert update.model_fields_set == {"duplicate_of_id"}


def test_given_blank_text_when_validating_then_update_is_rejected() -> None:
    # Given
    data = {"text": "   "}

    # When / Then
    with pytest.raises(ValidationError):
        ItemUpdate.model_validate(data)


def test_given_text_with_spaces_when_validating_then_it_is_trimmed() -> None:
    # Given
    data = {"text": "  Sinto-me capaz de ensinar.  "}

    # When
    update = ItemUpdate.model_validate(data)

    # Then
    assert update.text == "Sinto-me capaz de ensinar."
