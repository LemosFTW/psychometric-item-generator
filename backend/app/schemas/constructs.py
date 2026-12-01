"""Request and response bodies of the construct routes (RF02)."""

from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

from app.schemas.common import OptionalText, RequiredText, blank_to_none

# The acronym prefixes the item codes (RF08), so it is kept short, alphanumeric and in
# upper case; "ae" and "AE" would otherwise be two acronyms producing look-alike codes.
# Upper-casing runs after the pattern check, so the pattern accepts both cases.
Acronym = Annotated[
    str,
    StringConstraints(
        strip_whitespace=True, min_length=1, max_length=20, pattern=r"^[A-Za-z0-9]+$"
    ),
    AfterValidator(str.upper),
]

# Optional text with a length limit; the limit applies to the text, not to "not informed".
ShortOptionalText = Annotated[
    Annotated[str, StringConstraints(max_length=200)] | None, AfterValidator(blank_to_none)
]


def _drop_blank_examples(examples: list[str]) -> list[str]:
    stripped = (example.strip() for example in examples)
    return [example for example in stripped if example]


class ConstructInput(BaseModel):
    """Data the user fills in to create or edit a construct. Editing sends every field.

    The definition may be left empty while the scale is being drafted; such a construct is
    saved but cannot receive batches until it gets one (F2).
    """

    name: Annotated[RequiredText, Field(max_length=200)]
    acronym: Acronym
    definition: OptionalText = None
    reference_examples: Annotated[list[str], AfterValidator(_drop_blank_examples)] = []
    item_referent: ShortOptionalText = None


class ConstructRead(BaseModel):
    """A construct as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    scale_id: int
    name: str
    acronym: str
    definition: str | None
    reference_examples: list[str]
    item_referent: str | None
    accepts_batches: bool
