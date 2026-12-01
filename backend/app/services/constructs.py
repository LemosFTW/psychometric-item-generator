"""Use cases of constructs (RF02, F2)."""

from collections.abc import Sequence

from app.models import Construct
from app.schemas.constructs import ConstructInput
from app.services.errors import ConflictError, NotFoundError, RuleViolationError
from app.services.stores import ConstructStore, ScaleFinder


class ConstructService:
    """Manages the constructs of a scale; a construct is always reached through its scale."""

    def __init__(self, constructs: ConstructStore, scales: ScaleFinder) -> None:
        self.constructs = constructs
        self.scales = scales

    def list_constructs(self, scale_id: int) -> Sequence[Construct]:
        """Return the constructs of an existing scale."""
        self.scales.get_scale(scale_id)
        return self.constructs.list_by_scale(scale_id)

    def get_construct(self, scale_id: int, construct_id: int) -> Construct:
        """Return the construct if it belongs to the scale, otherwise raise NotFoundError."""
        construct = self.constructs.get(construct_id)
        if construct is None or construct.scale_id != scale_id:
            raise NotFoundError("construct_not_found", "Construct not found in this scale.")
        return construct

    def create_construct(self, scale_id: int, data: ConstructInput) -> Construct:
        """Add a construct to the scale; the acronym must be free within the scale.

        Steps:
            1. Load the scale.
            2. Refuse an acronym already used in this scale (RF02).
            3. Store the construct (it may have no definition yet; see F2).
        """
        # 1.
        scale = self.scales.get_scale(scale_id)
        # 2.
        self._ensure_acronym_is_free(scale_id, data.acronym)
        # 3.
        construct = self.constructs.add(Construct(scale=scale, **data.model_dump()))
        self.constructs.commit()
        return construct

    def update_construct(self, scale_id: int, construct_id: int, data: ConstructInput) -> Construct:
        """Replace the editable fields of a construct.

        Steps:
            1. Load the construct within its scale.
            2. If the acronym changed:
                2.1. refuse it when the construct already has batches, because the
                     acronym is part of its item codes (RF08);
                2.2. refuse an acronym used by another construct of the scale.
            3. Copy every field and save.
        """
        # 1.
        construct = self.get_construct(scale_id, construct_id)
        # 2.
        if data.acronym != construct.acronym:
            # 2.1.
            self._ensure_acronym_can_change(construct)
            # 2.2.
            self._ensure_acronym_is_free(scale_id, data.acronym)
        # 3.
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
