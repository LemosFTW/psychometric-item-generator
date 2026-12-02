import { useSearchParams } from "react-router-dom";

import type { ItemStatus } from "../../api/types";
import { Field } from "../../components/Field";
import { EmptyNotice, ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useConstructs } from "../../hooks/useConstructs";
import { useItems, useUpdateItem } from "../../hooks/useItems";
import { ITEM_STATUS_LABELS } from "../../i18n/labels";
import { useNumberParam } from "../../lib/useNumberParam";
import { ItemReviewRow } from "./ItemReviewRow";
import { ItemTable } from "./ItemTable";

const STATUSES = Object.keys(ITEM_STATUS_LABELS) as ItemStatus[];

/** Read a numeric filter from the address; empty or invalid means "all". */
function numberFilter(value: string | null): number | undefined {
  const number = Number(value);
  return value && Number.isInteger(number) ? number : undefined;
}

/**
 * Aba Itens (Tarefa 6): every item of the scale, filtered by construct, batch and status,
 * shown as the review list or as a sortable table ("?visao=tabela"). The filters and the
 * view live in the address, so a link such as "?lote=12" opens one batch's items.
 */
export function ItemsTab() {
  const scaleId = useNumberParam("scaleId");
  const [search, setSearch] = useSearchParams();
  const filters = {
    constructId: numberFilter(search.get("construto")),
    batchId: numberFilter(search.get("lote")),
    status: (STATUSES as string[]).includes(search.get("situacao") ?? "")
      ? (search.get("situacao") as ItemStatus)
      : undefined,
  };
  const items = useItems(scaleId, filters);
  // Every item of the scale: the batch filter's options and the possible originals.
  const allItems = useItems(scaleId);
  const constructs = useConstructs(scaleId);
  const update = useUpdateItem(scaleId);
  const asTable = search.get("visao") === "tabela";
  const batchIds = [...new Set(allItems.data?.map((item) => item.batch_id))].sort((a, b) => a - b);
  const originals = allItems.data?.filter((item) => item.duplicate_of_id === null) ?? [];

  function setFilter(name: string, value: string) {
    setSearch(
      (current) => {
        const next = new URLSearchParams(current);
        if (value) {
          next.set(name, value);
        } else {
          next.delete(name);
        }
        return next;
      },
      { replace: true },
    );
  }

  return (
    <section className="page" aria-labelledby="items-title">
      <div className="items-header">
        <h2 id="items-title" className="page-section-title">
          Itens
        </h2>
        <div className="view-switch" role="group" aria-label="Visualização">
          <button
            type="button"
            className="view-switch-option"
            aria-pressed={!asTable}
            onClick={() => setFilter("visao", "")}
          >
            Lista
          </button>
          <button
            type="button"
            className="view-switch-option"
            aria-pressed={asTable}
            onClick={() => setFilter("visao", "tabela")}
          >
            Tabela
          </button>
        </div>
      </div>
      <div className="filters" role="search" aria-label="Filtrar itens">
        <Field label="Construto">
          {({ inputId }) => (
            <select
              id={inputId}
              value={search.get("construto") ?? ""}
              onChange={(event) => setFilter("construto", event.target.value)}
            >
              <option value="">Todos</option>
              {constructs.data?.map((construct) => (
                <option key={construct.id} value={construct.id}>
                  {construct.acronym} – {construct.name}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Lote">
          {({ inputId }) => (
            <select
              id={inputId}
              value={search.get("lote") ?? ""}
              onChange={(event) => setFilter("lote", event.target.value)}
            >
              <option value="">Todos</option>
              {batchIds.map((batchId) => (
                <option key={batchId} value={batchId}>
                  Lote {batchId}
                </option>
              ))}
            </select>
          )}
        </Field>
        <Field label="Situação">
          {({ inputId }) => (
            <select
              id={inputId}
              value={filters.status ?? ""}
              onChange={(event) => setFilter("situacao", event.target.value)}
            >
              <option value="">Todas</option>
              {STATUSES.map((status) => (
                <option key={status} value={status}>
                  {ITEM_STATUS_LABELS[status]}
                </option>
              ))}
            </select>
          )}
        </Field>
      </div>

      {update.isError && <ErrorNotice error={update.error} />}
      {items.isPending && <LoadingNotice>Carregando itens…</LoadingNotice>}
      {items.isError && <ErrorNotice error={items.error} />}
      {items.data?.length === 0 && (
        <EmptyNotice>
          Nenhum item com estes filtros. Gere lotes nos construtos ou mude os filtros.
        </EmptyNotice>
      )}
      {items.data && items.data.length > 0 && (
        <>
          <p role="status" className="record-meta">
            {items.data.length === 1 ? "1 item" : `${items.data.length} itens`}
          </p>
          {asTable ? (
            <ItemTable items={items.data} constructs={constructs.data ?? []} />
          ) : (
            <ol className="record-list" aria-label="Itens da escala">
              {items.data.map((item) => (
                <ItemReviewRow
                  key={item.id}
                  item={item}
                  constructs={constructs.data ?? []}
                  originals={originals}
                  showConstruct={filters.constructId === undefined}
                  busy={update.isPending}
                  onChange={(changes) => update.mutate({ itemId: item.id, changes })}
                />
              ))}
            </ol>
          )}
        </>
      )}
    </section>
  );
}
