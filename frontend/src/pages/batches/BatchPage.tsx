import { Link } from "react-router-dom";

import { ItemLine } from "../../components/ItemLine";
import { PageHeader } from "../../components/PageHeader";
import { StatusSummary } from "../../components/StatusSummary";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useBatch } from "../../hooks/useBatches";
import { useItems } from "../../hooks/useItems";
import { returnState } from "../../lib/returnTo";
import { useNumberParam } from "../../lib/useNumberParam";
import { BatchOutcome } from "./BatchOutcome";
import { BatchParameters } from "./BatchParameters";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { useTrail } from "../../hooks/useTrail";
import { useT } from "../../i18n/messages";
import { paths } from "../../app/paths";

/** A batch with its full record: parameters, prompt, raw answer and items (RF09). */
export function BatchPage() {
  const scaleId = useNumberParam("scaleId");
  const constructId = useNumberParam("constructId");
  const batchId = useNumberParam("batchId");
  const t = useT();
  const p = t.batches.page;
  const batch = useBatch(scaleId, constructId, batchId);
  const items = useItems(scaleId, { batchId });
  const trail = useTrail(scaleId, constructId);

  if (batch.isPending) {
    return <LoadingNotice>{t.batches.loading}</LoadingNotice>;
  }
  if (batch.isError) {
    return <ErrorNotice error={batch.error} />;
  }

  return (
    <section className="page" aria-labelledby="batch-title">
      <PageHeader
        title={t.batches.batch(batch.data.id)}
        titleId="batch-title"
        term="lote"
        context={<Breadcrumbs crumbs={trail} />}
        actions={
          batch.data.status === "completed" && (
            <Link
              className="button button-primary"
              to={paths.scaleItems(scaleId, { batchId })}
              state={returnState(
                paths.batch(scaleId, constructId, batchId),
                p.backToBatch(batchId),
              )}
            >
              {p.reviewItems}
            </Link>
          )
        }
      />
      <BatchOutcome batch={batch.data} />
      {batch.data.status === "running" && <p className="notice">{p.running}</p>}
      <BatchParameters batch={batch.data} />
      <details>
        <summary>{p.prompt}</summary>
        <pre className="preformatted">{batch.data.prompt}</pre>
      </details>
      {batch.data.raw_response !== null && (
        <details open={batch.data.status === "failed"}>
          <summary>{p.rawResponse}</summary>
          <pre className="preformatted">{batch.data.raw_response}</pre>
        </details>
      )}
      {items.data && items.data.length > 0 && (
        <section className="page-section" aria-labelledby="batch-items-title">
          <h2 id="batch-items-title" className="page-section-title">
            {p.items}
          </h2>
          <StatusSummary items={items.data} />
          <ol className="record-list" aria-label={p.items}>
            {items.data.map((item) => (
              <ItemLine key={item.id} item={item} />
            ))}
          </ol>
        </section>
      )}
    </section>
  );
}
