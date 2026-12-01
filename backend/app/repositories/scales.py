"""Data access for scales."""

from sqlalchemy import select

from app.models import Scale
from app.repositories.base import Repository


class ScaleRepository(Repository[Scale]):
    """Scales, each loaded together with its constructs through the relationship."""

    model = Scale

    def get_by_name(self, name: str) -> Scale | None:
        """Return the first scale with exactly this name (names are not unique)."""
        query = select(Scale).where(Scale.name == name).order_by(Scale.id)
        return self.session.scalars(query).first()
