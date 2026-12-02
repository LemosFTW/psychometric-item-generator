import { useState, type ReactNode } from "react";

import type { Construct, Item } from "../../api/types";
import { Bubble } from "../../components/Bubble";
import { ITEM_MARKS } from "../../components/itemMarks";
import { ITEM_STATUS_LABELS, responseFormatLabel } from "../../i18n/labels";

type Direction = "ascending" | "descending";

interface Column {
  key: string;
  label: string;
  /** The value the column is sorted by. */
  sortValue: (item: Item) => string | number;
  render: (item: Item) => ReactNode;
}

const STATUS_ORDER = Object.keys(ITEM_STATUS_LABELS);

const collator = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });

function compare(a: string | number, b: string | number): number {
  return typeof a === "number" && typeof b === "number"
    ? a - b
    : collator.compare(String(a), String(b));
}

function columns(constructs: Construct[]): Column[] {
  const constructOf = (item: Item) => constructs.find((c) => c.id === item.construct_id);
  return [
    {
      key: "code",
      label: "Código",
      sortValue: (item) => item.code,
      render: (item) => <span className="item-code">{item.code}</span>,
    },
    {
      key: "construct",
      label: "Construto",
      sortValue: (item) => constructOf(item)?.acronym ?? "",
      render: (item) => {
        const construct = constructOf(item);
        return construct ? <abbr title={construct.name}>{construct.acronym}</abbr> : "–";
      },
    },
    {
      key: "text",
      label: "Texto",
      sortValue: (item) => item.text,
      render: (item) => (
        <>
          {item.text}
          {item.is_edited && <span className="item-table-note">editado</span>}
        </>
      ),
    },
    {
      key: "reversed",
      label: "Invertido",
      sortValue: (item) => (item.is_reversed ? 1 : 0),
      render: (item) => (item.is_reversed ? "Sim" : "Não"),
    },
    {
      key: "format",
      label: "Formato",
      sortValue: (item) => responseFormatLabel(item.response_format),
      render: (item) => responseFormatLabel(item.response_format),
    },
    {
      key: "batch",
      label: "Lote",
      sortValue: (item) => item.batch_id,
      render: (item) => item.batch_id,
    },
    {
      key: "status",
      label: "Situação",
      sortValue: (item) => STATUS_ORDER.indexOf(item.status),
      render: (item) => (
        <>
          <span className="item-table-status">
            <Bubble mark={ITEM_MARKS[item.status]} />
            {ITEM_STATUS_LABELS[item.status]}
          </span>
          {item.duplicate_of_code && (
            <span className="item-table-note">Duplicado de {item.duplicate_of_code}</span>
          )}
        </>
      ),
    },
  ];
}

/**
 * Every item at a glance (Tarefa 6): one row per item with the columns of the export,
 * sortable by any column. Read-only: the review actions stay in the list view.
 */
export function ItemTable({ items, constructs }: { items: Item[]; constructs: Construct[] }) {
  const [sort, setSort] = useState<{ key: string; direction: Direction } | null>(null);
  const cols = columns(constructs);

  /**
   * Steps:
   *   1. No sort chosen: keep the server's order (by construct, then generation).
   *   2. Otherwise sort a copy by the chosen column; ties keep the server's order.
   */
  function sortedItems(): Item[] {
    // 1.
    const column = cols.find((col) => col.key === sort?.key);
    if (!sort || !column) {
      return items;
    }
    // 2.
    const sign = sort.direction === "ascending" ? 1 : -1;
    return [...items].sort((a, b) => sign * compare(column.sortValue(a), column.sortValue(b)));
  }

  function toggle(key: string) {
    setSort((current) =>
      current?.key === key && current.direction === "ascending"
        ? { key, direction: "descending" }
        : { key, direction: "ascending" },
    );
  }

  return (
    <div className="item-table-wrapper">
      <table className="item-table" aria-label="Itens da escala">
        <thead>
          <tr>
            {cols.map((col) => (
              <th
                key={col.key}
                scope="col"
                aria-sort={sort?.key === col.key ? sort.direction : undefined}
                data-column={col.key}
              >
                <button type="button" className="item-table-sort" onClick={() => toggle(col.key)}>
                  {col.label}
                  <span aria-hidden="true" className="item-table-arrow">
                    {sort?.key === col.key ? (sort.direction === "ascending" ? "▲" : "▼") : ""}
                  </span>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {sortedItems().map((item) => (
            <tr key={item.id} data-status={item.status}>
              {cols.map((col) => (
                <td key={col.key} data-column={col.key}>
                  {col.render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
