"""Request and response bodies of the item review routes (RF07)."""

from datetime import datetime
from typing import Annotated, Any, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from app.models import ItemStatus
from app.schemas.common import RequiredText

# Fields that may be left out of an update but, when sent, cannot be null.
_NOT_NULLABLE = ("text", "is_reversed", "status", "construct_id")


class ItemUpdate(BaseModel):
    """Changes to one item; only the fields sent are applied (PATCH).

    Each review action sends one field: `status` to approve, discard or return to pending;
    `text` to edit; `is_reversed`; `duplicate_of_id` (null clears the mark); `construct_id`
    to move the item. None of them changes the others, so editing, marking a duplicate or
    moving never changes the status (F4).
    """

    text: Annotated[RequiredText, Field(max_length=2000)] | None = None
    is_reversed: bool | None = None
    status: ItemStatus | None = None
    duplicate_of_id: int | None = None
    construct_id: int | None = None

    @model_validator(mode="after")
    def _reject_null_where_not_allowed(self) -> Self:
        for field in _NOT_NULLABLE:
            if field in self.model_fields_set and getattr(self, field) is None:
                raise ValueError(f"{field} cannot be null")
        return self


class ItemRead(BaseModel):
    """An item as shown in the review screen."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    code: str
    batch_id: int
    construct_id: int
    original_text: str
    text: str
    is_edited: bool
    is_reversed: bool
    status: ItemStatus
    duplicate_of_id: int | None
    duplicate_of_code: str | None
    # The response format of the origin batch, stored as sent ({"type": ..., "points": ...}).
    response_format: dict[str, Any] | None
    updated_at: datetime
