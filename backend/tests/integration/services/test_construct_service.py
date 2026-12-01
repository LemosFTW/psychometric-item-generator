import pytest
from sqlalchemy.orm import Session

from app.repositories import ConstructRepository, ScaleRepository
from app.schemas.constructs import ConstructInput
from app.services.constructs import ConstructService
from app.services.errors import ConflictError, NotFoundError, RuleViolationError
from app.services.scales import ScaleService
from tests.factories import make_batch, make_construct, make_scale


@pytest.fixture
def service(session: Session) -> ConstructService:
    return ConstructService(ConstructRepository(session), ScaleService(ScaleRepository(session)))


def construct_input(**overrides: object) -> ConstructInput:
    values: dict[str, object] = {
        "name": "Autoeficácia",
        "acronym": "AE",
        "definition": "Crença na própria capacidade.",
    }
    return ConstructInput.model_validate(values | overrides)


def test_given_scale_when_creating_construct_then_it_is_stored_in_that_scale(
    session: Session, service: ConstructService
) -> None:
    # Given
    scale = make_scale(session)

    # When
    construct = service.create_construct(scale.id, construct_input())

    # Then
    assert construct.id is not None
    assert [stored.id for stored in service.list_constructs(scale.id)] == [construct.id]


def test_given_acronym_used_in_scale_when_creating_construct_then_conflict_is_raised(
    session: Session, service: ConstructService
) -> None:
    # Given
    scale = make_scale(session)
    make_construct(session, scale, acronym="AE")

    # When / Then
    with pytest.raises(ConflictError, match="acronym AE"):
        service.create_construct(scale.id, construct_input(acronym="ae"))


def test_given_acronym_used_in_other_scale_when_creating_construct_then_it_is_accepted(
    session: Session, service: ConstructService
) -> None:
    # Given
    make_construct(session, make_scale(session), acronym="AE")
    scale = make_scale(session)

    # When
    construct = service.create_construct(scale.id, construct_input(acronym="AE"))

    # Then
    assert construct.scale_id == scale.id


def test_given_missing_scale_when_creating_construct_then_not_found_is_raised(
    service: ConstructService,
) -> None:
    # Given: no scale stored

    # When / Then
    with pytest.raises(NotFoundError, match="Scale not found"):
        service.create_construct(999, construct_input())


def test_given_construct_of_other_scale_when_getting_it_then_not_found_is_raised(
    session: Session, service: ConstructService
) -> None:
    # Given
    construct = make_construct(session, make_scale(session))
    other_scale = make_scale(session)

    # When / Then
    with pytest.raises(NotFoundError, match="Construct not found"):
        service.get_construct(other_scale.id, construct.id)


def test_given_construct_without_batches_when_changing_acronym_then_new_acronym_is_saved(
    session: Session, service: ConstructService
) -> None:
    # Given
    construct = make_construct(session, make_scale(session), acronym="AE")

    # When
    updated = service.update_construct(
        construct.scale_id, construct.id, construct_input(acronym="AUT")
    )

    # Then
    assert updated.acronym == "AUT"


def test_given_construct_with_batches_when_changing_acronym_then_conflict_is_raised(
    session: Session, service: ConstructService
) -> None:
    # Given
    construct = make_construct(session, make_scale(session), acronym="AE")
    make_batch(session, construct)

    # When / Then
    with pytest.raises(ConflictError, match="item codes"):
        service.update_construct(construct.scale_id, construct.id, construct_input(acronym="AUT"))


def test_given_construct_with_batches_when_editing_other_fields_then_changes_are_saved(
    session: Session, service: ConstructService
) -> None:
    # Given
    construct = make_construct(session, make_scale(session), acronym="AE")
    make_batch(session, construct)

    # When
    updated = service.update_construct(
        construct.scale_id, construct.id, construct_input(definition="Nova definição.")
    )

    # Then
    assert updated.definition == "Nova definição."


def test_given_acronym_of_sibling_when_changing_acronym_then_conflict_is_raised(
    session: Session, service: ConstructService
) -> None:
    # Given
    scale = make_scale(session)
    make_construct(session, scale, acronym="AE")
    construct = make_construct(session, scale, acronym="AN")

    # When / Then
    with pytest.raises(ConflictError):
        service.update_construct(scale.id, construct.id, construct_input(acronym="AE"))


def test_given_construct_without_definition_when_preparing_generation_then_rule_is_violated(
    session: Session, service: ConstructService
) -> None:
    # Given
    construct = make_construct(session, make_scale(session), definition=None)

    # When / Then
    with pytest.raises(RuleViolationError, match="no definition"):
        service.get_construct_for_generation(construct.scale_id, construct.id)


def test_given_construct_with_definition_when_preparing_generation_then_it_is_returned(
    session: Session, service: ConstructService
) -> None:
    # Given
    construct = make_construct(session, make_scale(session))

    # When
    ready = service.get_construct_for_generation(construct.scale_id, construct.id)

    # Then
    assert ready.id == construct.id


def test_given_construct_when_deleting_it_then_scale_no_longer_lists_it(
    session: Session, service: ConstructService
) -> None:
    # Given
    construct = make_construct(session, make_scale(session))

    # When
    service.delete_construct(construct.scale_id, construct.id)

    # Then
    assert service.list_constructs(construct.scale_id) == []
