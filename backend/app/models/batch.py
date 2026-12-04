"""Batch: one generation request, kept with everything needed to reproduce it."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import Timestamp, string_enum, utc_now
from app.models.enums import BatchStatus, ItemStatus

if TYPE_CHECKING:
    from app.models.connector import Connector
    from app.models.construct import Construct
    from app.models.item import Item


class Batch(Base):
    """A generation batch and its full record: parameters, prompt and raw answer (RF09, RNF04)."""

    __tablename__ = "batches"

    id: Mapped[int] = mapped_column(primary_key=True)
    construct_id: Mapped[int] = mapped_column(
        ForeignKey("constructs.id", ondelete="CASCADE"), index=True
    )
    # The connector may be deleted later; the batch keeps the model name on its own.
    connector_id: Mapped[int | None] = mapped_column(
        ForeignKey("connectors.id", ondelete="SET NULL")
    )
    # Copied from the connector when the batch starts, so the history survives later edits
    # or the deletion of the connector (RF09, RNF04).
    connector_name: Mapped[str | None] = mapped_column(String(200))
    model_used: Mapped[str] = mapped_column(String(200))
    temperature: Mapped[float | None]
    requested_count: Mapped[int]
    reversed_ratio: Mapped[float] = mapped_column(default=0.0)
    extra_instructions: Mapped[str | None] = mapped_column(Text)
    prompt: Mapped[str] = mapped_column(Text)
    raw_response: Mapped[str | None] = mapped_column(Text)
    status: Mapped[BatchStatus] = mapped_column(
        string_enum(BatchStatus), default=BatchStatus.RUNNING
    )
    # Stable code of the failure, so the client can explain it in Portuguese.
    error_code: Mapped[str | None] = mapped_column(String(64))
    error_message: Mapped[str | None] = mapped_column(Text)
    warning_message: Mapped[str | None] = mapped_column(Text)
    created_at: Mapped[datetime] = mapped_column(Timestamp, default=utc_now)
    finished_at: Mapped[datetime | None] = mapped_column(Timestamp)

    construct: Mapped["Construct"] = relationship(back_populates="batches")
    connector: Mapped["Connector | None"] = relationship()
    items: Mapped[list["Item"]] = relationship(
        back_populates="batch",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Item.id",
        foreign_keys="Item.batch_id",
    )

    @property
    def item_count(self) -> int:
        """Number of items this batch generated."""
        return len(self.items)

    @property
    def pending_count(self) -> int:
        """Number of its items still waiting for review, wherever they are now."""
        return sum(1 for item in self.items if item.status is ItemStatus.PENDING)
