import pytest
from sqlalchemy.orm import Session

from app.repositories import ScaleRepository
from app.schemas.scales import ScaleInput
from app.services.errors import NotFoundError
from app.services.scales import ScaleService
from tests.factories import make_scale


@pytest.fixture
def service(session: Session) -> ScaleService:
    return ScaleService(ScaleRepository(session))


def test_given_scale_data_when_creating_scale_then_it_is_listed(service: ScaleService) -> None:
    # Given
    data = ScaleInput(name="Escala de exemplo", item_language="pt-BR")

    # When
    scale = service.create_scale(data)

    # Then
    assert [stored.id for stored in service.list_scales()] == [scale.id]
    assert scale.created_at is not None


def test_given_stored_scale_when_updating_it_then_every_field_is_replaced(
    session: Session, service: ScaleService
) -> None:
    # Given
    scale = make_scale(session, description="Antiga")
    data = ScaleInput(name="Novo nome", objective="Medir algo", item_language="en")

    # When
    updated = service.update_scale(scale.id, data)

    # Then
    assert (updated.name, updated.description, updated.objective, updated.item_language) == (
        "Novo nome",
        None,
        "Medir algo",
        "en",
    )


def test_given_missing_scale_when_getting_it_then_not_found_is_raised(
    service: ScaleService,
) -> None:
    # Given: no scale stored

    # When / Then
    with pytest.raises(NotFoundError, match="Scale not found"):
        service.get_scale(999)


def test_given_missing_scale_when_updating_it_then_not_found_is_raised(
    service: ScaleService,
) -> None:
    # Given
    data = ScaleInput(name="Escala", item_language="pt-BR")

    # When / Then
    with pytest.raises(NotFoundError, match="Scale not found"):
        service.update_scale(999, data)


def test_given_stored_scale_when_deleting_it_then_it_is_no_longer_listed(
    session: Session, service: ScaleService
) -> None:
    # Given
    scale = make_scale(session)

    # When
    service.delete_scale(scale.id)

    # Then
    assert service.list_scales() == []
