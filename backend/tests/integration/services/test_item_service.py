from dataclasses import dataclass

import pytest
from sqlalchemy.orm import Session

from app.models import Batch, Construct, Item, ItemStatus
from app.repositories import ConstructRepository, ItemRepository, ScaleRepository
from app.schemas.items import ItemUpdate
from app.services.constructs import ConstructService
from app.services.errors import NotFoundError, RuleViolationError
from app.services.items import ItemService
from app.services.scales import ScaleService
from tests.factories import make_batch, make_construct, make_item, make_scale


@pytest.fixture
def service(session: Session) -> ItemService:
    scales = ScaleService(ScaleRepository(session))
    return ItemService(
        ItemRepository(session), scales, ConstructService(ConstructRepository(session), scales)
    )


@dataclass
class Bank:
    """A scale with two constructs, a batch in each and a few items."""

    self_efficacy: Construct
    motivation: Construct
    first_batch: Batch
    second_batch: Batch
    approved: Item
    pending: Item
    discarded: Item
    other_construct_item: Item


@pytest.fixture
def bank(session: Session) -> Bank:
    scale = make_scale(session)
    self_efficacy = make_construct(session, scale, acronym="AE")
    motivation = make_construct(session, scale, name="Motivação", acronym="MO")
    first_batch = make_batch(session, self_efficacy)
    second_batch = make_batch(session, motivation)
    return Bank(
        self_efficacy=self_efficacy,
        motivation=motivation,
        first_batch=first_batch,
        second_batch=second_batch,
        approved=make_item(session, first_batch, status=ItemStatus.APPROVED),
        pending=make_item(session, first_batch),
        discarded=make_item(session, first_batch, status=ItemStatus.DISCARDED),
        other_construct_item=make_item(session, second_batch),
    )


def update(service: ItemService, item: Item, **fields: object) -> Item:
    return service.update_item(item.construct.scale_id, item.id, ItemUpdate.model_validate(fields))


def test_given_items_of_scale_when_filtering_then_each_filter_narrows_the_list(
    service: ItemService, bank: Bank
) -> None:
    # Given
    scale_id = bank.self_efficacy.scale_id

    # When
    everything = service.list_items(scale_id)
    by_construct = service.list_items(scale_id, construct_id=bank.motivation.id)
    by_batch = service.list_items(scale_id, batch_id=bank.first_batch.id)
    by_status = service.list_items(scale_id, status=ItemStatus.PENDING)
    combined = service.list_items(scale_id, status=ItemStatus.PENDING, batch_id=bank.first_batch.id)

    # Then
    assert len(everything) == 4
    assert list(by_construct) == [bank.other_construct_item]
    assert list(by_batch) == [bank.approved, bank.pending, bank.discarded]
    assert list(by_status) == [bank.pending, bank.other_construct_item]
    assert list(combined) == [bank.pending]


def test_given_missing_scale_when_listing_items_then_not_found(service: ItemService) -> None:
    # Given: no scale stored

    # When / Then
    with pytest.raises(NotFoundError) as raised:
        service.list_items(999)
    assert raised.value.code == "scale_not_found"


@pytest.mark.parametrize(
    ("start", "target"),
    [
        (ItemStatus.PENDING, ItemStatus.APPROVED),
        (ItemStatus.PENDING, ItemStatus.DISCARDED),
        (ItemStatus.APPROVED, ItemStatus.PENDING),
        (ItemStatus.DISCARDED, ItemStatus.PENDING),
        (ItemStatus.DISCARDED, ItemStatus.APPROVED),
    ],
)
def test_given_item_with_a_status_when_deciding_again_then_new_status_is_kept(
    session: Session, service: ItemService, bank: Bank, start: ItemStatus, target: ItemStatus
) -> None:
    # Given: decisions can be undone (F4)
    item = make_item(session, bank.first_batch, status=start)

    # When
    updated = update(service, item, status=target)

    # Then
    assert updated.status is target


