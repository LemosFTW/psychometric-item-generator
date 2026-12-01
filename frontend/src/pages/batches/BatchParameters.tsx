import type { BatchSummary } from "../../api/types";
import { responseFormatLabel } from "../../i18n/labels";
import { formatDateTime, formatPercent } from "../../lib/format";

/** How a batch was produced: connector, model and parameters (RF09, RNF04). */
export function BatchParameters({ batch }: { batch: BatchSummary }) {
  return (
    <dl className="parameters">
      <dt>Data</dt>
      <dd>{formatDateTime(batch.created_at)}</dd>
      <dt>Conector e modelo</dt>
      <dd>
        {batch.connector_name ?? "Conector excluído"}, modelo {batch.model_used}
        {batch.temperature !== null && `, temperatura ${batch.temperature}`}
      </dd>
      <dt>Pedido</dt>
      <dd>
        {batch.requested_count} itens, {formatPercent(batch.reversed_ratio)} invertidos
      </dd>
      <dt>Formato de resposta</dt>
      <dd>{responseFormatLabel(batch.response_format)}</dd>
      {batch.extra_instructions && (
        <>
          <dt>Instruções adicionais</dt>
          <dd>{batch.extra_instructions}</dd>
        </>
      )}
    </dl>
  );
}
