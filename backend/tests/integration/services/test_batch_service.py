import json
import threading

import pytest
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.connectors import ConnectorError, LLMConnector
from app.core.crypto import SecretCipher
from app.generation import ItemCodeGenerator, PromptBuilder, ResponseValidator
from app.models import Batch, BatchStatus, Connector, Construct, Item, ItemStatus
from app.repositories import (
    BatchRepository,
    ConnectorRepository,
    ConstructRepository,
    ItemRepository,
    ScaleRepository,
)
from app.response_formats.formats import LikertFormat
from app.schemas.batches import BatchInput
from app.services.batches import BatchService
from app.services.connectors import ConnectorService
from app.services.constructs import ConstructService
from app.services.errors import NotFoundError, RuleViolationError
from app.services.scales import ScaleService
from tests.factories import make_batch, make_connector, make_construct, make_item, make_scale
from tests.fakes import FakeConnector, FakeConnectorFactory


def items_json(count: int, reversed_count: int = 0) -> str:
    items = [{"text": f"Item {n}", "reversed": n <= reversed_count} for n in range(1, count + 1)]
    return json.dumps({"items": items})


def build_service(
    session: Session, secret_key: str, llm: LLMConnector | None = None
) -> BatchService:
    items = ItemRepository(session)
    return BatchService(
        batches=BatchRepository(session),
        items=items,
        constructs=ConstructService(
            ConstructRepository(session), ScaleService(ScaleRepository(session))
        ),
        connectors=ConnectorService(
            ConnectorRepository(session), SecretCipher(secret_key), FakeConnectorFactory(llm)
        ),
        prompt_builder=PromptBuilder(),
        validator=ResponseValidator(),
        code_generator=ItemCodeGenerator(items),
        save_lock=threading.Lock(),
    )


@pytest.fixture
def construct(session: Session) -> Construct:
    return make_construct(session, make_scale(session, item_language="pt-BR"), acronym="AE")


@pytest.fixture
def connector(session: Session) -> Connector:
    return make_connector(session, model="llama3", temperature=0.6, is_default=True)


def start_and_run(service: BatchService, construct: Construct, data: BatchInput) -> Batch:
    batch = service.start_batch(construct.scale_id, construct.id, data)
    service.run_batch(batch.id)
    return batch


def item_count(session: Session) -> int:
    return session.scalar(select(func.count()).select_from(Item)) or 0


def test_given_connector_returning_ten_valid_items_when_generating_batch_then_items_are_pending(
    session: Session, secret_key: str, construct: Construct, connector: Connector
) -> None:
    # Given
    llm = FakeConnector(replies=[items_json(10, reversed_count=2)])
    service = build_service(session, secret_key, llm)
    data = BatchInput(requested_count=10, reversed_ratio=0.2)

    # When
    batch = start_and_run(service, construct, data)

    # Then
    assert batch.status is BatchStatus.COMPLETED
    assert batch.warning_message is None
    assert [item.code for item in batch.items] == [f"AE{n:02d}" for n in range(1, 11)]
    assert {item.status for item in batch.items} == {ItemStatus.PENDING}
    assert {item.construct_id for item in batch.items} == {construct.id}
    assert [item.is_reversed for item in batch.items].count(True) == 2
    assert batch.items[0].original_text == batch.items[0].text == "Item 1"
    assert construct.last_item_number == 10


def test_given_invalid_llm_response_when_generating_batch_then_batch_fails_without_items(
    session: Session, secret_key: str, construct: Construct, connector: Connector
) -> None:
    # Given: a model that answers with prose instead of the expected JSON (RF06)
    raw = "Claro! Aqui vão itens: 1. Sinto-me capaz. 2. Consigo aprender."
    service = build_service(session, secret_key, FakeConnector(replies=[raw]))

    # When
    batch = start_and_run(service, construct, BatchInput(requested_count=10))

    # Then
    assert batch.status is BatchStatus.FAILED
    assert batch.error_code == "batch_invalid_response"
    assert batch.error_message is not None
    assert "could not be read" in batch.error_message
    assert batch.raw_response == raw
    assert batch.finished_at is not None
    assert item_count(session) == 0


def test_given_fewer_items_than_requested_when_generating_batch_then_items_saved_with_warning(
    session: Session, secret_key: str, construct: Construct, connector: Connector
) -> None:
    # Given
    service = build_service(session, secret_key, FakeConnector(replies=[items_json(6)]))

    # When
    batch = start_and_run(service, construct, BatchInput(requested_count=10))

    # Then
    assert batch.status is BatchStatus.COMPLETED
    assert batch.item_count == 6
    assert batch.warning_message == "The model returned 6 of the 10 requested items."


def test_given_provider_timeout_when_generating_batch_then_batch_fails_with_connector_code(
    session: Session, secret_key: str, construct: Construct, connector: Connector
) -> None:
    # Given
    error = ConnectorError("connector_timeout", "The provider did not answer within 120 seconds.")
    service = build_service(session, secret_key, FakeConnector(error=error))

    # When
    batch = start_and_run(service, construct, BatchInput(requested_count=10))

    # Then
    assert (batch.status, batch.error_code) == (BatchStatus.FAILED, "connector_timeout")
    assert batch.raw_response is None
    assert item_count(session) == 0


