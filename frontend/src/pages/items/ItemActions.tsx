import type { Item, ItemStatus } from "../../api/types";
import { useT } from "../../i18n/messages";
import { DECISIONS } from "./decisions";

/**
 * Approve, discard or return to pending (RF07): one button per decision the item is not in
 * yet. With `withShortcuts`, each button shows its key, for the review list's keyboard flow.
 */
export function DecisionButtons(props: {
  item: Item;
  busy: boolean;
  withShortcuts?: boolean;
  onDecide: (status: ItemStatus) => void;
}) {
  const { item, busy, withShortcuts = false, onDecide } = props;
  const t = useT();
  return (
    <div className="decisions">
      {DECISIONS.filter((decision) => decision.status !== item.status).map((decision) => (
        <button
          key={decision.status}
          type="button"
          className="button button-small"
          disabled={busy}
          aria-keyshortcuts={withShortcuts ? decision.key : undefined}
          onClick={() => onDecide(decision.status)}
        >
          {t.items.decisions[decision.status]}
          {withShortcuts && <kbd aria-hidden="true">{decision.key}</kbd>}
        </button>
      ))}
    </div>
  );
}

/**
 * "Marcar como duplicado" for an item that is not a duplicate, "Desmarcar duplicado" for one
 * that is. Marking only starts the choice of the original (a dialog, or a click in the other
 * column), so it is never disabled; unmarking saves at once.
 */
export function DuplicateToggle(props: {
  item: Item;
  busy: boolean;
  onMark: () => void;
  onUnmark: () => void;
}) {
  const { item, busy, onMark, onUnmark } = props;
  const t = useT();
  return item.duplicate_of_id === null ? (
    <button type="button" className="link-button" onClick={onMark}>
      {t.items.markDuplicate}
    </button>
  ) : (
    <button type="button" className="link-button" disabled={busy} onClick={onUnmark}>
      {t.items.unmarkDuplicate}
    </button>
  );
}
