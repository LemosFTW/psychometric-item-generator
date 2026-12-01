"""Runs generations in the background, each with its own database session (RNF06).

The request that starts a batch answers right away; FastAPI then calls `BatchJobs.run`,
after the request's session is already closed.
"""

import logging
import threading
from typing import Annotated

from fastapi import Depends, Request

from app.api.dependencies import build_batch_service
from app.connectors import ConnectorRegistry
from app.core.crypto import SecretCipher
from app.core.database import Database

logger = logging.getLogger(__name__)


class BatchJobs:
    """Owns what a background generation needs, beyond the request that started it."""

    def __init__(
        self, database: Database, cipher: SecretCipher, registry: ConnectorRegistry
    ) -> None:
        """Share one save lock among all generations of the application."""
        self.database = database
        self.cipher = cipher
        self.registry = registry
        self.save_lock = threading.Lock()

    def run(self, batch_id: int) -> None:
        """Run one batch; an unexpected error fails the batch instead of leaving it running.

        Steps:
            1. Open a new database session (the request's session is already closed).
            2. Assemble the batch service with the shared save lock.
            3. Run the batch (see BatchService.run_batch).
            4. On an unexpected error: log it, undo the half-made changes and mark the
               batch as failed with batch_unexpected_error.
        """
        # 1.
        for session in self.database.session():
            # 2.
            service = build_batch_service(session, self.cipher, self.registry, self.save_lock)
            try:
                # 3.
                service.run_batch(batch_id)
            except Exception:
                # 4.
                logger.exception("Batch %s failed unexpectedly", batch_id)
                session.rollback()
                service.fail_batch(
                    batch_id, "batch_unexpected_error", "Unexpected error while generating."
                )

    def fail_interrupted(self) -> None:
        """At startup, fail the batches that were running when the server stopped."""
        for session in self.database.session():
            service = build_batch_service(session, self.cipher, self.registry)
            count = service.fail_interrupted_batches()
            if count:
                logger.warning("%s batches were interrupted by a restart", count)


def get_batch_jobs(request: Request) -> BatchJobs:
    """Return the application's background generation runner."""
    jobs: BatchJobs = request.app.state.batch_jobs
    return jobs


BatchJobsDep = Annotated[BatchJobs, Depends(get_batch_jobs)]
