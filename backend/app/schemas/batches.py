"""Request and response bodies of the batch routes (RF04, RF05, RF09)."""

from datetime import datetime
from typing import Annotated, Any

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

from app.models import BatchStatus
from app.response_formats import ResponseFormatInput
from app.schemas.common import blank_to_none
from app.schemas.items import ItemRead


class BatchInput(BaseModel):
    """What the user asks for when generating a batch.

    Without `connector_id` the default connector is used; without `response_format` the
    items are written as neutral statements.
    """

    requested_count: Annotated[int, Field(ge=1, le=100)]
    reversed_ratio: Annotated[float, Field(ge=0, le=1)] = 0.0
    connector_id: int | None = None
    response_format: ResponseFormatInput | None = None
    # The limit sits on the text itself: on the outer type it would also run on None (blank).
    extra_instructions: Annotated[
        Annotated[str, StringConstraints(max_length=2000)] | None, AfterValidator(blank_to_none)
    ] = None


class BatchSummary(BaseModel):
    """A batch in the history list: parameters and outcome, without the long texts."""

    model_config = ConfigDict(from_attributes=True)

    id: int
    construct_id: int
    connector_id: int | None
    connector_name: str | None
    model_used: str
    temperature: float | None
    requested_count: int
    reversed_ratio: float
    response_format: dict[str, Any] | None
    extra_instructions: str | None
    status: BatchStatus
    error_code: str | None
    error_message: str | None
    warning_message: str | None
    item_count: int
    created_at: datetime
    finished_at: datetime | None


class BatchRead(BatchSummary):
    """A batch with its full record, including the prompt sent and the raw answer (RF09)."""

    prompt: str
    raw_response: str | None


class BatchWithItems(BatchRead):
    """A batch and the items it generated, as shown side by side in a comparison."""

    items: list[ItemRead]


class BatchComparison(BaseModel):
    """Two completed batches of the same construct (F5)."""

    first: BatchWithItems
    second: BatchWithItems
