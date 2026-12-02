import type { BatchSummary } from "../../api/types";
import { Bubble } from "../../components/Bubble";
import { messageForCode } from "../../i18n/errorMessages";
import { useLocale } from "../../i18n/locale";
import { useT } from "../../i18n/messages";

const MARK = { running: "empty", completed: "filled", failed: "struck" } as const;

/**
 * Status of a batch with what it means for the user: why it failed (by its error code),
 * or that fewer items than requested came back (RF06). A running status is announced to
 * screen readers when it changes.
 */
export function BatchOutcome({ batch }: { batch: BatchSummary }) {
  const t = useT();
  const locale = useLocale();
  const shortfall =
    batch.status === "completed" && batch.item_count < batch.requested_count
      ? t.batches.shortfall(batch.item_count, batch.requested_count)
      : null;
  return (
    <div className="outcome">
      <p className="status-line" role="status">
        <Bubble mark={MARK[batch.status]} />
        {t.common.batchStatus[batch.status]}
        {batch.status === "completed" && t.batches.completedCount(batch.item_count)}
      </p>
      {batch.status === "failed" && (
        <p className="warning-text">
          {messageForCode(batch.error_code ?? "unexpected_error", locale)}
        </p>
      )}
      {shortfall && <p className="warning-text">{shortfall}</p>}
    </div>
  );
}
