"""Use cases of generation batches in the request: start, history, comparison
(F3, F5, RF04, RF09, RNF04)."""

from collections.abc import Sequence

from app.generation import GenerationSpec, PromptBuilder, reversed_count
from app.models import Batch, BatchStatus, Connector, Construct
from app.schemas.batches import BatchInput
from app.services.errors import NotFoundError, RuleViolationError
from app.services.stores import BatchStore, ConnectorProvider, ConstructProvider


class BatchService:
    """Starts batches and reads them back; running them is BatchRunner's job.

    Starting is quick and happens in the request: it records the batch with its final
    prompt. The model is called later, in the background (see app.api.batch_jobs).
    """

    def __init__(
        self,
        batches: BatchStore,
        constructs: ConstructProvider,
        connectors: ConnectorProvider,
        prompt_builder: PromptBuilder,
    ) -> None:
        self.batches = batches
        self.constructs = constructs
        self.connectors = connectors
        self.prompt_builder = prompt_builder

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


def _spec(construct: Construct, data: BatchInput) -> GenerationSpec:
    return GenerationSpec(
        construct_name=construct.name,
        definition=construct.definition or "",
        language=construct.scale.item_language,
        count=data.requested_count,
        reversed_count=reversed_count(data.requested_count, data.reversed_ratio),
        reference_examples=tuple(construct.reference_examples),
        item_referent=construct.item_referent,
        extra_instructions=data.extra_instructions,
    )
