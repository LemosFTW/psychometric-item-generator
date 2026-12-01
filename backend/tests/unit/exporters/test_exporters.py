import codecs
import csv
import io

import pytest
from openpyxl import load_workbook

from app.exporters import ExporterRegistry, ExportTable
from app.exporters.csv_exporter import CsvExporter
from app.exporters.xlsx_exporter import XlsxExporter

TABLE = ExportTable(
    header=("code", "construct", "text", "reversed", "response_format", "source_batch"),
    rows=[
        ("AE01", "Autoeficácia", "Sinto-me capaz, mesmo sob pressão.", "no", "None", 3),
        ("AE02", "Autoeficácia", '=HYPERLINK("http://x")', "yes", "None", 3),
    ],
)


def read_csv(content: bytes) -> list[list[str]]:
    return list(csv.reader(io.StringIO(content.decode("utf-8-sig"))))


def test_given_table_when_writing_csv_then_utf8_with_bom_and_commas_inside_text_survive() -> None:
    # Given
    exporter = CsvExporter()

    # When
    content = exporter.write(TABLE)

    # Then
    assert content.startswith(codecs.BOM_UTF8)
    rows = read_csv(content)
    assert rows[0] == list(TABLE.header)
    assert rows[1] == [
        "AE01",
        "Autoeficácia",
        "Sinto-me capaz, mesmo sob pressão.",
        "no",
        "None",
        "3",
    ]


@pytest.mark.parametrize("text", ["=1+1", "+cmd", "-2", "@SUM(A1)"])
def test_given_text_that_looks_like_a_formula_when_writing_csv_then_it_is_neutralized(
    text: str,
) -> None:
    # Given
    table = ExportTable(header=("text",), rows=[(text,)])

    # When
    rows = read_csv(CsvExporter().write(table))

    # Then
    assert rows[1] == [f"'{text}"]


def test_given_table_when_writing_xlsx_then_header_is_bold_frozen_and_values_kept() -> None:
    # Given
    exporter = XlsxExporter()

    # When
    sheet = load_workbook(io.BytesIO(exporter.write(TABLE))).active
    assert sheet is not None

    # Then
    rows = list(sheet.iter_rows(values_only=True))
    assert rows[0] == TABLE.header
    assert rows[1] == TABLE.rows[0]
    assert all(cell.font.bold for cell in sheet[1])
    assert sheet.freeze_panes == "A2"


def test_given_text_that_looks_like_a_formula_when_writing_xlsx_then_it_stays_text() -> None:
    # Given: an item text the model happened to start with "="
    exporter = XlsxExporter()

    # When
    sheet = load_workbook(io.BytesIO(exporter.write(TABLE))).active
    assert sheet is not None

    # Then: shown as written, not run as a formula
    cell = sheet["C3"]
    assert cell.value == '=HYPERLINK("http://x")'
    assert cell.data_type == "s"


def test_given_default_registry_when_listing_formats_then_xlsx_and_csv_are_offered() -> None:
    # Given
    registry = ExporterRegistry()

    # When
    formats = registry.formats()

    # Then
    assert formats == ["xlsx", "csv"]
    assert registry.get("pdf") is None
