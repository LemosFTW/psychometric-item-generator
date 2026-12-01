from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.models import Batch, Construct, Item
from app.repositories import ScaleRepository
from tests.factories import make_batch, make_construct, make_item, make_scale


def test_given_scale_with_generated_items_when_deleting_scale_then_everything_below_is_removed(
    session: Session,
) -> None:
    # Given
    scale = make_scale(session)
    batch = make_batch(session, make_construct(session, scale))
    make_item(session, batch)
    make_item(session, batch)
    session.commit()
    session.expunge_all()  # force the database, not the session cache, to do the cascade

    # When
    repository = ScaleRepository(session)
    stored = repository.get(scale.id)
    assert stored is not None
    repository.delete(stored)
    repository.commit()

    # Then
    for model in (Construct, Batch, Item):
        assert session.scalar(select(func.count()).select_from(model)) == 0
