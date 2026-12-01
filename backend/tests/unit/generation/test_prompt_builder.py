from pathlib import Path
from typing import get_args

import pytest

from app.generation import GenerationSpec, PromptBuilder, reversed_count
from app.generation.prompt_builder import PromptTemplates
from app.response_formats import NeutralFormat, ResponseFormatInput
from app.response_formats.formats import FrequencyFormat, LikertFormat

FULL_SPEC = GenerationSpec(
    construct_name="Autoeficácia docente",
    definition="Crença do professor na própria capacidade de ensinar.",
    language="pt-BR",
    count=10,
    reversed_count=2,
    response_format=LikertFormat(points=7),
    reference_examples=("Consigo motivar meus alunos.", "Sei planejar boas aulas."),
    item_referent="indivíduo",
    extra_instructions="No máximo 15 palavras por item.",
)


def test_given_every_field_filled_when_building_prompt_then_each_part_is_in_the_prompt() -> None:
    # Given
    builder = PromptBuilder()

    # When
    prompt = builder.build(FULL_SPEC)

    # Then
    for expected in (
        "Construct: Autoeficácia docente",
        "Definition: Crença do professor na própria capacidade de ensinar.",
        "- Consigo motivar meus alunos.\n- Sei planejar boas aulas.",
        "The items refer to: indivíduo.",
        "write 10 new items",
        "Exactly 2 of them must be reverse-keyed",
        "7-point Likert scale",
        "this language: pt-BR",
        "No máximo 15 palavras por item.",
        '{"items": [{"text": "the item", "reversed": false}]}',
    ):
        assert expected in prompt


def test_given_optional_fields_empty_when_building_prompt_then_their_sections_are_left_out() -> (
    None
):
    # Given
    spec = GenerationSpec(
        construct_name="Autoeficácia",
        definition="Crença.",
        language="en",
        count=5,
        reversed_count=0,
        response_format=NeutralFormat(),
    )

    # When
    prompt = PromptBuilder().build(spec)

    # Then
    assert "Reference items" not in prompt
    assert "The items refer to" not in prompt
    assert "Additional instructions" not in prompt
    assert "None of the items should be reverse-keyed." in prompt
    assert "neutral declarative statement" in prompt
    assert "\n\n\n" not in prompt


def test_given_dollar_signs_in_user_text_when_building_prompt_then_they_are_kept_verbatim() -> None:
    # Given: "$definition" typed by the user must not be read as a placeholder
    spec = GenerationSpec(
        construct_name="Custo $definition",
        definition="Gasta mais de $100 por mês.",
        language="pt-BR",
        count=3,
        reversed_count=0,
        response_format=FrequencyFormat(),
    )

    # When
    prompt = PromptBuilder().build(spec)

    # Then
    assert "Construct: Custo $definition" in prompt
    assert "Definition: Gasta mais de $100 por mês." in prompt


def test_given_other_version_file_when_rendering_then_its_texts_are_used(
    tmp_path: Path,
) -> None:
    # Given: a v2 file next to v1, as a new prompt version would be added
    (tmp_path / "v2.toml").write_text("greeting = '''\nHello, $name.\n'''\n", encoding="utf-8")
    templates = PromptTemplates(version="v2", directory=tmp_path)

    # When
    text = templates.render("greeting", name="Lucas")

    # Then
    assert text == "Hello, Lucas.\n"


@pytest.mark.parametrize(
    ("count", "ratio", "expected"),
    [(10, 0.0, 0), (10, 0.2, 2), (10, 0.25, 3), (7, 0.5, 4), (40, 0.2, 8), (5, 1.0, 5)],
)
def test_given_count_and_ratio_when_computing_reversed_count_then_halves_round_up(
    count: int, ratio: float, expected: int
) -> None:
    # Given: the parameters of the batch

    # When
    result = reversed_count(count, ratio)

    # Then
    assert result == expected


def test_given_current_version_when_listing_texts_then_every_text_the_code_uses_exists() -> None:
    # Given: the texts PromptBuilder asks for and one per registered response format
    format_classes = get_args(get_args(ResponseFormatInput)[0])
    needed = {"generate_items", "examples", "referent", "extra_instructions"}
    needed |= {"reversed_none", "reversed_some"}
    needed |= {format_class.prompt_template for format_class in format_classes}

    # When
    available = PromptTemplates().names()

    # Then
    assert needed <= available


def test_given_missing_text_when_rendering_then_error_names_the_text_and_file() -> None:
    # Given
    templates = PromptTemplates()

    # When / Then
    with pytest.raises(KeyError, match=r"format_emoji.*v1\.toml"):
        templates.render("format_emoji")
