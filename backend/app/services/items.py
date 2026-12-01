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
        """Apply the fields sent; each one changes only itself, never the status (F4).

        Steps:
            1. Load the item within its scale.
            2. Apply each field that was sent:
                2.1. text: replace the current text; the original stays stored;
                2.2. is_reversed: set the flag;
                2.3. status: approve, discard or return to pending (any change is allowed,
                     so decisions can be undone);
                2.4. duplicate_of_id: null clears the mark; otherwise the original must be
                     another item of the same scale that is not a duplicate itself;
                2.5. construct_id: move to another construct of the same scale, keeping the
                     code and the origin batch.
            3. Save.
        """
        # 1.
        item = self.get_item(scale_id, item_id)
        changes = data.model_fields_set
        # 2.1.
        if data.text is not None:
            item.text = data.text
        # 2.2.
        if data.is_reversed is not None:
            item.is_reversed = data.is_reversed
        # 2.3.
        if data.status is not None:
            item.status = data.status
        # 2.4.
        if "duplicate_of_id" in changes:
            item.duplicate_of = self._duplicate_target(item, data.duplicate_of_id)
        # 2.5.
        if data.construct_id is not None:
            item.construct = self.constructs.get_construct(scale_id, data.construct_id)
        # 3.
        self.items.commit()
        return item

    def _duplicate_target(self, item: Item, target_id: int | None) -> Item | None:
        """Return the original an item may be marked as a duplicate of (step 2.4).

        Steps:
            1. No target: the mark is cleared.
            2. Refuse the item itself.
            3. Refuse a target that does not exist or belongs to another scale.
            4. Refuse a target that is itself a duplicate: this keeps the marks free of
               cycles (A -> B -> A) and points the user to the real original.
        """
        # 1.
        if target_id is None:
            return None
        # 2.
        if target_id == item.id:
            raise RuleViolationError(
                "item_duplicate_of_itself", "An item cannot be a duplicate of itself."
            )
        # 3.
        target = self.items.get(target_id)
        if target is None or target.construct.scale_id != item.construct.scale_id:
            raise RuleViolationError(
                "item_duplicate_target_not_found",
                "The original item must be another item of the same scale.",
            )
        # 4.
        if target.duplicate_of_id is not None:
            raise RuleViolationError(
                "item_duplicate_of_duplicate",
                f"Item {target.code} is itself a duplicate; mark this one as a duplicate of "
                f"{target.duplicate_of_code} instead.",
            )
        return target
