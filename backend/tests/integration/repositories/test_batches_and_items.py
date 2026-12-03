from datetime import UTC, datetime, timedelta

from sqlalchemy.orm import Session

from app.models import ItemStatus
from app.repositories import BatchRepository, ItemRepository
from tests.factories import make_batch, make_construct, make_item, make_scale


def test_given_batches_of_a_construct_when_listing_history_then_newest_comes_first(
    session: Session,
) -> None:
    # Given
    construct = make_construct(session, make_scale(session))
    yesterday = datetime.now(UTC) - timedelta(days=1)
    older = make_batch(session, construct, created_at=yesterday)
    newer = make_batch(session, construct)

    # When
    history = BatchRepository(session).list_by_construct(construct.id)

    # Then
    assert list(history) == [newer, older]


def test_given_item_moved_to_another_construct_when_listing_then_it_keeps_its_origin_batch(
    session: Session,
) -> None:
    # Given
    scale = make_scale(session)
    origin = make_construct(session, scale, acronym="AE")
    target = make_construct(session, scale, name="Motivação", acronym="MO")
    batch = make_batch(session, origin)
    item = make_item(session, batch)

    # When
    item.construct_id = target.id
    session.flush()
    repository = ItemRepository(session)

    # Then
    assert list(repository.list_by_scale(scale.id, construct_id=target.id)) == [item]
    assert list(repository.list_by_scale(scale.id, construct_id=origin.id)) == []
    assert list(repository.list_by_scale(scale.id, batch_id=batch.id)) == [item]
    assert item.code.startswith("AE")


def test_given_items_with_mixed_status_when_listing_scale_approved_then_only_approved_return(
    session: Session,
) -> None:
    # Given
    scale = make_scale(session)
    first_batch = make_batch(session, make_construct(session, scale, acronym="AE"))
    second_batch = make_batch(session, make_construct(session, scale, name="B", acronym="MO"))
    approved_first = make_item(session, first_batch, status=ItemStatus.APPROVED)
    make_item(session, first_batch, status=ItemStatus.DISCARDED)
    make_item(session, second_batch)
    approved_second = make_item(session, second_batch, status=ItemStatus.APPROVED)
    make_item(session, make_batch(session, make_construct(session, make_scale(session))))

    # When
    approved = ItemRepository(session).list_by_scale(scale.id, ItemStatus.APPROVED)

    # Then
    assert list(approved) == [approved_first, approved_second]


def test_given_item_marked_as_duplicate_when_original_is_deleted_then_mark_is_cleared(
    session: Session,
) -> None:
    # Given
    batch = make_batch(session, make_construct(session, make_scale(session)))
    original = make_item(session, batch)
    duplicate = make_item(session, batch, duplicate_of=original)
    session.commit()
    session.expunge_all()

    # When
    repository = ItemRepository(session)
    stored = repository.get(original.id)
    assert stored is not None
    repository.delete(stored)
    repository.commit()

    # Then
    remaining = repository.get(duplicate.id)
    assert remaining is not None
    assert remaining.duplicate_of_id is None
