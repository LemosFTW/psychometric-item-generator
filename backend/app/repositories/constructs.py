"""Data access for constructs."""

from collections.abc import Sequence

from sqlalchemy import select

from app.models import Construct
from app.repositories.base import Repository


class ConstructRepository(Repository[Construct]):
    """Constructs, always looked up within their scale."""

    model = Construct

    def list_by_scale(self, scale_id: int) -> Sequence[Construct]:
        """Return the constructs of a scale ordered by id."""
        query = select(Construct).where(Construct.scale_id == scale_id).order_by(Construct.id)
        return self.session.scalars(query).all()

    def get_by_acronym(self, scale_id: int, acronym: str) -> Construct | None:
        """Return the construct of the scale that uses this acronym (unique per scale)."""
        query = select(Construct).where(
            Construct.scale_id == scale_id, Construct.acronym == acronym
        )
        return self.session.scalars(query).first()
