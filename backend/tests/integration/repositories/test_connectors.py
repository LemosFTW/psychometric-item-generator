from sqlalchemy.orm import Session

from app.repositories import BatchRepository, ConnectorRepository
from tests.factories import make_batch, make_connector, make_construct, make_scale


def test_given_a_default_connector_when_setting_another_as_default_then_only_one_remains(
    session: Session,
) -> None:
    # Given
    repository = ConnectorRepository(session)
    first = make_connector(session, name="Primeiro")
    second = make_connector(session, name="Segundo")
    repository.set_default(first)

    # When
    repository.set_default(second)
    session.expire_all()

    # Then
    assert repository.get_default() == second
    assert first.is_default is False


def test_given_connector_used_by_batch_when_deleting_connector_then_batch_keeps_model_name(
    session: Session,
) -> None:
    # Given
    connector = make_connector(session, model="gpt-4o-mini")
    batch = make_batch(session, make_construct(session, make_scale(session)), connector)
    session.commit()
    session.expunge_all()

    # When
    repository = ConnectorRepository(session)
    stored = repository.get(connector.id)
    assert stored is not None
    repository.delete(stored)
    repository.commit()

    # Then
    kept = BatchRepository(session).get(batch.id)
    assert kept is not None
    assert kept.connector_id is None
    assert kept.model_used == "gpt-4o-mini"
