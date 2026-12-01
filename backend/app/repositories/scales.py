"""Data access for scales."""

from app.models import Scale
from app.repositories.base import Repository


class ScaleRepository(Repository[Scale]):
    """Scales, each loaded together with its constructs through the relationship."""

    model = Scale
