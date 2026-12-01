"""Scale: the instrument being built; groups the constructs it measures."""

from datetime import datetime
from typing import TYPE_CHECKING

from sqlalchemy import String, Text
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.database import Base
from app.models.base import Timestamp, utc_now

if TYPE_CHECKING:
    from app.models.construct import Construct


class Scale(Base):
    """A psychometric scale under construction (RF01)."""

    __tablename__ = "scales"

    id: Mapped[int] = mapped_column(primary_key=True)
    name: Mapped[str] = mapped_column(String(200))
    description: Mapped[str | None] = mapped_column(Text)
    objective: Mapped[str | None] = mapped_column(Text)
    item_language: Mapped[str] = mapped_column(String(50))
    created_at: Mapped[datetime] = mapped_column(Timestamp, default=utc_now)

    constructs: Mapped[list["Construct"]] = relationship(
        back_populates="scale",
        cascade="all, delete-orphan",
        passive_deletes=True,
        order_by="Construct.id",
    )
