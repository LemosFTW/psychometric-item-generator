"""Routes of generation batches, nested under their construct (F3, RNF06)."""

from fastapi import APIRouter, BackgroundTasks, status

from app.api.batch_jobs import BatchJobsDep
from app.api.dependencies import BatchServiceDep
from app.models import Batch
from app.schemas.batches import (
    BatchComparison,
    BatchInput,
    BatchRead,
    BatchSummary,
    BatchWithItems,
)

router = APIRouter(prefix="/scales/{scale_id}/constructs/{construct_id}/batches", tags=["batches"])


@router.post("", status_code=status.HTTP_202_ACCEPTED)
def start_batch(
    scale_id: int,
    construct_id: int,
    data: BatchInput,
    service: BatchServiceDep,
    jobs: BatchJobsDep,
    background_tasks: BackgroundTasks,
) -> BatchRead:
    """Start a batch; it comes back running and the client polls it until it finishes."""
    batch = service.start_batch(scale_id, construct_id, data)
    background_tasks.add_task(jobs.run, batch.id)
    return BatchRead.model_validate(batch)


@router.get("")
def list_batches(scale_id: int, construct_id: int, service: BatchServiceDep) -> list[BatchSummary]:
    """Generation history of the construct, newest first (RF09)."""
    batches = service.list_batches(scale_id, construct_id)
    return [BatchSummary.model_validate(batch) for batch in batches]


# Declared before "/{batch_id}" so that "compare" is not read as a batch id.
@router.get("/compare")
def compare_batches(
    scale_id: int, construct_id: int, first: int, second: int, service: BatchServiceDep
) -> BatchComparison:
    """Two completed batches of the construct with their items, side by side (F5)."""
    first_batch, second_batch = service.compare_batches(scale_id, construct_id, first, second)
    return BatchComparison(first=_with_items(first_batch), second=_with_items(second_batch))


@router.get("/{batch_id}")
def get_batch(
    scale_id: int, construct_id: int, batch_id: int, service: BatchServiceDep
) -> BatchRead:
    """Return a batch with its status, record and outcome."""
    return BatchRead.model_validate(service.get_batch(scale_id, construct_id, batch_id))


def _with_items(batch: Batch) -> BatchWithItems:
    return BatchWithItems.model_validate(batch)
