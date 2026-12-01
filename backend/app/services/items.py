"""Use cases of item review (F4, RF07)."""

from collections.abc import Sequence

from app.models import Item, ItemStatus
from app.schemas.items import ItemUpdate
from app.services.errors import NotFoundError, RuleViolationError
from app.services.stores import ConstructProvider, ItemReviewStore, ScaleFinder


class ItemService:
    """Lists the items of a scale and applies the review actions to one item at a time."""

    def __init__(
        self, items: ItemReviewStore, scales: ScaleFinder, constructs: ConstructProvider
    ) -> None:
        self.items = items
        self.scales = scales
        self.constructs = constructs

    def list_items(
        self,
        scale_id: int,
        status: ItemStatus | None = None,
        construct_id: int | None = None,
        batch_id: int | None = None,
    ) -> Sequence[Item]:
        """Return the items of the scale, filtered by construct, batch and status."""
        self.scales.get_scale(scale_id)
        return self.items.list_by_scale(
            scale_id, status, construct_id=construct_id, batch_id=batch_id
        )

    def get_item(self, scale_id: int, item_id: int) -> Item:
        """Return the item if it belongs to the scale, otherwise raise NotFoundError."""
        item = self.items.get(item_id)
        if item is None or item.construct.scale_id != scale_id:
            raise NotFoundError("item_not_found", "Item not found in this scale.")
        return item

    def update_item(self, scale_id: int, item_id: int, data: ItemUpdate) -> Item:
        """Apply the fields sent; each one changes only itself, never the status (F4)."""
        item = self.get_item(scale_id, item_id)
        changes = data.model_fields_set
        if data.text is not None:
            item.text = data.text
        if data.is_reversed is not None:
            item.is_reversed = data.is_reversed
        if data.status is not None:
            item.status = data.status
        if "duplicate_of_id" in changes:
            item.duplicate_of = self._duplicate_target(item, data.duplicate_of_id)
        if data.construct_id is not None:
            # Moving keeps the code and the origin batch; only the current construct changes.
            item.construct = self.constructs.get_construct(scale_id, data.construct_id)
        self.items.commit()
        return item

    def _duplicate_target(self, item: Item, target_id: int | None) -> Item | None:
        if target_id is None:
            return None
        if target_id == item.id:
            raise RuleViolationError(
                "item_duplicate_of_itself", "An item cannot be a duplicate of itself."
            )
        target = self.items.get(target_id)
        if target is None or target.construct.scale_id != item.construct.scale_id:
            raise RuleViolationError(
                "item_duplicate_target_not_found",
                "The original item must be another item of the same scale.",
            )
        # Pointing only to items that are not duplicates themselves keeps the marks free of
        # cycles (A -> B -> A) and leads the user to the real original.
        if target.duplicate_of_id is not None:
            raise RuleViolationError(
                "item_duplicate_of_duplicate",
                f"Item {target.code} is itself a duplicate; mark this one as a duplicate of "
                f"{target.duplicate_of_code} instead.",
            )
        return target
