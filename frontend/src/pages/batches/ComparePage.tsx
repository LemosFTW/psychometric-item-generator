import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";

import type { BatchComparison, Item, ItemUpdate } from "../../api/types";
import { ItemLine } from "../../components/ItemLine";
import { PageHeader } from "../../components/PageHeader";
import { ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useComparison } from "../../hooks/useBatches";
import { useUpdateItem } from "../../hooks/useItems";
import { useNumberParam } from "../../lib/useNumberParam";
import { DECISIONS } from "../items/decisions";
import { BatchParameters } from "./BatchParameters";
import { Breadcrumbs } from "../../components/Breadcrumbs";
import { useTrail } from "../../hooks/useTrail";

type ComparedBatch = BatchComparison["first"];

/** What the item rows of both columns share: the pairing in progress and the links. */
interface PairingState {
  /** The item being marked as a duplicate; its original is picked in the other column. */
  pairing: Item | null;
  /** Ids lit up together while the pointer or focus is on one of a linked pair. */
  highlighted: ReadonlySet<number>;
  busy: boolean;
  /** The item whose actions are showing; clicking an item's text opens it. */
  openId: number | null;
  toggle: (item: Item) => void;
  /** Codes of the items that repeat each item, across both batches. */
  repeatedBy: ReadonlyMap<number, string[]>;
  startPairing: (item: Item) => void;
  highlight: (item: Item | null) => void;
  change: (item: Item, changes: ItemUpdate) => void;
}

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
  const comparison = useComparison(scaleId, constructId, first, second);
  const trail = useTrail(scaleId, constructId);
  const update = useUpdateItem(scaleId);
  const [pairing, setPairing] = useState<Item | null>(null);
  const [hovered, setHovered] = useState<Item | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);

  const items = comparison.data
    ? [...comparison.data.first.items, ...comparison.data.second.items]
    : [];
  const repeatedBy = new Map<number, string[]>();
  for (const item of items) {
    if (item.duplicate_of_id !== null) {
      repeatedBy.set(item.duplicate_of_id, [
        ...(repeatedBy.get(item.duplicate_of_id) ?? []),
        item.code,
      ]);
    }
  }
  // Only pairs that span the two batches; a duplicate inside one batch is not counted.
  const batchOf = new Map(items.map((item) => [item.id, item.batch_id]));
  const pairCount = items.filter((item) => {
    const originalBatch =
      item.duplicate_of_id === null ? undefined : batchOf.get(item.duplicate_of_id);
    return originalBatch !== undefined && originalBatch !== item.batch_id;
  }).length;

  // Esc leaves the pairing without marking anything.
  useEffect(() => {
    if (!pairing) {
      return;
    }
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setPairing(null);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [pairing]);

  const state: PairingState = {
    pairing,
    highlighted: linkedIds(hovered, items),
    busy: update.isPending,
    openId,
    toggle: (item) => setOpenId((current) => (current === item.id ? null : item.id)),
    repeatedBy,
    startPairing: (item) => {
      setOpenId(null);
      setPairing(item);
    },
    highlight: setHovered,
    change: (item, changes) => {
      setPairing(null);
      update.mutate({ itemId: item.id, changes });
    },
  };

  return (
    <section className="page" aria-labelledby="compare-title">
      <PageHeader
        title="Comparar lotes"
        titleId="compare-title"
        context={<Breadcrumbs crumbs={trail} />}
      />
      {comparison.isPending && <LoadingNotice>Carregando lotes…</LoadingNotice>}
      {comparison.isError && <ErrorNotice error={comparison.error} />}
      {update.isError && <ErrorNotice error={update.error} />}
      {comparison.data && (
        <>
          <div className="pairing-bar" role="status">
            {pairing ? (
              <>
                <span>
                  Escolha na outra coluna o item que <strong>{pairing.code}</strong> repete.
                </span>
                <button
                  type="button"
                  className="button button-small"
                  onClick={() => setPairing(null)}
                >
                  Cancelar
                </button>
              </>
            ) : (
              <span>
                {pairCount === 0
                  ? "Nenhum item marcado como duplicado entre os dois lotes."
                  : pairCount === 1
                    ? "1 item marcado como duplicado entre os dois lotes."
                    : `${pairCount} itens marcados como duplicados entre os dois lotes.`}
              </span>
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

/**
 * The item and everything it is linked to: its original and the items that repeat it.
 *
 * Steps:
 *   1. Nothing under the pointer or focus: nothing lit.
 *   2. Light the item, its original (if any) and every item marked as repeating it.
 */
function linkedIds(item: Item | null, items: Item[]): ReadonlySet<number> {
  // 1.
  if (!item) {
    return new Set();
  }
  // 2.
  const ids = new Set([item.id]);
  if (item.duplicate_of_id !== null) {
    ids.add(item.duplicate_of_id);
  }
  for (const other of items) {
    if (other.duplicate_of_id === item.id) {
      ids.add(other.id);
    }
  }
  return ids;
}

function ComparedColumn(props: {
  batch: ComparedBatch;
  other: ComparedBatch;
  state: PairingState;
}) {
  const { batch, other, state } = props;
  // While pairing, this column offers originals only if the item being paired is in the other.
  const offersOriginals =
    state.pairing !== null && other.items.some((item) => item.id === state.pairing?.id);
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
                <span data-tag="duplicate">Duplicado de {item.duplicate_of_code}</span>
              )}
              {repeatedBy.length > 0 && <span>Repetido em {repeatedBy.join(", ")}</span>}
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
                É o original de {state.pairing.code}
              </button>
            </div>
          )}
          {open && (
            <div
              id={panelId}
              className="item-actions"
              role="group"
              aria-label={`Ações do item ${item.code}`}
            >
              <div className="decisions">
                {DECISIONS.filter((decision) => decision.status !== item.status).map((decision) => (
                  <button
                    key={decision.status}
                    type="button"
                    className="button button-small"
                    disabled={state.busy}
                    onClick={() => state.change(item, { status: decision.status })}
                  >
                    {decision.label}
                  </button>
                ))}
              </div>
              {item.duplicate_of_id === null ? (
                <button
                  type="button"
                  className="link-button"
                  onClick={() => state.startPairing(item)}
                >
                  Marcar como duplicado
                </button>
              ) : (
                <button
                  type="button"
                  className="link-button"
                  disabled={state.busy}
                  onClick={() => state.change(item, { duplicate_of_id: null })}
                >
                  Desmarcar duplicado
                </button>
              )}
            </div>
          )}
        </div>
      )}
    </ItemLine>
  );
}