def test_given_approved_item_when_editing_text_then_original_is_kept_and_status_unchanged(
    service: ItemService, bank: Bank
) -> None:
    # Given
    original = bank.approved.text

    # When
    updated = update(service, bank.approved, text="Texto revisado pelo pesquisador.")

    # Then
    assert updated.text == "Texto revisado pelo pesquisador."
    assert updated.original_text == original
    assert updated.is_edited is True
    assert updated.status is ItemStatus.APPROVED


def test_given_approved_item_when_toggling_reversed_then_status_unchanged(
    service: ItemService, bank: Bank
) -> None:
    # Given
    assert bank.approved.is_reversed is False

    # When
    updated = update(service, bank.approved, is_reversed=True)

    # Then
    assert updated.is_reversed is True
    assert updated.status is ItemStatus.APPROVED


def test_given_approved_item_when_marking_as_duplicate_then_mark_set_and_status_unchanged(
    service: ItemService, bank: Bank
) -> None:
    # Given
    original = bank.other_construct_item

    # When
    updated = update(service, bank.approved, duplicate_of_id=original.id)

    # Then
    assert updated.duplicate_of_id == original.id
    assert updated.duplicate_of_code == original.code
    assert updated.status is ItemStatus.APPROVED


def test_given_duplicate_item_when_sending_null_then_mark_is_cleared(
    service: ItemService, bank: Bank
) -> None:
    # Given
    update(service, bank.pending, duplicate_of_id=bank.approved.id)

    # When
    updated = update(service, bank.pending, duplicate_of_id=None)

    # Then
    assert updated.duplicate_of_id is None


def test_given_item_when_marking_as_duplicate_of_itself_then_rule_violation(
    service: ItemService, bank: Bank
) -> None:
    # Given
    item = bank.pending

    # When / Then
    with pytest.raises(RuleViolationError) as raised:
        update(service, item, duplicate_of_id=item.id)
    assert raised.value.code == "item_duplicate_of_itself"


def test_given_original_that_is_a_duplicate_when_marking_then_user_is_sent_to_the_real_one(
    service: ItemService, bank: Bank
) -> None:
    # Given: pending is a duplicate of approved; approved -> pending would be a cycle
    update(service, bank.pending, duplicate_of_id=bank.approved.id)

    # When / Then
    with pytest.raises(RuleViolationError, match=bank.approved.code) as raised:
        update(service, bank.discarded, duplicate_of_id=bank.pending.id)
    assert raised.value.code == "item_duplicate_of_duplicate"


def test_given_item_of_other_scale_when_marking_as_duplicate_then_rule_violation(
    session: Session, service: ItemService, bank: Bank
) -> None:
    # Given
    foreign = make_item(session, make_batch(session, make_construct(session, make_scale(session))))

    # When / Then
    with pytest.raises(RuleViolationError) as raised:
        update(service, bank.pending, duplicate_of_id=foreign.id)
    assert raised.value.code == "item_duplicate_target_not_found"


def test_given_approved_item_when_moving_to_other_construct_then_code_batch_status_are_kept(
    service: ItemService, bank: Bank
) -> None:
    # Given
    item = bank.approved
    code, batch_id = item.code, item.batch_id

    # When
    updated = update(service, item, construct_id=bank.motivation.id)

    # Then
    assert updated.construct_id == bank.motivation.id
    assert (updated.code, updated.batch_id) == (code, batch_id)
    assert updated.status is ItemStatus.APPROVED
    by_construct = service.list_items(bank.motivation.scale_id, construct_id=bank.motivation.id)
    assert item in by_construct


def test_given_construct_of_other_scale_when_moving_item_then_not_found(
    session: Session, service: ItemService, bank: Bank
) -> None:
    # Given
    foreign_construct = make_construct(session, make_scale(session))

    # When / Then
    with pytest.raises(NotFoundError) as raised:
        update(service, bank.pending, construct_id=foreign_construct.id)
    assert raised.value.code == "construct_not_found"
    assert bank.pending.construct_id == bank.self_efficacy.id


def test_given_item_of_other_scale_when_getting_it_then_not_found(
    session: Session, service: ItemService, bank: Bank
) -> None:
    # Given
    other_scale = make_scale(session)

    # When / Then
    with pytest.raises(NotFoundError) as raised:
        service.get_item(other_scale.id, bank.pending.id)
    assert raised.value.code == "item_not_found"
