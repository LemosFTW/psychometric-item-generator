import { useSearchParams } from "react-router-dom";

import type { BatchComparison, Item } from "../../api/types";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { ItemLine } from "../../components/ItemLine";
import { PageHeader } from "../../components/PageHeader";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useComparison } from "../../hooks/useBatches";
import { useUpdateItem } from "../../hooks/useItems";
import { useTrail } from "../../hooks/useTrail";
import { useT } from "../../i18n/messages";
import { useNumberParam } from "../../lib/useNumberParam";
import { DecisionButtons, DuplicateToggle } from "../items/ItemActions";
import { BatchParameters } from "./BatchParameters";
import { crossBatchPairCount } from "./pairing";
import { type PairingState, useComparePairing } from "./useComparePairing";

type ComparedBatch = BatchComparison["first"];

/**
 * Comparar lotes (Tarefa 7): items, model, parameters and prompt of each, side by side.
 * Items repeated across the two batches can be paired here: "Marcar como duplicado" on
 * one item, then "É o original" on the item it repeats in the other column.
 */
export function ComparePage() {
  const scaleId = useNumberParam("scaleId");
  const constructId = useNumberParam("constructId");
  const [search] = useSearchParams();
  const first = Number(search.get("primeiro")) || null;
  const second = Number(search.get("segundo")) || null;
  const t = useT();
  const c = t.batches.comparison;
  const comparison = useComparison(scaleId, constructId, first, second);
  const trail = useTrail(scaleId, constructId);
  const update = useUpdateItem(scaleId);
  const items = comparison.data
    ? [...comparison.data.first.items, ...comparison.data.second.items]
    : [];
  const state = useComparePairing(items, update.isPending, (item, changes) =>
    update.mutate({ itemId: item.id, changes }),
  );
  const { pairing } = state;

  return (
    <section className="page" aria-labelledby="compare-title">
      <PageHeader
        title={c.title}
        titleId="compare-title"
        context={<Breadcrumbs crumbs={trail} />}
      />
      {comparison.isPending && <LoadingNotice>{t.batches.loadingList}</LoadingNotice>}
      {comparison.isError && <ErrorNotice error={comparison.error} />}
      {update.isError && <ErrorNotice error={update.error} />}
      {comparison.data && (
        <>
          <div className="pairing-bar" role="status">
            {pairing ? (
              <>
                <span>
                  {c.choose(pairing.code).before}
                  <strong>{pairing.code}</strong>
                  {c.choose(pairing.code).after}
                </span>
                <button type="button" className="button button-small" onClick={state.cancelPairing}>
                  {t.common.cancel}
                </button>
              </>
            ) : (
              <span>{c.pairs(crossBatchPairCount(items))}</span>
            )}
          </div>
          <div className="comparison">
            <ComparedColumn
              batch={comparison.data.first}
              other={comparison.data.second}
              state={state}
            />
            <ComparedColumn
              batch={comparison.data.second}
              other={comparison.data.first}
              state={state}
            />
          </div>
        </>
      )}
    </section>
  );
}

function ComparedColumn(props: {
  batch: ComparedBatch;
  other: ComparedBatch;
  state: PairingState;
}) {
  const { batch, other, state } = props;
  const t = useT();
  // While pairing, this column offers originals only if the item being paired is in the other.
  const offersOriginals =
    state.pairing !== null && other.items.some((item) => item.id === state.pairing?.id);
  return (
    <section aria-labelledby={`batch-${batch.id}`}>
      <h2 id={`batch-${batch.id}`} className="page-section-title">
        {t.batches.batch(batch.id)}
      </h2>
      <BatchParameters batch={batch} />
      <details>
        <summary>{t.batches.page.prompt}</summary>
        <pre className="preformatted">{batch.prompt}</pre>
      </details>
      <ol className="record-list" aria-label={`${t.batches.page.items} ${batch.id}`}>
        {batch.items.map((item) => (
          <ComparedItem
            key={item.id}
            item={item}
            canBeOriginal={offersOriginals && item.duplicate_of_id === null}
            state={state}
          />
        ))}
      </ol>
    </section>
  );
}

function ComparedItem(props: { item: Item; canBeOriginal: boolean; state: PairingState }) {
  const { item, canBeOriginal, state } = props;
  const t = useT();
  const repeatedBy = state.repeatedBy.get(item.id) ?? [];
  const isPairing = state.pairing?.id === item.id;
  const open = state.openId === item.id && !state.pairing;
  const panelId = `compare-actions-${item.id}`;
  return (
    <ItemLine
      item={item}
      toggle={{ open, controls: panelId, onToggle: () => state.toggle(item) }}
      data-highlighted={state.highlighted.has(item.id) || undefined}
      data-pairing={isPairing || undefined}
      onMouseEnter={() => state.highlight(item)}
      onMouseLeave={() => state.highlight(null)}
      onFocus={() => state.highlight(item)}
      onBlur={() => state.highlight(null)}
    >
      {(item.duplicate_of_code !== null || repeatedBy.length > 0 || open || canBeOriginal) && (
        <div className="item-extra">
          {(item.duplicate_of_code !== null || repeatedBy.length > 0) && (
            <p className="item-tags">
              {item.duplicate_of_code && (
                <span data-tag="duplicate">{t.items.duplicateOf(item.duplicate_of_code)}</span>
              )}
              {repeatedBy.length > 0 && (
                <span>{t.batches.comparison.repeatedIn(repeatedBy.join(", "))}</span>
              )}
            </p>
          )}
          {canBeOriginal && state.pairing && (
            <div className="item-actions">
              <button
                type="button"
                className="button button-small button-primary"
                disabled={state.busy}
                onClick={() =>
                  state.pairing && state.change(state.pairing, { duplicate_of_id: item.id })
                }
              >
                {t.batches.comparison.isOriginalOf(state.pairing.code)}
              </button>
            </div>
          )}
          {open && (
            <div
              id={panelId}
              className="item-actions"
              role="group"
              aria-label={t.items.actions(item.code)}
            >
              <DecisionButtons
                item={item}
                busy={state.busy}
                onDecide={(status) => state.change(item, { status })}
              />
              <DuplicateToggle
                item={item}
                busy={state.busy}
                onMark={() => state.startPairing(item)}
                onUnmark={() => state.change(item, { duplicate_of_id: null })}
              />
            </div>
          )}
        </div>
      )}
    </ItemLine>
  );
}
