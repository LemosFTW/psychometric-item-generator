"""Use cases of scales (RF01)."""

from collections.abc import Sequence

from app.models import Scale
from app.repositories import ScaleRepository
from app.schemas.scales import ScaleInput
from app.services.errors import NotFoundError


class ScaleService:
    """Creates, edits, lists and deletes scales."""

    def __init__(self, scales: ScaleRepository) -> None:
        self.scales = scales

    def list_scales(self) -> Sequence[Scale]:
        """Return every scale ordered by creation."""
        return self.scales.list_all()

    def get_scale(self, scale_id: int) -> Scale:
        """Return the scale or raise NotFoundError."""
        scale = self.scales.get(scale_id)
        if scale is None:
            raise NotFoundError("scale_not_found", "Scale not found.")
        return scale

    def create_scale(self, data: ScaleInput) -> Scale:
        """Store a new scale."""
        scale = self.scales.add(Scale(**data.model_dump()))
        self.scales.commit()
        return scale

    def update_scale(self, scale_id: int, data: ScaleInput) -> Scale:
        """Replace the editable fields of a scale."""
        scale = self.get_scale(scale_id)
        for field, value in data.model_dump().items():
            setattr(scale, field, value)
        self.scales.commit()
        return scale

    def delete_scale(self, scale_id: int) -> None:
        """Delete a scale together with its constructs, batches and items."""
        self.scales.delete(self.get_scale(scale_id))
        self.scales.commit()
