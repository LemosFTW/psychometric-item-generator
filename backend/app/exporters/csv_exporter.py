"""CSV export, for R, Python and form tools (Tarefa 8)."""

import csv
import io

from app.exporters.base import Cell, Exporter, ExportTable

# Spreadsheets run a cell that starts with one of these as a formula. Item texts come from
# a model, so such cells get a leading apostrophe (OWASP recommendation for CSV injection).
_FORMULA_START = ("=", "+", "-", "@", "\t", "\r")


class CsvExporter(Exporter):
    """Comma-separated values in UTF-8 with a byte order mark, so spreadsheets show accents."""

    format_name = "csv"
    media_type = "text/csv"
    extension = "csv"

    def write(self, table: ExportTable) -> bytes:
        """Return the table as CSV bytes."""
        buffer = io.StringIO()
        writer = csv.writer(buffer)
        writer.writerow(table.header)
        writer.writerows([_neutralize(cell) for cell in row] for row in table.rows)
        return buffer.getvalue().encode("utf-8-sig")


def _neutralize(cell: Cell) -> Cell:
    if isinstance(cell, str) and cell.startswith(_FORMULA_START):
        return f"'{cell}"
    return cell
