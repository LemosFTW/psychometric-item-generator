import type { BatchSummary } from "../../api/types";
import { Bubble } from "../../components/Bubble";
import { messageForCode } from "../../i18n/errorMessages";
import { BATCH_STATUS_LABELS, shortfallMessage } from "../../i18n/labels";

const MARK = { running: "empty", completed: "filled", failed: "struck" } as const;

/**
 * Status of a batch with what it means for the user: why it failed (by its error code),
 * or that fewer items than requested came back (RF06). A running status is announced to
 * screen readers when it changes.
 */
export function BatchOutcome({ batch }: { batch: BatchSummary }) {
  const shortfall =
    batch.status === "completed" ? shortfallMessage(batch.item_count, batch.requested_count) : null;
  return (
    <div className="outcome">
      <p className="status-line" role="status">
        <Bubble mark={MARK[batch.status]} />
        {BATCH_STATUS_LABELS[batch.status]}
        {batch.status === "completed" && `, ${batch.item_count} itens`}
      </p>
      {batch.status === "failed" && (
        <p className="warning-text">{messageForCode(batch.error_code ?? "unexpected_error")}</p>
      )}
      {shortfall && <p className="warning-text">{shortfall}</p>}
    </div>
  );
}
