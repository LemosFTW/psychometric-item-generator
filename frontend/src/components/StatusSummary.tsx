import type { Item, ItemStatus } from "../api/types";
import { ITEM_STATUS_LABELS } from "../i18n/labels";
import { Bubble } from "./Bubble";
import { ITEM_MARKS } from "./itemMarks";

const STATUSES = Object.keys(ITEM_STATUS_LABELS) as ItemStatus[];

/** "1 item" or "12 itens". */
function itemCount(count: number): string {
  return count === 1 ? "1 item" : `${count} itens`;
}

interface StatusSummaryProps {
  items: Item[];
  /** With `onSelect`, each status is a filter button and this is the one pressed. */
  selected?: ItemStatus;
  onSelect?: (status: ItemStatus | undefined) => void;
}

/**
 * How many items are in each review status, next to the status's bubble. It is also the
 * legend of the bubbles. Given `onSelect`, it filters the list by status.
 */
export function StatusSummary({ items, selected, onSelect }: StatusSummaryProps) {
  const counts = STATUSES.map((status) => ({
    status,
    count: items.filter((item) => item.status === status).length,
  }));

  if (!onSelect) {
    return (
      <p className="status-summary">
        <span className="status-summary-total">{itemCount(items.length)}</span>
        {counts.map(({ status, count }) => (
          <span key={status} className="status-summary-entry">
            <Bubble mark={ITEM_MARKS[status]} />
            {ITEM_STATUS_LABELS[status]} {count}
          </span>
        ))}
      </p>
    );
  }

  return (
    <div className="status-summary" role="group" aria-label="Filtrar por situação">
      <button
        type="button"
        className="status-summary-entry status-summary-total"
        aria-pressed={selected === undefined}
        onClick={() => onSelect(undefined)}
      >
        Todos {items.length}
      </button>
      {counts.map(({ status, count }) => (
        <button
          key={status}
          type="button"
          className="status-summary-entry"
          aria-pressed={selected === status}
          onClick={() => onSelect(selected === status ? undefined : status)}
        >
          <Bubble mark={ITEM_MARKS[status]} />
          {ITEM_STATUS_LABELS[status]} {count}
        </button>
      ))}
    </div>
  );
}
