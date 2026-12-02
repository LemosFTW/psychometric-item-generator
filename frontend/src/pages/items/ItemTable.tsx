import { useState, type ReactNode } from "react";

import type { Construct, Item } from "../../api/types";
import { Bubble } from "../../components/Bubble";
import { ITEM_MARKS } from "../../components/itemMarks";
import { type Messages, useT } from "../../i18n/messages";

type Direction = "ascending" | "descending";

interface Column {
  key: string;
  label: string;
  /** The value the column is sorted by. */
  sortValue: (item: Item) => string | number;
  render: (item: Item) => ReactNode;
}

const STATUS_ORDER = ["pending", "approved", "discarded"];

const collator = new Intl.Collator("pt-BR", { numeric: true, sensitivity: "base" });

function compare(a: string | number, b: string | number): number {
  return typeof a === "number" && typeof b === "number"
    ? a - b
    : collator.compare(String(a), String(b));
}

function columns(constructs: Construct[], t: Messages): Column[] {
  const labels = t.items.columns;
  const constructOf = (item: Item) => constructs.find((c) => c.id === item.construct_id);
  return [
    {
      key: "code",
      label: labels.code,
      sortValue: (item) => item.code,
      render: (item) => <span className="item-code">{item.code}</span>,
    },
    {
      key: "construct",
      label: labels.construct,
      sortValue: (item) => constructOf(item)?.acronym ?? "",
      render: (item) => {
        const construct = constructOf(item);
        return construct ? <abbr title={construct.name}>{construct.acronym}</abbr> : "–";
      },
    },
    {
      key: "text",
      label: labels.text,
      sortValue: (item) => item.text,
      render: (item) => (
        <>
          {item.text}
          {item.is_edited && <span className="item-table-note">{t.items.edited}</span>}
        </>
      ),
    },
    {
      key: "reversed",
      label: labels.reversed,
      sortValue: (item) => (item.is_reversed ? 1 : 0),
      render: (item) => (item.is_reversed ? t.common.yes : t.common.no),
    },
    {
      key: "batch",
      label: labels.batch,
      sortValue: (item) => item.batch_id,
      render: (item) => item.batch_id,
    },
    {
      key: "status",
      label: labels.status,
      sortValue: (item) => STATUS_ORDER.indexOf(item.status),
      render: (item) => (
        <>
          <span className="item-table-status">
            <Bubble mark={ITEM_MARKS[item.status]} />
            {t.common.itemStatus[item.status]}
          </span>
          {item.duplicate_of_code && (
            <span className="item-table-note">{t.items.duplicateOf(item.duplicate_of_code)}</span>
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
  const t = useT();
  const cols = columns(constructs, t);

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
      <table className="item-table" aria-label={t.items.listLabel}>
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
