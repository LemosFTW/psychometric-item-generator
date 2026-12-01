"""Use cases of generation batches (F3, RF04-RF06, RF08, RNF04, RNF06)."""

from collections.abc import Sequence
from contextlib import AbstractContextManager, nullcontext
from typing import Any

from app.connectors import ConnectorError, GenerationRequest
from app.generation import (
    GenerationSpec,
    InvalidLLMResponseError,
    ItemCodeGenerator,
    PromptBuilder,
    ResponseValidator,
    ValidatedAnswer,
    reversed_count,
)
from app.models import Batch, BatchStatus, Connector, Construct, Item
from app.models.base import utc_now
from app.response_formats import NeutralFormat
from app.schemas.batches import BatchInput
from app.services.errors import NotFoundError, RuleViolationError
from app.services.stores import BatchStore, ConnectorProvider, ConstructProvider, ItemStore


class BatchService:
    """Starts a batch, then runs it: calls the model, validates the answer, stores items.

    Starting is quick and happens in the request; running waits for the model and happens
    in the background (see app.api.batch_jobs).
    """

    def __init__(
        self,
        batches: BatchStore,
        items: ItemStore,
        constructs: ConstructProvider,
        connectors: ConnectorProvider,
        prompt_builder: PromptBuilder,
        validator: ResponseValidator,
        code_generator: ItemCodeGenerator,
        save_lock: AbstractContextManager[Any] | None = None,
    ) -> None:
        self.batches = batches
        self.items = items
        self.constructs = constructs
        self.connectors = connectors
        self.prompt_builder = prompt_builder
        self.validator = validator
        self.code_generator = code_generator
        # Batches run in parallel, but saving their items is done one at a time, so two
        # batches of the same construct never receive the same codes.
        self.save_lock = save_lock or nullcontext()

    def start_batch(self, scale_id: int, construct_id: int, data: BatchInput) -> Batch:
        """Record a running batch with its final prompt; the model is called later.

        Steps:
            1. Load the construct of the scale; refuse it if it has no definition (F2).
            2. Choose the connector:
                2.1. the one in the request, if given;
                2.2. otherwise the default connector; refuse if there is none.
            3. Build the final prompt from the construct, the scale and the request.
            4. Store the batch as running, copying the connector name, model and
               temperature so the record survives later changes to the connector (RNF04).
        """
        # 1.
        construct = self.constructs.get_construct_for_generation(scale_id, construct_id)
        # 2.
        connector = self._choose_connector(data.connector_id)
        # 3.
        prompt = self.prompt_builder.build(_spec(construct, data))
        # 4.
        batch = Batch(
            construct_id=construct.id,
            connector_id=connector.id,
            connector_name=connector.name,
            model_used=connector.model,
            temperature=connector.temperature,
            requested_count=data.requested_count,
            reversed_ratio=data.reversed_ratio,
            response_format=data.response_format.model_dump() if data.response_format else None,
            extra_instructions=data.extra_instructions,
            prompt=prompt,
            status=BatchStatus.RUNNING,
        )
        self.batches.add(batch)
        self.batches.commit()
        return batch

    def get_batch(self, scale_id: int, construct_id: int, batch_id: int) -> Batch:
        """Return the batch if it belongs to the construct of the scale."""
        self.constructs.get_construct(scale_id, construct_id)
        batch = self.batches.get(batch_id)
        if batch is None or batch.construct_id != construct_id:
            raise NotFoundError("batch_not_found", "Batch not found in this construct.")
        return batch

    def list_batches(self, scale_id: int, construct_id: int) -> Sequence[Batch]:
        """Return the generation history of a construct, newest first (RF09)."""
        self.constructs.get_construct(scale_id, construct_id)
        return self.batches.list_by_construct(construct_id)

    def compare_batches(
        self, scale_id: int, construct_id: int, first_id: int, second_id: int
    ) -> tuple[Batch, Batch]:
        """Return two batches to be shown side by side (F5).

        Steps:
            1. Load the construct within its scale.
            2. Refuse comparing a batch with itself.
            3. Load each batch:
                3.1. it must exist in the scale (otherwise not found);
                3.2. it must belong to this construct, since batches of different
                     constructs answer different definitions;
                3.3. it must be completed, since a failed or running batch has no items.
            4. Return them in the order asked.
        """
        # 1.
        self.constructs.get_construct(scale_id, construct_id)
        # 2.
        if first_id == second_id:
            raise RuleViolationError(
                "batch_compare_same_batch", "Choose two different batches to compare."
            )
        # 3.
        first = self._batch_to_compare(scale_id, construct_id, first_id)
        second = self._batch_to_compare(scale_id, construct_id, second_id)
        # 4.
        return first, second

    def run_batch(self, batch_id: int) -> None:
        """Call the model and finish the batch as completed or failed (RF06).

        Steps:
            1. Load the batch; do nothing unless it is still running.
            2. Send the stored prompt through the batch's connector and keep the raw answer.
            3. Validate the answer against the expected JSON structure.
            4. Finish the batch:
                4.1. connector failure -> failed, with the connector's error code;
                4.2. unusable answer -> failed, no items, raw answer kept for the history;
                4.3. valid answer -> completed: items saved under the save lock, with a
                     warning when fewer than requested came back.
            5. Commit.
        """
        # 1.
        batch = self.batches.get(batch_id)
        if batch is None or batch.status is not BatchStatus.RUNNING:
            return
        try:
            # 2.
            batch.raw_response = self._call_model(batch)
            # 3.
            answer = self.validator.validate(batch.raw_response, batch.requested_count)
        except ConnectorError as error:
            # 4.1.
            self._finish_failed(batch, error.code, error.message)
        except InvalidLLMResponseError as error:
            # 4.2.
            self._finish_failed(batch, "batch_invalid_response", error.message)
        else:
            # 4.3. and 5. (inside the lock, so codes are read and saved one batch at a time)
            with self.save_lock:
                self._finish_completed(batch, answer)
                self.batches.commit()
            return
        # 5.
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

    def _batch_to_compare(self, scale_id: int, construct_id: int, batch_id: int) -> Batch:
        batch = self.batches.get(batch_id)
        # 3.1.
        if batch is None or batch.construct.scale_id != scale_id:
            raise NotFoundError("batch_not_found", f"Batch {batch_id} not found in this scale.")
        # 3.2.
        if batch.construct_id != construct_id:
            raise RuleViolationError(
                "batch_compare_other_construct",
                f"Batch {batch_id} belongs to another construct; only batches of the same "
                "construct can be compared.",
            )
        # 3.3.
        if batch.status is not BatchStatus.COMPLETED:
            raise RuleViolationError(
                "batch_compare_not_completed",
                f"Batch {batch_id} is {batch.status.value} and has no items to compare.",
            )
        return batch

    def _choose_connector(self, connector_id: int | None) -> Connector:
        # 2.1.
        if connector_id is not None:
            return self.connectors.get_connector(connector_id)
        # 2.2.
        default = self.connectors.get_default_connector()
        if default is None:
            raise RuleViolationError(
                "batch_no_connector", "Choose a connector or set a default connector first."
            )
        return default

    def _call_model(self, batch: Batch) -> str:
        if batch.connector is None:
            raise ConnectorError(
                "batch_connector_missing", "The connector was deleted before the batch ran."
            )
        llm = self.connectors.build_connector(batch.connector)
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


def _spec(construct: Construct, data: BatchInput) -> GenerationSpec:
    return GenerationSpec(
        construct_name=construct.name,
        definition=construct.definition or "",
        language=construct.scale.item_language,
        count=data.requested_count,
        reversed_count=reversed_count(data.requested_count, data.reversed_ratio),
        response_format=data.response_format or NeutralFormat(),
        reference_examples=tuple(construct.reference_examples),
        item_referent=construct.item_referent,
        extra_instructions=data.extra_instructions,
    )


def _max_tokens(requested_count: int) -> int:
    # Room for the JSON of every item plus some slack; models that think also spend
    # tokens before answering, so the limit is generous.
    return min(1024 + 200 * requested_count, 32000)
