from typing import Any

import pytest
from pydantic import ValidationError

from app.response_formats import NeutralFormat, resolve_response_format
from app.response_formats.formats import DichotomousFormat, LikertFormat, OtherFormat


@pytest.mark.parametrize(
    ("stored", "expected_label"),
    [
        ({"type": "likert", "points": 7}, "Likert agreement (7 points)"),
        ({"type": "frequency"}, "Frequency (5 points)"),
        ({"type": "intensity", "points": 4}, "Intensity (4 points)"),
        ({"type": "semantic_differential"}, "Semantic differential (7 points)"),
        ({"type": "dichotomous", "options": "true_false"}, "Dichotomous (true/false)"),
        ({"type": "other", "description": "Escala visual"}, "Other: Escala visual"),
        (None, "None (neutral statements)"),
    ],
)
def test_given_stored_format_when_resolving_then_matching_strategy_is_built(
    stored: dict[str, Any] | None, expected_label: str
) -> None:
    # Given: the format as a batch stores it (None means no format was chosen)

    # When
    response_format = resolve_response_format(stored)

    # Then
    assert response_format.label() == expected_label


@pytest.mark.parametrize(
    "stored",
    [
        {"type": "likert", "points": 1},
        {"type": "likert", "points": 12},
        {"type": "other"},
        {"type": "other", "description": "  "},
        {"type": "dichotomous", "options": "maybe"},
        {"type": "unknown"},
        {"type": "likert", "anchors": "custom"},
    ],
)
def test_given_invalid_format_data_when_resolving_then_it_is_rejected(
    stored: dict[str, Any],
) -> None:
    # Given: data outside each format's parameters

    # When / Then
    with pytest.raises(ValidationError):
        resolve_response_format(stored)


def test_given_format_when_dumping_and_resolving_then_same_format_comes_back() -> None:
    # Given
    original = LikertFormat(points=7)

    # When
    restored = resolve_response_format(original.model_dump())

    # Then
    assert restored == original


def test_given_each_format_when_asking_prompt_values_then_parameters_are_given_as_text() -> None:
    # Given
    formats = [LikertFormat(points=7), DichotomousFormat(), OtherFormat(description="VAS")]

    # When
    values = [response_format.prompt_values() for response_format in formats]

    # Then
    assert values == [{"points": "7"}, {"answers": "Yes or No"}, {"description": "VAS"}]
    assert NeutralFormat().prompt_values() == {}
