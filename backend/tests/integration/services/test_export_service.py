import csv
import io

import pytest
from sqlalchemy.orm import Session

from app.core.crypto import SecretCipher
from app.exporters import ExporterRegistry
from app.models import Construct, ItemStatus
from app.repositories import ItemRepository, ScaleRepository
from app.services.errors import NotFoundError, RuleViolationError
from app.services.exports import ExportScope, ExportService
from app.services.scales import ScaleService
from tests.factories import make_batch, make_connector, make_construct, make_item, make_scale


@pytest.fixture
def service(session: Session) -> ExportService:
    return ExportService(
        ItemRepository(session), ScaleService(ScaleRepository(session)), ExporterRegistry()
    )


@pytest.fixture
def construct(session: Session) -> Construct:
    scale = make_scale(session, name="Escala de Autoeficácia Docente")
    return make_construct(session, scale, name="Autoeficácia", acronym="AE")


def csv_rows(content: bytes) -> list[dict[str, str]]:
    return list(csv.DictReader(io.StringIO(content.decode("utf-8-sig"))))


def test_given_mixed_items_when_exporting_approved_then_only_approved_without_status_column(
    session: Session, service: ExportService, construct: Construct
) -> None:
    # Given
    batch = make_batch(session, construct, response_format={"type": "likert", "points": 7})
    make_item(session, batch, text="Sinto-me capaz.", status=ItemStatus.APPROVED, is_reversed=True)
    make_item(session, batch, status=ItemStatus.PENDING)
    make_item(session, batch, status=ItemStatus.DISCARDED)

    # When
    exported = service.export(construct.scale_id, "csv", ExportScope.APPROVED)

    # Then
    assert csv_rows(exported.content) == [
        {
            "code": "AE01",
            "construct": "Autoeficácia",
            "text": "Sinto-me capaz.",
            "reversed": "yes",
            "response_format": "Likert agreement (7 points)",
            "source_batch": str(batch.id),
        }
    ]


def test_given_mixed_items_when_exporting_all_then_every_item_comes_with_its_status(
    session: Session, service: ExportService, construct: Construct
) -> None:
    # Given
    batch = make_batch(session, construct)
    for status in (ItemStatus.APPROVED, ItemStatus.PENDING, ItemStatus.DISCARDED):
        make_item(session, batch, status=status)

    # When
    exported = service.export(construct.scale_id, "csv", ExportScope.ALL)

    # Then
    rows = csv_rows(exported.content)
    assert [row["status"] for row in rows] == ["approved", "pending", "discarded"]
    assert rows[0]["response_format"] == "None (neutral statements)"


def test_given_edited_and_moved_item_when_exporting_then_current_text_and_construct_are_used(
    session: Session, service: ExportService, construct: Construct
) -> None:
    # Given: AE01 was edited and moved to another construct, keeping its code
    other = make_construct(session, construct.scale, name="Motivação", acronym="MO")
    item = make_item(session, make_batch(session, construct), status=ItemStatus.APPROVED)
    item.text = "Texto revisado."
    item.construct_id = other.id
    session.commit()
    session.expire_all()

    # When
    rows = csv_rows(service.export(construct.scale_id, "csv", ExportScope.APPROVED).content)

    # Then
    assert (rows[0]["code"], rows[0]["construct"], rows[0]["text"]) == (
        "AE01",
        "Motivação",
        "Texto revisado.",
    )


def test_given_connector_with_key_when_exporting_then_no_key_prompt_or_address_in_file(
    session: Session, service: ExportService, construct: Construct, secret_key: str
) -> None:
    # Given: RNF02, the batch's connector holds an encrypted key and an address
    encrypted = SecretCipher(secret_key).encrypt("sk-very-secret")
    connector = make_connector(
        session, base_url="https://api.example.com/v1", encrypted_api_key=encrypted
    )
    batch = make_batch(session, construct, connector, prompt="SECRET PROMPT TEXT")
    make_item(session, batch, status=ItemStatus.APPROVED)

    # When
    contents = [
        service.export(construct.scale_id, file_format, ExportScope.ALL).content
        for file_format in ("csv", "xlsx")
    ]

    # Then
    for content in contents:
        for secret in (b"sk-very-secret", encrypted.encode(), b"api.example.com", b"SECRET PROMPT"):
            assert secret not in content


def test_given_no_approved_items_when_exporting_approved_then_file_has_only_header(
    service: ExportService, construct: Construct
) -> None:
    # Given: Tarefa 8, nothing approved yet

    # When
    exported = service.export(construct.scale_id, "csv", ExportScope.APPROVED)

    # Then
    assert exported.content.decode("utf-8-sig").strip() == (
        "code,construct,text,reversed,response_format,source_batch"
    )


def test_given_scale_name_with_accents_when_exporting_then_filename_is_ascii_slug(
    service: ExportService, construct: Construct
) -> None:
    # Given: the scale is named "Escala de Autoeficácia Docente"

    # When
    exported = service.export(construct.scale_id, "xlsx", ExportScope.ALL)

    # Then
    assert exported.filename == "escala-de-autoeficacia-docente-all-items.xlsx"
    assert exported.media_type.endswith("spreadsheetml.sheet")


def test_given_unknown_format_when_exporting_then_rule_violation(
    service: ExportService, construct: Construct
) -> None:
    # Given
    file_format = "pdf"

    # When / Then
    with pytest.raises(RuleViolationError) as raised:
        service.export(construct.scale_id, file_format, ExportScope.ALL)
    assert raised.value.code == "export_unknown_format"


def test_given_missing_scale_when_exporting_then_not_found(service: ExportService) -> None:
    # Given: no scale stored

    # When / Then
    with pytest.raises(NotFoundError):
        service.export(999, "csv", ExportScope.ALL)
