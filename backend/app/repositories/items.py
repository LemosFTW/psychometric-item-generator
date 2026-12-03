"""Data access for items."""

from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import selectinload

from app.models import Construct, Item, ItemStatus
from app.repositories.base import Repository


class ItemRepository(Repository[Item]):
    """Items, filtered the ways the review and export screens need (RF07, RF10)."""

    model = Item

    def list_by_scale(
        self,
        scale_id: int,
        status: ItemStatus | None = None,
        *,
        construct_id: int | None = None,
        batch_id: int | None = None,
    ) -> Sequence[Item]:
        """Return the items of a scale, grouped by construct; each filter is optional.

        The original of a duplicate comes in the same round trip, since the list shows its
        code for every duplicate.
        """
        query = select(Item).join(Construct, Item.construct_id == Construct.id)
        query = query.options(selectinload(Item.duplicate_of))
        query = query.where(Construct.scale_id == scale_id)
        if status is not None:
            query = query.where(Item.status == status)
        if construct_id is not None:
            query = query.where(Item.construct_id == construct_id)
        if batch_id is not None:
            query = query.where(Item.batch_id == batch_id)
        return self.session.scalars(query.order_by(Construct.id, Item.id)).all()

    def codes_in_scale(self, scale_id: int) -> set[str]:
        """Return every item code used in the scale, wherever the item is now (RF08)."""
        query = select(Item.code).join(Construct, Item.construct_id == Construct.id)
        return set(self.session.scalars(query.where(Construct.scale_id == scale_id)).all())
