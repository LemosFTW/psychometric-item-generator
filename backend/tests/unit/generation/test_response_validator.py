import json

import pytest

from app.generation import InvalidLLMResponseError, ResponseValidator


def answer(count: int, reversed_every: int = 0) -> str:
    items = [
        {"text": f"Item {n}", "reversed": bool(reversed_every and n % reversed_every == 0)}
        for n in range(1, count + 1)
    ]
    return json.dumps({"items": items})


def test_given_answer_with_requested_items_when_validating_then_items_and_no_warning() -> None:
    # Given
    raw = answer(10, reversed_every=5)

    # When
    result = ResponseValidator().validate(raw, requested=10)

    # Then
    assert [item.text for item in result.items] == [f"Item {n}" for n in range(1, 11)]
    assert [item.reversed for item in result.items].count(True) == 2
    assert result.warning is None


def test_given_json_inside_code_block_and_prose_when_validating_then_json_is_read() -> None:
    # Given
    raw = f"Claro! Aqui estão os itens:\n```json\n{answer(3)}\n```\nEspero que ajude."

    # When
    result = ResponseValidator().validate(raw, requested=3)

    # Then
    assert len(result.items) == 3


def test_given_fewer_items_than_requested_when_validating_then_items_kept_with_warning() -> None:
    # Given
    raw = answer(7)

    # When
    result = ResponseValidator().validate(raw, requested=10)

    # Then
    assert len(result.items) == 7
    assert result.warning == "The model returned 7 of the 10 requested items."


def test_given_some_malformed_entries_when_validating_then_they_are_discarded_and_reported() -> (
    None
):
    # Given
    raw = json.dumps(
        {"items": [{"text": "Bom item"}, {"text": "  "}, {"reversed": True}, "texto solto"]}
    )

    # When
    result = ResponseValidator().validate(raw, requested=4)

    # Then
    assert [item.text for item in result.items] == ["Bom item"]
    assert result.items[0].reversed is False
    assert result.warning is not None
    assert "3 entries were discarded" in result.warning


def test_given_more_items_than_requested_when_validating_then_all_are_kept() -> None:
    # Given
    raw = answer(12)

    # When
    result = ResponseValidator().validate(raw, requested=10)

    # Then
    assert len(result.items) == 12
    assert result.warning is None


@pytest.mark.parametrize(
    ("raw", "reason"),
    [
        ("Aqui estão alguns itens sobre autoeficácia: 1. Sinto-me capaz.", "no JSON object"),
        ('{"items": [{"text": "Item 1"},]', "not valid JSON"),
        ('{"itens": [{"text": "Item 1"}]}', '"items" list'),
        ('{"items": "Item 1; Item 2"}', '"items" list'),
        ('{"items": []}', "no item with text"),
        ('{"items": [{"texto": "Item 1"}]}', "no item with text"),
    ],
)
def test_given_answer_off_the_structure_when_validating_then_it_is_rejected_with_reason(
    raw: str, reason: str
) -> None:
    # Given: an answer the program cannot use (RF06)

    # When / Then
    with pytest.raises(InvalidLLMResponseError, match=reason):
        ResponseValidator().validate(raw, requested=10)
