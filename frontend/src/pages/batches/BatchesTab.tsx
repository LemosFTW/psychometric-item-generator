import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { EmptyNotice, ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useBatches } from "../../hooks/useBatches";
import { formatDateTime } from "../../lib/format";
import { returnState } from "../../lib/returnTo";
import { useNumberParam } from "../../lib/useNumberParam";
import { BatchOutcome } from "./BatchOutcome";
import { Term } from "../../components/Term";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/**
 * Aba Lotes: the generation history of the construct (RF09). Running batches turn into
 * completed or failed on their own (Tarefa 5); two completed batches can be compared
 * (Tarefa 7).
 */
export function BatchesTab() {
  const scaleId = useNumberParam("scaleId");
  const constructId = useNumberParam("constructId");
  const navigate = useNavigate();
  const t = useT();
  const b = t.batches;
  const batches = useBatches(scaleId, constructId);
  const [selected, setSelected] = useState<number[]>([]);

  function toggle(batchId: number) {
    setSelected((current) =>
      current.includes(batchId) ? current.filter((id) => id !== batchId) : [...current, batchId],
    );
  }

  function compare() {
    const [first, second] = selected;
    if (first !== undefined && second !== undefined) {
      void navigate(paths.compare(scaleId, constructId, first, second));
    }
  }

  if (batches.isPending) {
    return <LoadingNotice>{b.loadingList}</LoadingNotice>;
  }
  if (batches.isError) {
    return <ErrorNotice error={batches.error} />;
  }
  if (batches.data.length === 0) {
    return <EmptyNotice>{b.emptyList}</EmptyNotice>;
  }

  return (
    <section className="page" aria-labelledby="batches-title">
      <div className="page-title-row">
        <div className="page-title-term">
          <h2 id="batches-title" className="page-section-title">
            {b.listTitle}
          </h2>
          <Term id="lote" />
        </div>
        <div className="actions">
          <span className="field-hint" id="compare-hint">
            {b.compareHint}
          </span>
          <button
            type="button"
            className="button"
            disabled={selected.length !== 2}
            aria-describedby="compare-hint"
            onClick={compare}
          >
            {b.compare}
          </button>
        </div>
      </div>
      <ul className="record-list" aria-label={b.listLabel}>
        {batches.data.map((batch) => (
          <li key={batch.id}>
            <div className="page-title-row">
              <Link className="record-title" to={paths.batch(scaleId, constructId, batch.id)}>
                {b.batch(batch.id)}
              </Link>
              <label className="choice">
                <input
                  type="checkbox"
                  aria-label={b.compareBatch(batch.id)}
                  checked={selected.includes(batch.id)}
                  disabled={
                    batch.status !== "completed" ||
                    (selected.length === 2 && !selected.includes(batch.id))
                  }
                  onChange={() => toggle(batch.id)}
                />
                {b.compare}
              </label>
            </div>
            <p className="record-meta">
              {b.summary(
                formatDateTime(batch.created_at, t.common.dateLocale),
                batch.model_used,
                batch.requested_count,
              )}
            </p>
            <BatchOutcome batch={batch} />
            {batch.pending_count > 0 && (
              <div className="actions">
                <Link
                  className="button button-small button-primary"
                  to={paths.scaleItems(scaleId, { batchId: batch.id, status: "pending" })}
                  state={returnState(paths.construct(scaleId, constructId), b.backToBatches)}
                  aria-label={b.reviewPendingLabel(batch.id)}
                >
                  {b.reviewPending}
                </Link>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
