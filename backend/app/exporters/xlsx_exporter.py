"""XLSX export, to open in a spreadsheet or build the expert panel form (Tarefa 8)."""

import io

from openpyxl import Workbook
from openpyxl.styles import Alignment, Font
from openpyxl.utils import get_column_letter

from app.exporters.base import Exporter, ExportTable

# Column width limits, in characters, so long item texts stay readable.
_MIN_WIDTH, _MAX_WIDTH = 8, 80


class XlsxExporter(Exporter):
    """One sheet with a bold, frozen header row and columns sized to their content."""

    format_name = "xlsx"
    media_type = "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    extension = "xlsx"

    def write(self, table: ExportTable) -> bytes:
        """Return the table as XLSX bytes.

        Steps:
            1. Write the header in bold and freeze it, so it stays visible while scrolling.
            2. Write each row; text cells are forced to be text, so an item that starts
               with "=" is shown as written instead of run as a formula.
            3. Size each column to its longest value, within limits, wrapping long texts.
            4. Save the workbook to bytes.
        """
        workbook = Workbook()
        sheet = workbook.active
        assert sheet is not None  # a new workbook always has one sheet
        sheet.title = "Items"
        # 1.
        sheet.append(table.header)
        for cell in sheet[1]:
            cell.font = Font(bold=True)
        sheet.freeze_panes = "A2"
        # 2.
        for row_number, row in enumerate(table.rows, start=2):
            for column_number, value in enumerate(row, start=1):
                cell = sheet.cell(row=row_number, column=column_number, value=value)
                if isinstance(value, str):
                    # openpyxl stores a string that starts with "=" as a formula otherwise.
                    cell.data_type = "s"
        # 3.
        for index, column in enumerate(sheet.iter_cols(), start=1):
            longest = max(len(str(cell.value or "")) for cell in column)
            sheet.column_dimensions[get_column_letter(index)].width = min(
                max(longest + 2, _MIN_WIDTH), _MAX_WIDTH
            )
            if longest > _MAX_WIDTH:
                for cell in column:
                    cell.alignment = Alignment(wrap_text=True, vertical="top")
        # 4.
        buffer = io.BytesIO()
        workbook.save(buffer)
        return buffer.getvalue()
