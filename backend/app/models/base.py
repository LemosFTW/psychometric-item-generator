"""Column helpers shared by the ORM models."""

from datetime import UTC, datetime
from enum import StrEnum
from typing import Any

from sqlalchemy import DateTime, Dialect, Enum, TypeDecorator


def utc_now() -> datetime:
    """Current time in UTC, used as the default of every timestamp column."""
    return datetime.now(UTC)


class UTCDateTime(TypeDecorator[datetime]):
    """Timestamp that always comes back from the database as an aware UTC datetime.

    SQLite has no time zone type and returns naive values, so the same row would be
    serialized with and without "Z" depending on whether it was just created or reloaded.
    """

    impl = DateTime(timezone=True)
    cache_ok = True

    def process_bind_param(self, value: datetime | None, dialect: Dialect) -> datetime | None:
        """Store every timestamp in UTC; naive values are taken as already being UTC."""
        if value is None:
            return None
        if value.tzinfo is None:
            return value.replace(tzinfo=UTC)
        return value.astimezone(UTC)

    def process_result_value(self, value: Any, dialect: Dialect) -> datetime | None:
        """Attach UTC to the naive values SQLite returns."""
        if value is None:
            return None
        result: datetime = value
        return result if result.tzinfo else result.replace(tzinfo=UTC)


Timestamp = UTCDateTime()


def string_enum(enum_class: type[StrEnum]) -> Enum:
    """Store an enum as its string value, with a CHECK constraint instead of a native type."""
    return Enum(
        enum_class,
        native_enum=False,
        values_callable=lambda members: [member.value for member in members],
        length=32,
        name=enum_class.__name__.lower(),
    )
