from dataclasses import dataclass

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import Batch, BatchStatus, ItemStatus
from tests.factories import make_batch, make_construct, make_item, make_scale


@dataclass
class History:
    url: str
    first: int
    second: int
    failed: int


@pytest.fixture
def history(session: Session) -> History:
    # The session fixture and the app share the same in-memory database.
    construct = make_construct(session, make_scale(session), acronym="AE")
    first = make_batch(session, construct, model_used="llama3", prompt="prompt 1")
    second = make_batch(session, construct, model_used="gpt-4o-mini", prompt="prompt 2")
    failed = make_batch(session, construct, status=BatchStatus.FAILED, raw_response="texto")
    for batch in (first, first, second):
        make_item(session, batch)
    session.commit()
    url = f"/api/scales/{construct.scale_id}/constructs/{construct.id}/batches"
    return History(url, first.id, second.id, failed.id)


def test_given_batches_when_listing_history_then_summaries_without_long_texts(
    client: TestClient, history: History
) -> None:
    # Given: three batches of the construct

    # When
    response = client.get(history.url)

    # Then
    assert response.status_code == 200
    body = response.json()
    assert {batch["id"] for batch in body} == {history.first, history.second, history.failed}
    assert all("prompt" not in batch and "raw_response" not in batch for batch in body)


def test_given_reviewed_and_pending_items_when_listing_history_then_each_batch_counts_pending(
    client: TestClient, session: Session, history: History
) -> None:
    # Given: the first batch has one of its two items approved; the second, none reviewed
    first = session.get(Batch, history.first)
    assert first is not None
    first.items[0].status = ItemStatus.APPROVED
    session.commit()

    # When
    body = {batch["id"]: batch for batch in client.get(history.url).json()}

    # Then
    assert (body[history.first]["item_count"], body[history.first]["pending_count"]) == (2, 1)
    assert (body[history.second]["item_count"], body[history.second]["pending_count"]) == (1, 1)
    assert body[history.failed]["pending_count"] == 0


def test_given_two_completed_batches_when_comparing_then_items_model_and_prompt_side_by_side(
    client: TestClient, history: History
) -> None:
    # Given: the first batch has two items and the second one

    # When
    response = client.get(
        f"{history.url}/compare", params={"first": history.first, "second": history.second}
    )

    # Then
    assert response.status_code == 200
    body = response.json()
    assert (body["first"]["model_used"], body["second"]["model_used"]) == ("llama3", "gpt-4o-mini")
    assert (body["first"]["prompt"], body["second"]["prompt"]) == ("prompt 1", "prompt 2")
    assert [len(body[side]["items"]) for side in ("first", "second")] == [2, 1]
    assert body["first"]["items"][0]["code"].startswith("AE")


def test_given_failed_batch_when_comparing_then_422_with_code(
    client: TestClient, history: History
) -> None:
    # Given: Tarefa 7, a failed batch has no items to compare

    # When
    response = client.get(
        f"{history.url}/compare", params={"first": history.first, "second": history.failed}
    )

    # Then
    assert response.status_code == 422
    assert response.json()["code"] == "batch_compare_not_completed"


def test_given_batch_id_when_getting_batch_then_compare_route_does_not_shadow_it(
    client: TestClient, history: History
) -> None:
    # Given: "/compare" is declared before "/{batch_id}"

    # When
    response = client.get(f"{history.url}/{history.failed}")

    # Then
    assert response.status_code == 200
    assert response.json()["raw_response"] == "texto"
