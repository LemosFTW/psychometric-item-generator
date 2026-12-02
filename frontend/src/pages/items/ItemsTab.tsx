import { Link, useLocation, useSearchParams } from "react-router-dom";

import type { ItemStatus } from "../../api/types";
import { Field } from "../../components/Field";
import { EmptyNotice, ErrorNotice, LoadingNotice } from "../../components/QueryNotice";
import { useConstructs } from "../../hooks/useConstructs";
import { useItems, useUpdateItem } from "../../hooks/useItems";
import { ITEM_STATUS_LABELS } from "../../i18n/labels";
import { useReturnTo } from "../../lib/returnTo";
import { useNumberParam } from "../../lib/useNumberParam";
import { ItemReviewRow } from "./ItemReviewRow";
import { ItemTable } from "./ItemTable";
import { StatusSummary } from "../../components/StatusSummary";
import { useReviewSelection } from "./useReviewSelection";
import { Term } from "../../components/Term";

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
  const location = useLocation();
  const returnTo = useReturnTo();
  const filters = {
    constructId: numberFilter(search.get("construto")),
    batchId: numberFilter(search.get("lote")),
    status: (STATUSES as string[]).includes(search.get("situacao") ?? "")
      ? (search.get("situacao") as ItemStatus)
      : undefined,
  };
  // The status filter is applied here, so the summary can count every status.
  const items = useItems(scaleId, { constructId: filters.constructId, batchId: filters.batchId });
  const shown = (items.data ?? []).filter(
    (item) => filters.status === undefined || item.status === filters.status,
  );
  // Every item of the scale: the batch filter's options and the possible originals.
  const allItems = useItems(scaleId);
  const constructs = useConstructs(scaleId);
  const update = useUpdateItem(scaleId);
  const asTable = search.get("visao") === "tabela";
  const review = useReviewSelection(shown, (item, status) =>
    update.mutate({ itemId: item.id, changes: { status } }),
  );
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
      // Keep the router state, so the way back survives a change of filter.
      { replace: true, state: location.state as unknown },
    );
  }

  return (
    <section className="page" aria-labelledby="items-title">
      {returnTo && (
        <p>
          <Link className="button button-small" to={returnTo.path}>
            <span aria-hidden="true">←</span> {returnTo.label}
          </Link>
        </p>
      )}
      <div className="items-header">
        <div className="page-title-term">
          <h2 id="items-title" className="page-section-title">
            Itens
          </h2>
          <Term id="revisao" />
        </div>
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
          <StatusSummary
            items={items.data}
            selected={filters.status}
            onSelect={(status) => setFilter("situacao", status ?? "")}
          />
          <p role="status" className="visually-hidden">
            {shown.length === 1 ? "1 item" : `${shown.length} itens`}
          </p>
          {shown.length === 0 ? (
            <EmptyNotice>Nenhum item nesta situação.</EmptyNotice>
          ) : asTable ? (
            <ItemTable items={shown} constructs={constructs.data ?? []} />
          ) : (
            <>
              <p className="record-meta review-hint">
                Clique num item para ver as ações. Pelo teclado: <kbd>↑</kbd> <kbd>↓</kbd> para
                andar entre os itens, <kbd>A</kbd> aprovar, <kbd>D</kbd> descartar, <kbd>P</kbd>{" "}
                voltar para pendente, <kbd>E</kbd> editar e <kbd>Esc</kbd> fechar.
              </p>
              <ol className="record-list" aria-label="Itens da escala">
                {shown.map((item) => (
                  <ItemReviewRow
                    key={item.id}
                    item={item}
                    constructs={constructs.data ?? []}
                    originals={originals}
                    // The construct tag only tells items apart when several constructs are listed.
                    showConstruct={
                      filters.constructId === undefined && (constructs.data?.length ?? 0) > 1
                    }
                    busy={update.isPending}
                    open={review.openId === item.id}
                    onToggle={() => review.toggle(item)}
                    editing={review.editingId === item.id}
                    onEditingChange={(editing) => review.setEditing(item, editing)}
                    onDecide={(status) => review.decide(item, status)}
                    onChange={(changes) => update.mutate({ itemId: item.id, changes })}
                  />
                ))}
              </ol>
            </>
          )}
        </>
      )}
    </section>
  );
}
