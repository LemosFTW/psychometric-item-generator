"""Routes of scales (RF01)."""

from fastapi import APIRouter, status

from app.api.dependencies import ScaleServiceDep
from app.models import Scale
from app.schemas.scales import ScaleInput, ScaleRead

router = APIRouter(prefix="/scales", tags=["scales"])


@router.get("")
def list_scales(service: ScaleServiceDep) -> list[ScaleRead]:
    """List every scale."""
    return [_to_read(scale) for scale in service.list_scales()]


@router.post("", status_code=status.HTTP_201_CREATED)
def create_scale(data: ScaleInput, service: ScaleServiceDep) -> ScaleRead:
    """Create a scale."""
    return _to_read(service.create_scale(data))


@router.get("/{scale_id}")
def get_scale(scale_id: int, service: ScaleServiceDep) -> ScaleRead:
    """Return one scale."""
    return _to_read(service.get_scale(scale_id))


@router.put("/{scale_id}")
def update_scale(scale_id: int, data: ScaleInput, service: ScaleServiceDep) -> ScaleRead:
    """Edit a scale."""
    return _to_read(service.update_scale(scale_id, data))


@router.delete("/{scale_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_scale(scale_id: int, service: ScaleServiceDep) -> None:
    """Delete a scale and everything below it."""
    service.delete_scale(scale_id)


def _to_read(scale: Scale) -> ScaleRead:
    return ScaleRead.model_validate(scale)