def test_given_batch_request_when_starting_then_record_keeps_prompt_model_and_parameters(
    session: Session, secret_key: str, construct: Construct, connector: Connector
) -> None:
    # Given
    llm = FakeConnector()
    service = build_service(session, secret_key, llm)
    data = BatchInput(
        requested_count=8,
        reversed_ratio=0.25,
        response_format=LikertFormat(points=7),
        extra_instructions="Itens curtos.",
    )

    # When
    batch = start_and_run(service, construct, data)

    # Then: RNF04, the batch alone tells how its items were produced
    assert (batch.connector_name, batch.model_used, batch.temperature) == (
        connector.name,
        "llama3",
        0.6,
    )
    assert batch.response_format == {"type": "likert", "points": 7}
    assert (batch.requested_count, batch.reversed_ratio) == (8, 0.25)
    assert batch.extra_instructions == "Itens curtos."
    assert "7-point Likert scale" in batch.prompt
    assert "Exactly 2 of them must be reverse-keyed" in batch.prompt
    assert llm.prompts == [batch.prompt]


def test_given_construct_without_definition_when_starting_batch_then_rule_violation_no_batch(
    session: Session, secret_key: str, connector: Connector
) -> None:
    # Given
    construct = make_construct(session, make_scale(session), definition=None)
    service = build_service(session, secret_key)

    # When / Then
    with pytest.raises(RuleViolationError) as raised:
        service.start_batch(construct.scale_id, construct.id, BatchInput(requested_count=5))
    assert raised.value.code == "construct_without_definition"
    assert session.scalar(select(func.count()).select_from(Batch)) == 0


def test_given_no_connector_chosen_and_no_default_when_starting_batch_then_rule_violation(
    session: Session, secret_key: str, construct: Construct
) -> None:
    # Given
    make_connector(session, is_default=False)
    service = build_service(session, secret_key)

    # When / Then
    with pytest.raises(RuleViolationError) as raised:
        service.start_batch(construct.scale_id, construct.id, BatchInput(requested_count=5))
    assert raised.value.code == "batch_no_connector"


def test_given_connector_chosen_when_starting_batch_then_it_is_used_instead_of_default(
    session: Session, secret_key: str, construct: Construct, connector: Connector
) -> None:
    # Given
    chosen = make_connector(session, name="Outro", model="gpt-4o-mini")
    service = build_service(session, secret_key)
    data = BatchInput(requested_count=5, connector_id=chosen.id)

    # When
    batch = service.start_batch(construct.scale_id, construct.id, data)

    # Then
    assert (batch.connector_id, batch.model_used) == (chosen.id, "gpt-4o-mini")
    assert batch.status is BatchStatus.RUNNING


def test_given_codes_already_used_in_scale_when_generating_batch_then_they_are_not_repeated(
    session: Session, secret_key: str, construct: Construct, connector: Connector
) -> None:
    # Given: item "AE01" was moved here from another construct of the same scale
    other = make_construct(session, construct.scale, name="Outro", acronym="OU")
    make_item(session, make_batch(session, other), code="AE01", construct_id=construct.id)
    service = build_service(session, secret_key, FakeConnector(replies=[items_json(2)]))

    # When
    batch = start_and_run(service, construct, BatchInput(requested_count=2))

    # Then
    assert [item.code for item in batch.items] == ["AE02", "AE03"]


def test_given_batch_of_other_construct_when_getting_it_then_not_found(
    session: Session, secret_key: str, construct: Construct
) -> None:
    # Given
    other = make_construct(session, construct.scale, name="Outro", acronym="OU")
    batch = make_batch(session, other)
    service = build_service(session, secret_key)

    # When / Then
    with pytest.raises(NotFoundError) as raised:
        service.get_batch(construct.scale_id, construct.id, batch.id)
    assert raised.value.code == "batch_not_found"


def test_given_batches_left_running_when_server_restarts_then_they_are_marked_failed(
    session: Session, secret_key: str, construct: Construct
) -> None:
    # Given
    running = make_batch(session, construct, status=BatchStatus.RUNNING)
    done = make_batch(session, construct, status=BatchStatus.COMPLETED)
    service = build_service(session, secret_key)

    # When
    count = service.fail_interrupted_batches()

    # Then
    assert count == 1
    assert (running.status, running.error_code) == (BatchStatus.FAILED, "batch_interrupted")
    assert done.status is BatchStatus.COMPLETED


def test_given_connector_deleted_before_run_when_running_batch_then_batch_fails(
    session: Session, secret_key: str, construct: Construct, connector: Connector
) -> None:
    # Given
    service = build_service(session, secret_key)
    batch = service.start_batch(construct.scale_id, construct.id, BatchInput(requested_count=5))
    session.delete(connector)
    session.commit()
    session.expire_all()

    # When
    service.run_batch(batch.id)

    # Then
    assert (batch.status, batch.error_code) == (BatchStatus.FAILED, "batch_connector_missing")
