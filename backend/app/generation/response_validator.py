"""Checks the model's answer against the expected JSON structure (RF06)."""

import json
import re
from dataclasses import dataclass
from typing import Any

from pydantic import BaseModel, ValidationError

from app.schemas.common import RequiredText

# Models often wrap the JSON in a Markdown code block; the content of the block is used.
_CODE_BLOCK = re.compile(r"```(?:json)?\s*(.*?)```", re.DOTALL)


class GeneratedItem(BaseModel):
    """One item as the model must return it."""

    text: RequiredText
    reversed: bool = False


class ExpectedAnswer(BaseModel):
    """The answer as a whole: an object with a list of items.

    Entries are checked one by one (`GeneratedItem`), so one malformed entry does not throw
    away the good ones.
    """

    items: list[Any]


class InvalidLLMResponseError(Exception):
    """The answer does not follow the expected structure; the batch fails without items."""

    def __init__(self, reason: str) -> None:
        message = f"The model's answer could not be read: {reason}."
        super().__init__(message)
        self.message = message


@dataclass(frozen=True)
class ValidatedAnswer:
    """The items that passed and, when fewer than requested, a warning (RF06)."""

    items: list[GeneratedItem]
    warning: str | None = None


class ResponseValidator:
    """Turns the raw text of the model into items, or rejects it."""

    def validate(self, raw: str, requested: int) -> ValidatedAnswer:
        """Return the valid items; raise InvalidLLMResponseError if none can be used."""
        answer = self._parse(raw)
        items, discarded = _valid_items(answer.items)
        if not items:
            raise InvalidLLMResponseError("it has no item with text")
        return ValidatedAnswer(
            items=items, warning=_shortfall_warning(len(items), requested, discarded)
        )

    def _parse(self, raw: str) -> ExpectedAnswer:
        try:
            return ExpectedAnswer.model_validate(json.loads(_json_text(raw)))
        except json.JSONDecodeError as error:
            raise InvalidLLMResponseError("it is not valid JSON") from error
        except ValidationError as error:
            raise InvalidLLMResponseError('it is not an object with an "items" list') from error


def _json_text(raw: str) -> str:
    block = _CODE_BLOCK.search(raw)
    text = block.group(1) if block else raw
    # Keep only the outermost object, dropping any sentence the model wrote around it.
    start, end = text.find("{"), text.rfind("}")
    if start == -1 or end < start:
        raise InvalidLLMResponseError("it has no JSON object")
    return text[start : end + 1]


def _valid_items(entries: list[Any]) -> tuple[list[GeneratedItem], int]:
    items: list[GeneratedItem] = []
    for entry in entries:
        try:
            items.append(GeneratedItem.model_validate(entry))
        except ValidationError:
            continue
    return items, len(entries) - len(items)


def _shortfall_warning(received: int, requested: int, discarded: int) -> str | None:
    if received >= requested:
        return None
    warning = f"The model returned {received} of the {requested} requested items."
    if discarded:
        warning += f" {discarded} entries were discarded because they had no valid text."
    return warning
