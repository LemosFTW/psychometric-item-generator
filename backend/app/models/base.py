"""Column helpers shared by the ORM models."""

from datetime import UTC, datetime
from enum import StrEnum

from sqlalchemy import DateTime, Enum


def utc_now() -> datetime:
    """Current time in UTC, used as the default of every timestamp column."""
    return datetime.now(UTC)


Timestamp = DateTime(timezone=True)


def string_enum(enum_class: type[StrEnum]) -> Enum:
    """Store an enum as its string value, with a CHECK constraint instead of a native type."""
    return Enum(
        enum_class,
        native_enum=False,
        values_callable=lambda members: [member.value for member in members],
        length=32,
        name=enum_class.__name__.lower(),
    )
