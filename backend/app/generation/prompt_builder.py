"""Builds the generation prompt from the versioned texts in app/prompts/<version>.toml."""

import tomllib
from dataclasses import dataclass
from functools import cache
from pathlib import Path
from string import Template

from app.response_formats import ResponseFormat

PROMPTS_DIR = Path(__file__).resolve().parent.parent / "prompts"
PROMPT_VERSION = "v1"


@dataclass(frozen=True)
class GenerationSpec:
    """Everything a prompt is built from: the construct, the scale and the batch request."""

    construct_name: str
    definition: str
    language: str
    count: int
    reversed_count: int
    response_format: ResponseFormat
    reference_examples: tuple[str, ...] = ()
    item_referent: str | None = None
    extra_instructions: str | None = None


def reversed_count(count: int, reversed_ratio: float) -> int:
    """Number of reverse-keyed items to ask for, rounding halves up (10 x 0.25 = 3)."""
    return int(count * reversed_ratio + 0.5)


class PromptTemplates:
    """Reads the prompt texts of one version and fills their `$placeholders`."""

    def __init__(self, version: str = PROMPT_VERSION, directory: Path = PROMPTS_DIR) -> None:
        """Use the texts in `directory/<version>.toml`."""
        self.path = directory / f"{version}.toml"

    def names(self) -> set[str]:
        """Names of the texts this version defines."""
        return set(_load(self.path))

    def render(self, name: str, /, **values: str) -> str:
        """Fill the text `name`. Values are inserted as-is, so a `$` typed by the user in a
        definition or instruction is never read as a placeholder."""
        texts = _load(self.path)
        if name not in texts:
            raise KeyError(f"Prompt text {name!r} is missing from {self.path.name}")
        return Template(texts[name]).substitute(values)


@cache
def _load(path: Path) -> dict[str, str]:
    with path.open("rb") as file:
        data = tomllib.load(file)
    return {name: text for name, text in data.items() if isinstance(text, str)}


class PromptBuilder:
    """Assembles the final prompt; optional parts appear only when the user filled them."""

    def __init__(self, templates: PromptTemplates | None = None) -> None:
        """Build prompts from `templates` (the current version by default)."""
        self.templates = templates or PromptTemplates()

    def build(self, spec: GenerationSpec) -> str:
        """Return the prompt text that is sent to the model and stored in the batch.

        Steps:
            1. Render the optional sections; each is left empty when its value is blank:
                1.1. reference examples, one per line;
                1.2. item referent;
                1.3. additional instructions.
            2. Render the reverse-keyed instruction: "none" or "exactly N".
            3. Render the response format's own text with its parameters.
            4. Fill the main text with the construct, count, language and the parts above.
        """
        # 1.1.
        examples = self._examples_section(spec.reference_examples)
        # 1.2.
        referent = self._optional("referent", referent=spec.item_referent)
        # 1.3.
        extra = self._optional("extra_instructions", instructions=spec.extra_instructions)
        # 2.
        reversed_instruction = self._reversed_instruction(spec.reversed_count)
        # 3.
        format_instruction = self._format_instruction(spec.response_format)
        # 4.
        prompt = self.templates.render(
            "generate_items",
            construct_name=spec.construct_name,
            definition=spec.definition,
            examples_section=examples,
            referent_section=referent,
            count=str(spec.count),
            reversed_instruction=reversed_instruction,
            format_instruction=format_instruction,
            language=spec.language,
            extra_section=extra,
        )
        return prompt.strip() + "\n"

    def _examples_section(self, examples: tuple[str, ...]) -> str:
        if not examples:
            return ""
        lines = "\n".join(f"- {example}" for example in examples)
        return self.templates.render("examples", examples=lines)

    def _optional(self, name: str, **values: str | None) -> str:
        # A section whose only value was left blank is omitted from the prompt.
        if not all(values.values()):
            return ""
        return self.templates.render(name, **{key: str(value) for key, value in values.items()})

    def _reversed_instruction(self, count: int) -> str:
        if count == 0:
            return self.templates.render("reversed_none").strip()
        return self.templates.render("reversed_some", reversed_count=str(count)).strip()

    def _format_instruction(self, response_format: ResponseFormat) -> str:
        values = response_format.prompt_values()
        return self.templates.render(response_format.prompt_template, **values).strip()
