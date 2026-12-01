"""Routes of constructs, nested under their scale (RF02)."""

from fastapi import APIRouter, status

from app.api.dependencies import ConstructServiceDep
from app.models import Construct
from app.schemas.constructs import ConstructInput, ConstructRead

router = APIRouter(prefix="/scales/{scale_id}/constructs", tags=["constructs"])


@router.get("")
def list_constructs(scale_id: int, service: ConstructServiceDep) -> list[ConstructRead]:
    """List the constructs of a scale."""
    return [_to_read(construct) for construct in service.list_constructs(scale_id)]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_construct(
    scale_id: int, data: ConstructInput, service: ConstructServiceDep
) -> ConstructRead:
    """Add a construct to a scale."""
    return _to_read(service.create_construct(scale_id, data))


@router.get("/{construct_id}")
def get_construct(scale_id: int, construct_id: int, service: ConstructServiceDep) -> ConstructRead:
    """Return one construct of the scale."""
    return _to_read(service.get_construct(scale_id, construct_id))


@router.put("/{construct_id}")
def update_construct(
    scale_id: int, construct_id: int, data: ConstructInput, service: ConstructServiceDep
) -> ConstructRead:
    """Edit a construct."""
    return _to_read(service.update_construct(scale_id, construct_id, data))


@router.delete("/{construct_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_construct(scale_id: int, construct_id: int, service: ConstructServiceDep) -> None:
    """Delete a construct and its batches and items."""
    service.delete_construct(scale_id, construct_id)


def _to_read(construct: Construct) -> ConstructRead:
    return ConstructRead.model_validate(construct)
