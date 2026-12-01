from datetime import UTC, datetime, timedelta

import pytest
from sqlalchemy.orm import Session

from app.api.dependencies import build_batch_service
from app.connectors import ConnectorRegistry
from app.core.crypto import SecretCipher
from app.models import Batch, BatchStatus, Construct
from app.services.batches import BatchService
from app.services.errors import NotFoundError, RuleViolationError
from tests.factories import make_batch, make_construct, make_item, make_scale
from tests.fakes import offline_client


@pytest.fixture
def service(session: Session, secret_key: str) -> BatchService:
    # The application's own composition, with an HTTP client that refuses every call.
    registry = ConnectorRegistry(offline_client())
    return build_batch_service(session, SecretCipher(secret_key), registry)


@pytest.fixture
def construct(session: Session) -> Construct:
    return make_construct(session, make_scale(session))


def completed_batch(session: Session, construct: Construct, items: int = 2) -> Batch:
    batch = make_batch(session, construct, status=BatchStatus.COMPLETED)
    for _ in range(items):
        make_item(session, batch)
    return batch


def compare(service: BatchService, construct: Construct, first: Batch, second: Batch) -> None:
    service.compare_batches(construct.scale_id, construct.id, first.id, second.id)


def test_given_batches_of_construct_when_listing_history_then_newest_first_and_only_its_own(
    session: Session, service: BatchService, construct: Construct
) -> None:
    # Given
    now = datetime.now(UTC)
    older = make_batch(session, construct, created_at=now - timedelta(days=1))
    failed = make_batch(session, construct, status=BatchStatus.FAILED, created_at=now)
    make_batch(session, make_construct(session, construct.scale, name="Outro", acronym="OU"))

    # When
    history = service.list_batches(construct.scale_id, construct.id)

    # Then
    assert list(history) == [failed, older]


def test_given_two_completed_batches_when_comparing_then_both_return_with_their_items(
    session: Session, service: BatchService, construct: Construct
) -> None:
    # Given
    first = completed_batch(session, construct, items=3)
    second = completed_batch(session, construct, items=2)

    # When
    compared = service.compare_batches(construct.scale_id, construct.id, first.id, second.id)

    # Then
    assert compared == (first, second)
    assert [len(batch.items) for batch in compared] == [3, 2]


def test_given_batch_of_other_construct_when_comparing_then_rule_violation(
    session: Session, service: BatchService, construct: Construct
) -> None:
    # Given
    other = make_construct(session, construct.scale, name="Outro", acronym="OU")
    mine, theirs = completed_batch(session, construct), completed_batch(session, other)

    # When / Then
    with pytest.raises(RuleViolationError) as raised:
        compare(service, construct, mine, theirs)
    assert raised.value.code == "batch_compare_other_construct"


@pytest.mark.parametrize("status", [BatchStatus.FAILED, BatchStatus.RUNNING])
def test_given_batch_that_is_not_completed_when_comparing_then_rule_violation(
    session: Session, service: BatchService, construct: Construct, status: BatchStatus
) -> None:
    # Given: failed and running batches have no items to show
    completed = completed_batch(session, construct)
    unfinished = make_batch(session, construct, status=status)

    # When / Then
    with pytest.raises(RuleViolationError, match=status.value) as raised:
        compare(service, construct, completed, unfinished)
    assert raised.value.code == "batch_compare_not_completed"


def test_given_same_batch_twice_when_comparing_then_rule_violation(
    session: Session, service: BatchService, construct: Construct
) -> None:
    # Given
    batch = completed_batch(session, construct)

    # When / Then
    with pytest.raises(RuleViolationError) as raised:
        compare(service, construct, batch, batch)
    assert raised.value.code == "batch_compare_same_batch"


def test_given_batch_of_other_scale_when_comparing_then_not_found(
    session: Session, service: BatchService, construct: Construct
) -> None:
    # Given
    mine = completed_batch(session, construct)
    foreign = completed_batch(session, make_construct(session, make_scale(session)))

    # When / Then
    with pytest.raises(NotFoundError) as raised:
        compare(service, construct, mine, foreign)
    assert raised.value.code == "batch_not_found"
