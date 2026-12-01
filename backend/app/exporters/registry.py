"""Registry of file formats: the only place that lists the exporters.

Adding a format means writing an `Exporter` subclass and adding it to `EXPORTER_CLASSES`.
"""

from collections.abc import Iterable, Sequence

from app.exporters.base import Exporter
from app.exporters.csv_exporter import CsvExporter
from app.exporters.xlsx_exporter import XlsxExporter

EXPORTER_CLASSES: tuple[type[Exporter], ...] = (XlsxExporter, CsvExporter)


class ExporterRegistry:
    """Maps each format name (such as "xlsx") to its exporter."""

    def __init__(self, classes: Iterable[type[Exporter]] = EXPORTER_CLASSES) -> None:
        """Register `classes`."""
        self._exporters = {cls.format_name: cls() for cls in classes}

    def formats(self) -> Sequence[str]:
        """Names of the available formats, in registration order."""
        return list(self._exporters)

    def get(self, format_name: str) -> Exporter | None:
        """Return the exporter of a format, or None if there is none."""
        return self._exporters.get(format_name)
