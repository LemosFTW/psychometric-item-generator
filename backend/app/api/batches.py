"""Routes of generation batches, nested under their construct (F3, RNF06)."""

from fastapi import APIRouter, BackgroundTasks, status

from app.api.batch_jobs import BatchJobsDep
from app.api.dependencies import BatchServiceDep
from app.schemas.batches import BatchInput, BatchRead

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


@router.get("/{batch_id}")
def get_batch(
    scale_id: int, construct_id: int, batch_id: int, service: BatchServiceDep
) -> BatchRead:
    """Return a batch with its status, record and outcome."""
    return BatchRead.model_validate(service.get_batch(scale_id, construct_id, batch_id))
