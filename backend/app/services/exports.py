"""Use case of exporting the items of a scale (F6, RF10, RNF02)."""

import re
import unicodedata
from dataclasses import dataclass
from enum import StrEnum

from app.exporters import build_item_table
from app.models import ItemStatus
from app.services.errors import RuleViolationError
from app.services.stores import ExporterProvider, ItemReviewStore, ScaleFinder


class ExportScope(StrEnum):
    """Which items go into the file (Tarefa 8, step 2)."""

    APPROVED = "approved"
    ALL = "all"


@dataclass(frozen=True)
class ExportFile:
    """A file ready to be downloaded."""

    filename: str
    media_type: str
    content: bytes


class ExportService:
    """Writes the items of a scale to a file in the chosen format."""

    def __init__(
        self, items: ItemReviewStore, scales: ScaleFinder, exporters: ExporterProvider
    ) -> None:
        self.items = items
        self.scales = scales
        self.exporters = exporters

    def export(self, scale_id: int, file_format: str, scope: ExportScope) -> ExportFile:
        """Return the file with the scale's items.

        Steps:
            1. Load the scale.
            2. Find the exporter of the format; refuse unknown formats.
            3. Select the items: only approved ones, or all of them.
            4. Build the table; exporting every item adds the status column. With no
               approved item, the file has only the header (Tarefa 8).
            5. Write the file and name it after the scale and the scope.
        """
        # 1.
        scale = self.scales.get_scale(scale_id)
        # 2.
        exporter = self.exporters.get(file_format)
        if exporter is None:
            raise RuleViolationError(
                "export_unknown_format", f"Unknown export format: {file_format}."
            )
        # 3.
        status = ItemStatus.APPROVED if scope is ExportScope.APPROVED else None
        items = self.items.list_by_scale(scale_id, status)
        # 4.
        table = build_item_table(items, include_status=scope is ExportScope.ALL)
        # 5.
        filename = f"{_slug(scale.name)}-{scope.value}-items.{exporter.extension}"
        return ExportFile(filename, exporter.media_type, exporter.write(table))


def _slug(name: str) -> str:
    # ASCII only, so the name works in the Content-Disposition header on every browser.
    ascii_name = unicodedata.normalize("NFKD", name).encode("ascii", "ignore").decode()
    return re.sub(r"[^a-z0-9]+", "-", ascii_name.lower()).strip("-") or "scale"
