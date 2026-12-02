import pytest
from pydantic import ValidationError

from app.schemas.batches import BatchInput


@pytest.mark.parametrize("blank", ["", "   ", None])
def test_given_blank_extra_instructions_when_validating_then_they_become_not_informed(
    blank: str | None,
) -> None:
    # Given
    data = {"requested_count": 5, "extra_instructions": blank}

    # When
    batch = BatchInput.model_validate(data)

    # Then
    assert batch.extra_instructions is None


def test_given_extra_instructions_over_the_limit_when_validating_then_input_is_rejected() -> None:
    # Given
    data = {"requested_count": 5, "extra_instructions": "a" * 2001}

    # When / Then
    with pytest.raises(ValidationError):
        BatchInput.model_validate(data)
