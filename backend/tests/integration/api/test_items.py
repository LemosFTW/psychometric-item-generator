from dataclasses import dataclass

import pytest
from fastapi.testclient import TestClient
from sqlalchemy.orm import Session

from app.models import ItemStatus
from tests.factories import make_batch, make_construct, make_item, make_scale


@dataclass
class Ids:
    scale: int
    construct: int
    other_construct: int
    batch: int
    first_item: int
    second_item: int


@pytest.fixture
def ids(session: Session) -> Ids:
    # The session fixture and the app share the same in-memory database.
    scale = make_scale(session)
    construct = make_construct(session, scale, acronym="AE")
    other = make_construct(session, scale, name="Motivação", acronym="MO")
    batch = make_batch(session, construct)
    first = make_item(session, batch, text="Sinto-me capaz.")
    second = make_item(session, batch, status=ItemStatus.APPROVED)
    session.commit()
    return Ids(scale.id, construct.id, other.id, batch.id, first.id, second.id)


def items_url(ids: Ids) -> str:
    return f"/api/scales/{ids.scale}/items"


def test_given_items_when_listing_with_status_filter_then_only_matching_items_return(
    client: TestClient, ids: Ids
) -> None:
    # Given: one pending and one approved item

    # When
    response = client.get(items_url(ids), params={"status": "approved", "batch_id": ids.batch})

    # Then
    assert response.status_code == 200
    assert [item["id"] for item in response.json()] == [ids.second_item]


def test_given_pending_item_when_patching_status_then_it_is_approved(
    client: TestClient, ids: Ids
) -> None:
    # Given: the first item is pending

    # When
    response = client.patch(f"{items_url(ids)}/{ids.first_item}", json={"status": "approved"})

    # Then
    assert response.status_code == 200
    assert response.json()["status"] == "approved"


def test_given_item_when_patching_text_then_both_texts_come_back(
    client: TestClient, ids: Ids
) -> None:
    # Given: the first item was generated as "Sinto-me capaz."

    # When
    response = client.patch(
        f"{items_url(ids)}/{ids.first_item}", json={"text": "Sinto-me capaz de ensinar."}
    )

    # Then
    body = response.json()
    assert (body["original_text"], body["text"]) == (
        "Sinto-me capaz.",
        "Sinto-me capaz de ensinar.",
    )
    assert body["is_edited"] is True
    assert body["status"] == "pending"


def test_given_item_when_moving_and_marking_duplicate_in_one_patch_then_both_apply(
    client: TestClient, ids: Ids
) -> None:
    # Given: two items of the same construct

    # When
    response = client.patch(
        f"{items_url(ids)}/{ids.first_item}",
        json={"construct_id": ids.other_construct, "duplicate_of_id": ids.second_item},
    )

    # Then
    body = response.json()
    assert body["construct_id"] == ids.other_construct
    assert body["duplicate_of_id"] == ids.second_item
    assert body["duplicate_of_code"] is not None


def test_given_null_text_when_patching_then_422(client: TestClient, ids: Ids) -> None:
    # Given
    data = {"text": None}

    # When
    response = client.patch(f"{items_url(ids)}/{ids.first_item}", json=data)

    # Then
    assert response.status_code == 422


def test_given_item_when_marking_duplicate_of_itself_then_422_with_code(
    client: TestClient, ids: Ids
) -> None:
    # Given
    data = {"duplicate_of_id": ids.first_item}

    # When
    response = client.patch(f"{items_url(ids)}/{ids.first_item}", json=data)

    # Then
    assert response.status_code == 422
    assert response.json()["code"] == "item_duplicate_of_itself"


def test_given_batch_with_response_format_when_listing_then_each_item_carries_it(
    client: TestClient, session: Session
) -> None:
    # Given: one batch with a Likert format and one without a format
    scale = make_scale(session)
    construct = make_construct(session, scale, acronym="AE")
    likert = {"type": "likert", "points": 5}
    make_item(session, make_batch(session, construct, response_format=likert), code="AE01")
    make_item(session, make_batch(session, construct), code="AE02")
    session.commit()

    # When
    response = client.get(f"/api/scales/{scale.id}/items")

    # Then
    formats = {item["code"]: item["response_format"] for item in response.json()}
    assert formats == {"AE01": likert, "AE02": None}
