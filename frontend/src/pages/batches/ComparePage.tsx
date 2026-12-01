import { Link, useSearchParams } from "react-router-dom";

import type { BatchComparison } from "../../api/types";
import { ItemLine } from "../../components/ItemLine";
import { PageHeader } from "../../components/PageHeader";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useComparison } from "../../hooks/useBatches";
import { useNumberParam } from "../../lib/useNumberParam";
import { BatchParameters } from "./BatchParameters";

type ComparedBatch = BatchComparison["first"];

/** Comparar lotes (Tarefa 7): items, model, parameters and prompt of each, side by side. */
export function ComparePage() {
  const scaleId = useNumberParam("scaleId");
  const constructId = useNumberParam("constructId");
  const [search] = useSearchParams();
  const first = Number(search.get("primeiro")) || null;
  const second = Number(search.get("segundo")) || null;
  const comparison = useComparison(scaleId, constructId, first, second);

  return (
    <section className="page" aria-labelledby="compare-title">
      <PageHeader
        title="Comparar lotes"
        titleId="compare-title"
        context={
          <Link to={`/escalas/${scaleId}/construtos/${constructId}`}>Voltar para o construto</Link>
        }
      />
      {comparison.isPending && <LoadingNotice>Carregando lotes…</LoadingNotice>}
      {comparison.isError && <ErrorNotice error={comparison.error} />}
      {comparison.data && (
        <div className="comparison">
          <ComparedColumn batch={comparison.data.first} />
          <ComparedColumn batch={comparison.data.second} />
        </div>
      )}
    </section>
  );
}

function ComparedColumn({ batch }: { batch: ComparedBatch }) {
  return (
    <section aria-labelledby={`batch-${batch.id}`}>
      <h2 id={`batch-${batch.id}`} className="page-section-title">
        Lote {batch.id}
      </h2>
      <BatchParameters batch={batch} />
      <details>
        <summary>Prompt enviado</summary>
        <pre className="preformatted">{batch.prompt}</pre>
      </details>
      <ol className="record-list" aria-label={`Itens do lote ${batch.id}`}>
        {batch.items.map((item) => (
          <ItemLine key={item.id} item={item} />
        ))}
      </ol>
    </section>
  );
}
