"""Request and response bodies of the scale routes (RF01)."""

from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, ConfigDict, Field

from app.schemas.common import OptionalText, RequiredText


class ScaleInput(BaseModel):
    """Data the user fills in to create or edit a scale. Editing sends every field."""

    name: Annotated[RequiredText, Field(max_length=200)]
    description: OptionalText = None
    objective: OptionalText = None
    item_language: Annotated[RequiredText, Field(max_length=50)]


class ScaleRead(BaseModel):
    """A scale as returned by the API."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    name: str
    description: str | None
    objective: str | None
    item_language: str
    created_at: datetime
