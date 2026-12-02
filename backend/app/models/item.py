"""Item: one candidate statement of the scale, under review."""

from datetime import datetime
from typing import TYPE_CHECKING, Any

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import Timestamp, string_enum, utc_now
from app.models.enums import ItemStatus

if TYPE_CHECKING:
    from app.models.batch import Batch
    from app.models.construct import Construct


class Item(Base):
    """A generated item (RF07, RF08).

    `construct_id` is the construct the item belongs to now. It starts equal to the batch's
    construct and changes when the user moves the item, while `batch_id` keeps its origin.
    """

    __tablename__ = "items"

    id: Mapped[int] = mapped_column(primary_key=True)
    code: Mapped[str] = mapped_column(String(40), index=True)
    batch_id: Mapped[int] = mapped_column(ForeignKey("batches.id", ondelete="CASCADE"), index=True)
    construct_id: Mapped[int] = mapped_column(
        ForeignKey("constructs.id", ondelete="CASCADE"), index=True
    )
    original_text: Mapped[str] = mapped_column(Text)
    text: Mapped[str] = mapped_column(Text)
    is_reversed: Mapped[bool] = mapped_column(default=False)
    status: Mapped[ItemStatus] = mapped_column(string_enum(ItemStatus), default=ItemStatus.PENDING)
    duplicate_of_id: Mapped[int | None] = mapped_column(ForeignKey("items.id", ondelete="SET NULL"))
    updated_at: Mapped[datetime] = mapped_column(Timestamp, default=utc_now, onupdate=utc_now)

    batch: Mapped["Batch"] = relationship(back_populates="items", foreign_keys=[batch_id])
    construct: Mapped["Construct"] = relationship(foreign_keys=[construct_id])
    duplicate_of: Mapped["Item | None"] = relationship(remote_side=[id])

    @property
    def is_edited(self) -> bool:
        """Whether the researcher changed the text the model generated."""
        return self.text != self.original_text

    @property
    def duplicate_of_code(self) -> str | None:
        """Code of the item this one repeats, shown next to the duplicate mark."""
        return self.duplicate_of.code if self.duplicate_of else None

    @property
    def response_format(self) -> dict[str, Any] | None:
        """Response format the item was written for: the one of its origin batch."""
        return self.batch.response_format
