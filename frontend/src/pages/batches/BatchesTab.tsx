import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";

import { EmptyNotice, ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useBatches } from "../../hooks/useBatches";
import { responseFormatLabel } from "../../i18n/labels";
import { formatDateTime } from "../../lib/format";
import { useNumberParam } from "../../lib/useNumberParam";
import { BatchOutcome } from "./BatchOutcome";
import { Term } from "../../components/Term";

/**
 * Aba Lotes: the generation history of the construct (RF09). Running batches turn into
 * completed or failed on their own (Tarefa 5); two completed batches can be compared
 * (Tarefa 7).
 */
export function BatchesTab() {
  const scaleId = useNumberParam("scaleId");
  const constructId = useNumberParam("constructId");
  const navigate = useNavigate();
  const batches = useBatches(scaleId, constructId);
  const [selected, setSelected] = useState<number[]>([]);
  const basePath = `/escalas/${scaleId}/construtos/${constructId}`;

  function toggle(batchId: number) {
    setSelected((current) =>
      current.includes(batchId) ? current.filter((id) => id !== batchId) : [...current, batchId],
    );
  }

  function compare() {
    const [first, second] = selected;
    if (first !== undefined && second !== undefined) {
      void navigate(`${basePath}/comparar?primeiro=${first}&segundo=${second}`);
    }
  }

  if (batches.isPending) {
    return <LoadingNotice>Carregando lotes…</LoadingNotice>;
  }
  if (batches.isError) {
    return <ErrorNotice error={batches.error} />;
  }
  if (batches.data.length === 0) {
    return (
      <EmptyNotice>
        Nenhum lote ainda. Use Gerar itens para pedir o primeiro lote deste construto.
      </EmptyNotice>
    );
  }

  return (
    <section className="page" aria-labelledby="batches-title">
      <div className="page-title-row">
        <div className="page-title-term">
          <h2 id="batches-title" className="page-section-title">
            Lotes
          </h2>
          <Term id="lote" />
        </div>
        <div className="actions">
          <span className="field-hint" id="compare-hint">
            Marque dois lotes concluídos para comparar.
          </span>
          <button
            type="button"
            className="button"
            disabled={selected.length !== 2}
            aria-describedby="compare-hint"
            onClick={compare}
          >
            Comparar
          </button>
        </div>
      </div>
      <ul className="record-list" aria-label="Lotes do construto">
        {batches.data.map((batch) => (
          <li key={batch.id}>
            <div className="page-title-row">
              <Link className="record-title" to={`${basePath}/lotes/${batch.id}`}>
                Lote {batch.id}
              </Link>
              <label className="choice">
                <input
                  type="checkbox"
                  aria-label={`Comparar lote ${batch.id}`}
                  checked={selected.includes(batch.id)}
                  disabled={
                    batch.status !== "completed" ||
                    (selected.length === 2 && !selected.includes(batch.id))
                  }
                  onChange={() => toggle(batch.id)}
                />
                Comparar
              </label>
            </div>
            <p className="record-meta">
              {formatDateTime(batch.created_at)}, modelo {batch.model_used},{" "}
              {responseFormatLabel(batch.response_format)}
            </p>
            <BatchOutcome batch={batch} />
          </li>
        ))}
      </ul>
    </section>
  );
}
