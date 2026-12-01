import io

import pytest
from fastapi.testclient import TestClient
from openpyxl import load_workbook
from sqlalchemy.orm import Session

from app.models import ItemStatus
from tests.factories import make_batch, make_construct, make_item, make_scale


@pytest.fixture
def export_url(session: Session) -> str:
    # The session fixture and the app share the same in-memory database.
    scale = make_scale(session, name="Escala Teste")
    batch = make_batch(session, make_construct(session, scale, acronym="AE"))
    make_item(session, batch, status=ItemStatus.APPROVED)
    make_item(session, batch)
    session.commit()
    return f"/api/scales/{scale.id}/export"


def test_given_scale_when_downloading_default_export_then_xlsx_with_approved_items(
    client: TestClient, export_url: str
) -> None:
    # Given: one approved and one pending item

    # When
    response = client.get(export_url)

    # Then
    assert response.status_code == 200
    assert response.headers["content-type"].endswith("spreadsheetml.sheet")
    assert response.headers["content-disposition"] == (
        'attachment; filename="escala-teste-approved-items.xlsx"'
    )
    sheet = load_workbook(io.BytesIO(response.content)).active
    assert sheet is not None
    assert sheet.max_row == 2


def test_given_scale_when_downloading_all_as_csv_then_csv_with_status_column(
    client: TestClient, export_url: str
) -> None:
    # Given: one approved and one pending item

    # When
    response = client.get(export_url, params={"format": "csv", "scope": "all"})

    # Then
    assert response.headers["content-type"].startswith("text/csv")
    lines = response.content.decode("utf-8-sig").splitlines()
    assert lines[0].endswith(",status")
    assert len(lines) == 3


@pytest.mark.parametrize(
    ("params", "expected_code"),
    [({"format": "pdf"}, "export_unknown_format"), ({"scope": "some"}, None)],
)
def test_given_invalid_option_when_downloading_then_422(
    client: TestClient, export_url: str, params: dict[str, str], expected_code: str | None
) -> None:
    # Given: an unknown format or scope

    # When
    response = client.get(export_url, params=params)

    # Then
    assert response.status_code == 422
    if expected_code:
        assert response.json()["code"] == expected_code
