"""The interface every file exporter implements (Strategy, F6)."""

from abc import ABC, abstractmethod
from collections.abc import Sequence
from dataclasses import dataclass
from typing import ClassVar

Cell = str | int


@dataclass(frozen=True)
class ExportTable:
    """What goes into the file: a header and one row per item, already as plain values."""

    header: tuple[str, ...]
    rows: Sequence[tuple[Cell, ...]]


class Exporter(ABC):
    """Writes a table as a file. Exporters know nothing about items or the database."""

    format_name: ClassVar[str]
    media_type: ClassVar[str]
    extension: ClassVar[str]

    @abstractmethod
    def write(self, table: ExportTable) -> bytes:
        """Return the bytes of the file."""
