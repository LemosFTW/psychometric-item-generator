"""Construct: one dimension the scale measures; items are generated per construct."""

from typing import TYPE_CHECKING

from sqlalchemy import JSON, ForeignKey, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base

if TYPE_CHECKING:
    from app.models.batch import Batch
    from app.models.scale import Scale


class Construct(Base):
    """A construct of a scale, with the definition the prompts are built from (RF02)."""

    __tablename__ = "constructs"
    __table_args__ = (UniqueConstraint("scale_id", "acronym", name="uq_constructs_scale_acronym"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    scale_id: Mapped[int] = mapped_column(ForeignKey("scales.id", ondelete="CASCADE"), index=True)
    name: Mapped[str] = mapped_column(String(200))
    acronym: Mapped[str] = mapped_column(String(20))
    definition: Mapped[str | None] = mapped_column(Text)
    reference_examples: Mapped[list[str]] = mapped_column(JSON, default=list)
    item_referent: Mapped[str | None] = mapped_column(String(200))
    # Last number used in item codes; never decreases, so deleted codes are not reused (RF08).
    last_item_number: Mapped[int] = mapped_column(default=0)

    scale: Mapped["Scale"] = relationship(back_populates="constructs")
    batches: Mapped[list["Batch"]] = relationship(
        back_populates="construct",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Batch.id",
    )

    @property
    def accepts_batches(self) -> bool:
        """A construct without a definition cannot receive batches (F2)."""
        return bool(self.definition and self.definition.strip())
