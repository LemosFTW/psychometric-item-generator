"""Turns items into the table that is exported (RF10)."""

from collections.abc import Sequence

from app.exporters.base import Cell, ExportTable
from app.models import Item
from app.response_formats import resolve_response_format

COLUMNS = ("code", "construct", "text", "reversed", "response_format", "source_batch")
STATUS_COLUMN = "status"


def build_item_table(items: Sequence[Item], include_status: bool) -> ExportTable:
    """Build one row per item with the columns of RF10, plus the status when asked.

    Only review data goes in: no API key, connector address or prompt (RNF02).

    Steps:
        1. Choose the header: the RF10 columns, plus "status" when exporting every item.
        2. For each item, take:
            2.1. the code it got when generated;
            2.2. the construct it belongs to now (it may have been moved);
            2.3. the current text (edits included);
            2.4. "yes"/"no" for reversed;
            2.5. the response format of its origin batch, as a readable label;
            2.6. the id of the origin batch;
            2.7. the status, when asked.
    """
    # 1.
    header = COLUMNS + ((STATUS_COLUMN,) if include_status else ())
    # 2.
    rows = [_row(item, include_status) for item in items]
    return ExportTable(header=header, rows=rows)


def _row(item: Item, include_status: bool) -> tuple[Cell, ...]:
    row: tuple[Cell, ...] = (
        item.code,  # 2.1.
        item.construct.name,  # 2.2.
        item.text,  # 2.3.
        "yes" if item.is_reversed else "no",  # 2.4.
        resolve_response_format(item.batch.response_format).label(),  # 2.5.
        item.batch_id,  # 2.6.
    )
    # 2.7.
    return (*row, item.status.value) if include_status else row
