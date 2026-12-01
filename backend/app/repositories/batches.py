"""Data access for generation batches."""

from collections.abc import Sequence

from sqlalchemy import select

from app.models import Batch, BatchStatus
from app.repositories.base import Repository


class BatchRepository(Repository[Batch]):
    """Batches, listed per construct as the generation history (RF09)."""

    model = Batch

    def list_by_construct(self, construct_id: int) -> Sequence[Batch]:
        """Return the batches of a construct, newest first."""
        query = (
            select(Batch)
            .where(Batch.construct_id == construct_id)
            .order_by(Batch.created_at.desc(), Batch.id.desc())
        )
        return self.session.scalars(query).all()

    def list_by_status(self, status: BatchStatus) -> Sequence[Batch]:
        """Return the batches in one status, oldest first."""
        query = select(Batch).where(Batch.status == status).order_by(Batch.id)
        return self.session.scalars(query).all()
