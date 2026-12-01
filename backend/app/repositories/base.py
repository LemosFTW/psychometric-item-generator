"""Generic repository with the operations every entity needs."""

from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.database import Base


class Repository[ModelT: Base]:
    """Data access for one ORM model. Services use repositories instead of the session."""

    model: type[ModelT]

    def __init__(self, session: Session) -> None:
        self.session = session

    def get(self, entity_id: int) -> ModelT | None:
        """Return the entity with this id, or None."""
        return self.session.get(self.model, entity_id)

    def list_all(self) -> Sequence[ModelT]:
        """Return every entity ordered by id."""
        return self.session.scalars(select(self.model).order_by(self.model.id)).all()  # type: ignore[attr-defined]

    def add(self, entity: ModelT) -> ModelT:
        """Stage a new entity and assign its id."""
        self.session.add(entity)
        self.session.flush()
        return entity

    def delete(self, entity: ModelT) -> None:
        """Remove an entity; related rows follow the cascade rules of the model."""
        self.session.delete(entity)
        self.session.flush()

    def commit(self) -> None:
        """Make the pending changes permanent."""
        self.session.commit()
