"""Request and response bodies of the batch routes (RF04, RF05, RF09)."""

from datetime import datetime
from typing import Annotated, Any

from pydantic import BaseModel, ConfigDict, Field

from app.models import BatchStatus
from app.response_formats import ResponseFormatInput
from app.schemas.common import OptionalText


class BatchInput(BaseModel):
    """What the user asks for when generating a batch.

    Without `connector_id` the default connector is used; without `response_format` the
    items are written as neutral statements.
    """

    requested_count: Annotated[int, Field(ge=1, le=100)]
    reversed_ratio: Annotated[float, Field(ge=0, le=1)] = 0.0
    connector_id: int | None = None
    response_format: ResponseFormatInput | None = None
    extra_instructions: Annotated[OptionalText, Field(max_length=2000)] = None


class BatchRead(BaseModel):
    """A batch with its full record: parameters, prompt, raw answer and outcome."""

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
    prompt: str
    raw_response: str | None
    status: BatchStatus
    error_code: str | None
    error_message: str | None
    warning_message: str | None
    item_count: int
    created_at: datetime
    finished_at: datetime | None
