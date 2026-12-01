"""Registry of response formats: the only place that lists them.

Adding a format means writing a `ResponseFormat` subclass and adding it to
`ResponseFormatInput`; the API, the prompt builder and the export pick it up from here.
"""

from typing import Annotated, Any

from pydantic import Field, TypeAdapter

from app.response_formats.base import ResponseFormat
from app.response_formats.formats import (
    DichotomousFormat,
    FrequencyFormat,
    IntensityFormat,
    LikertFormat,
    NeutralFormat,
    OtherFormat,
    SemanticDifferentialFormat,
)

# What the API accepts as a batch's response format; `type` selects the class.
ResponseFormatInput = Annotated[
    LikertFormat
    | FrequencyFormat
    | IntensityFormat
    | SemanticDifferentialFormat
    | DichotomousFormat
    | OtherFormat
    | NeutralFormat,
    Field(discriminator="type"),
]

_adapter: TypeAdapter[ResponseFormat] = TypeAdapter(ResponseFormatInput)


def resolve_response_format(stored: dict[str, Any] | None) -> ResponseFormat:
    """Rebuild the format a batch stored; a batch without format used neutral statements."""
    if stored is None:
        return NeutralFormat()
    return _adapter.validate_python(stored)
