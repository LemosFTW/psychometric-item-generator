"""Use cases of constructs (RF02, F2)."""

from collections.abc import Sequence

from app.models import Construct
from app.repositories import ConstructRepository
from app.schemas.constructs import ConstructInput
from app.services.errors import ConflictError, NotFoundError, RuleViolationError
from app.services.scales import ScaleService


class ConstructService:
    """Manages the constructs of a scale; a construct is always reached through its scale."""

    def __init__(self, constructs: ConstructRepository, scale_service: ScaleService) -> None:
        self.constructs = constructs
        self.scale_service = scale_service

    def list_constructs(self, scale_id: int) -> Sequence[Construct]:
        """Return the constructs of an existing scale."""
        self.scale_service.get_scale(scale_id)
        return self.constructs.list_by_scale(scale_id)

    def get_construct(self, scale_id: int, construct_id: int) -> Construct:
        """Return the construct if it belongs to the scale, otherwise raise NotFoundError."""
        construct = self.constructs.get(construct_id)
        if construct is None or construct.scale_id != scale_id:
            raise NotFoundError("construct_not_found", "Construct not found in this scale.")
        return construct

    def create_construct(self, scale_id: int, data: ConstructInput) -> Construct:
        """Add a construct to the scale; the acronym must be free within the scale."""
        scale = self.scale_service.get_scale(scale_id)
        self._ensure_acronym_is_free(scale_id, data.acronym)
        construct = self.constructs.add(Construct(scale=scale, **data.model_dump()))
        self.constructs.commit()
        return construct

    def update_construct(self, scale_id: int, construct_id: int, data: ConstructInput) -> Construct:
        """Replace the editable fields of a construct."""
        construct = self.get_construct(scale_id, construct_id)
        if data.acronym != construct.acronym:
            self._ensure_acronym_can_change(construct)
            self._ensure_acronym_is_free(scale_id, data.acronym)
        for field, value in data.model_dump().items():
            setattr(construct, field, value)
        self.constructs.commit()
        return construct

    def delete_construct(self, scale_id: int, construct_id: int) -> None:
        """Delete a construct together with its batches and items."""
        self.constructs.delete(self.get_construct(scale_id, construct_id))
        self.constructs.commit()

    def get_construct_for_generation(self, scale_id: int, construct_id: int) -> Construct:
        """Return a construct that is ready to receive a batch (F2)."""
        construct = self.get_construct(scale_id, construct_id)
        if not construct.accepts_batches:
            raise RuleViolationError(
                "construct_without_definition",
                "The construct has no definition yet; add one before generating items.",
            )
        return construct

    def _ensure_acronym_is_free(self, scale_id: int, acronym: str) -> None:
        if self.constructs.get_by_acronym(scale_id, acronym) is not None:
            raise ConflictError(
                "construct_acronym_taken",
                f"Another construct in this scale already uses the acronym {acronym}.",
            )

    def _ensure_acronym_can_change(self, construct: Construct) -> None:
        # Item codes are built from the acronym and never change (RF08). Renaming the acronym
        # after generating would let another construct take the old one and repeat its codes.
        if construct.batches:
            raise ConflictError(
                "construct_acronym_locked",
                "The acronym cannot change after the construct has batches, "
                "because it is part of the item codes.",
            )
