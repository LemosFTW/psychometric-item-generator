"""Routes of item review, under the scale (F4, RF07)."""

from fastapi import APIRouter

from app.api.dependencies import ItemServiceDep
from app.models import ItemStatus
from app.schemas.items import ItemRead, ItemUpdate

router = APIRouter(prefix="/scales/{scale_id}/items", tags=["items"])


@router.get("")
def list_items(
    scale_id: int,
    service: ItemServiceDep,
    status: ItemStatus | None = None,
    construct_id: int | None = None,
    batch_id: int | None = None,
) -> list[ItemRead]:
    """List the items of the scale; filter by construct, batch and status (Tarefa 6)."""
    items = service.list_items(scale_id, status, construct_id, batch_id)
    return [ItemRead.model_validate(item) for item in items]


@router.get("/{item_id}")
def get_item(scale_id: int, item_id: int, service: ItemServiceDep) -> ItemRead:
    """Return one item."""
    return ItemRead.model_validate(service.get_item(scale_id, item_id))


@router.patch("/{item_id}")
def update_item(scale_id: int, item_id: int, data: ItemUpdate, service: ItemServiceDep) -> ItemRead:
    """Apply one or more review actions to an item."""
    return ItemRead.model_validate(service.update_item(scale_id, item_id, data))
