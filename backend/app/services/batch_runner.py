"""Running generation batches in the background (RF05, RF06, RF08, RNF06)."""

from contextlib import AbstractContextManager, nullcontext
from typing import Any

from app.connectors import ConnectorError, GenerationRequest
from app.generation import (
    InvalidLLMResponseError,
    ItemCodeGenerator,
    ResponseValidator,
    ValidatedAnswer,
)
from app.models import Batch, BatchStatus, Connector, Item
from app.models.base import utc_now
from app.services.stores import BatchStore, ConnectorBuilder, ItemStore


class BatchRunner:
    """Finishes the batches that BatchService started: calls the model, validates the
    answer and stores the items, or records why the batch failed.

    It runs outside the request (see app.api.batch_jobs), with its own session.
    """

    def __init__(
        self,
        batches: BatchStore,
        items: ItemStore,
        connectors: ConnectorBuilder,
        validator: ResponseValidator,
        code_generator: ItemCodeGenerator,
        save_lock: AbstractContextManager[Any] | None = None,
    ) -> None:
        self.batches = batches
        self.items = items
        self.connectors = connectors
        self.validator = validator
        self.code_generator = code_generator
        # Batches run in parallel, but saving their items is done one at a time, so two
        # batches of the same construct never receive the same codes.
        self.save_lock = save_lock or nullcontext()

    def run_batch(self, batch_id: int) -> None:
        """Call the model and finish the batch as completed or failed (RF06).

        Steps:
            1. Load the batch; do nothing unless it is still running.
            2. Fail it with batch_connector_missing if its connector was deleted meanwhile.
            3. Send the stored prompt through the batch's connector and keep the raw answer.
            4. Validate the answer against the expected JSON structure.
            5. Finish the batch:
                5.1. connector failure -> failed, with the connector's error code;
                5.2. unusable answer -> failed, no items, raw answer kept for the history;
                5.3. valid answer -> completed: items saved under the save lock, with a
                     warning when fewer than requested came back.
            6. Commit.
        """
        # 1.
        batch = self.batches.get(batch_id)
        if batch is None or batch.status is not BatchStatus.RUNNING:
            return
        # 2.
        if batch.connector is None:
            self._finish_failed(
                batch, "batch_connector_missing", "The connector was deleted before the batch ran."
            )
            self.batches.commit()
            return
        try:
            # 3.
            batch.raw_response = self._call_model(batch, batch.connector)
            # 4.
            answer = self.validator.validate(batch.raw_response, batch.requested_count)
        except ConnectorError as error:
            # 5.1.
            self._finish_failed(batch, error.code, error.message)
        except InvalidLLMResponseError as error:
            # 5.2.
            self._finish_failed(batch, "batch_invalid_response", error.message)
        else:
            # 5.3. and 6. (inside the lock, so codes are read and saved one batch at a time)
            with self.save_lock:
                self._finish_completed(batch, answer)
                self.batches.commit()
            return
        # 6.
        self.batches.commit()

    def fail_batch(self, batch_id: int, code: str, message: str) -> None:
        """Mark a running batch as failed, e.g. after an unexpected error while running."""
        batch = self.batches.get(batch_id)
        if batch is not None and batch.status is BatchStatus.RUNNING:
            self._finish_failed(batch, code, message)
            self.batches.commit()

    def fail_interrupted_batches(self) -> int:
        """Fail the batches left running by a server stop; return how many there were."""
        interrupted = self.batches.list_by_status(BatchStatus.RUNNING)
        for batch in interrupted:
            self._finish_failed(
                batch, "batch_interrupted", "The server stopped before the batch finished."
            )
        self.batches.commit()
        return len(interrupted)

    def _call_model(self, batch: Batch, connector: Connector) -> str:
        llm = self.connectors.build_connector(connector)
        return llm.generate(
            GenerationRequest(prompt=batch.prompt, max_tokens=_max_tokens(batch.requested_count))
        )

    def _finish_completed(self, batch: Batch, answer: ValidatedAnswer) -> None:
        """Save the items of a valid answer and mark the batch as completed.

        Steps:
            1. Read the construct (only now, inside the save lock, so its last item number
               already includes the codes of any batch that finished meanwhile).
            2. Reserve one new code per item (RF08).
            3. Create each item as pending, in the batch's construct, with the generated
               text as both original and current text.
            4. Mark the batch as completed, with the shortfall warning if any (RF06).
        """
        # 1.
        construct = batch.construct
        # 2.
        codes = self.code_generator.next_codes(construct, len(answer.items))
        # 3.
        for code, generated in zip(codes, answer.items, strict=True):
            self.items.add(
                Item(
                    code=code,
                    batch=batch,
                    construct_id=construct.id,
                    original_text=generated.text,
                    text=generated.text,
                    is_reversed=generated.reversed,
                )
            )
        # 4.
        batch.status = BatchStatus.COMPLETED
        batch.warning_message = answer.warning
        batch.finished_at = utc_now()

    def _finish_failed(self, batch: Batch, code: str, message: str) -> None:
        batch.status = BatchStatus.FAILED
        batch.error_code = code
        batch.error_message = message
        batch.finished_at = utc_now()


def _max_tokens(requested_count: int) -> int:
    # Room for the JSON of every item plus some slack; models that think also spend
    # tokens before answering, so the limit is generous.
    return min(1024 + 200 * requested_count, 32000)
