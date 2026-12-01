import pytest
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.repositories import ConstructRepository
from tests.factories import make_construct, make_scale


def test_given_acronym_used_in_scale_when_adding_same_acronym_then_database_rejects_it(
    session: Session,
) -> None:
    # Given
    scale = make_scale(session)
    make_construct(session, scale, acronym="AE")

    # When / Then
    with pytest.raises(IntegrityError):
        make_construct(session, scale, name="Outro construto", acronym="AE")


def test_given_two_scales_when_both_use_same_acronym_then_each_scale_finds_its_own(
    session: Session,
) -> None:
    # Given
    first_scale, second_scale = make_scale(session), make_scale(session, name="Outra")
    first = make_construct(session, first_scale, acronym="AE")
    second = make_construct(session, second_scale, acronym="AE")
    repository = ConstructRepository(session)

    # When
    found_in_first = repository.get_by_acronym(first_scale.id, "AE")
    found_in_second = repository.get_by_acronym(second_scale.id, "AE")

    # Then
    assert found_in_first is first
    assert found_in_second is second


@pytest.mark.parametrize("definition", [None, "", "   "])
def test_given_construct_without_definition_when_checking_then_it_does_not_accept_batches(
    session: Session, definition: str | None
) -> None:
    # Given
    construct = make_construct(session, make_scale(session), definition=definition)

    # When
    accepts = construct.accepts_batches

    # Then
    assert accepts is False
