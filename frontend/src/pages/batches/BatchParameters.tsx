import type { BatchSummary } from "../../api/types";
import { formatDateTime, formatPercent } from "../../lib/format";
import { useT } from "../../i18n/messages";

/** How a batch was produced: connector, model and parameters (RF09, RNF04). */
export function BatchParameters({ batch }: { batch: BatchSummary }) {
  const t = useT();
  const p = t.batches.parameters;
  return (
    <dl className="parameters">
      <dt>{p.date}</dt>
      <dd>{formatDateTime(batch.created_at, t.common.dateLocale)}</dd>
      <dt>{p.connectorAndModel}</dt>
      <dd>
        {batch.connector_name ?? p.deletedConnector}, {p.model(batch.model_used)}
        {batch.temperature !== null && p.temperature(batch.temperature)}
      </dd>
      <dt>{p.request}</dt>
      <dd>{p.requestValue(batch.requested_count, formatPercent(batch.reversed_ratio))}</dd>
      {batch.extra_instructions && (
        <>
          <dt>{p.instructions}</dt>
          <dd>{batch.extra_instructions}</dd>
        </>
      )}
    </dl>
  );
}
