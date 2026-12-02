import { useState } from "react";

import type { Construct, Item, ItemStatus, ItemUpdate } from "../../api/types";
import { ChoiceDialog } from "../../components/ChoiceDialog";
import { ItemLine } from "../../components/ItemLine";
import { DECISIONS } from "./decisions";
import { useT } from "../../i18n/messages";

interface ItemReviewRowProps {
  item: Item;
  constructs: Construct[];
  /** Items this one may be marked as a duplicate of: same scale, not duplicates themselves. */
  originals: Item[];
  showConstruct: boolean;
  busy: boolean;
  /** Whether the item's actions are showing; only one item is open at a time. */
  open: boolean;
  onToggle: () => void;
  /** Whether the text editor is showing (the list opens it from the keyboard too). */
  editing: boolean;
  onEditingChange: (editing: boolean) => void;
  /** Approve, discard or return to pending; the list then moves on to the next item. */
  onDecide: (status: ItemStatus) => void;
  onChange: (changes: ItemUpdate) => void;
}

/**
 * One item under review (Tarefa 6, steps 3 to 6). Closed, it shows only the item and its
 * marks; clicking the text opens the actions of RF07.
 */
export function ItemReviewRow(props: ItemReviewRowProps) {
  const { item, constructs, originals, showConstruct, busy, open, editing } = props;
  const { onToggle, onEditingChange, onDecide, onChange } = props;
  const t = useT();
  const i = t.items;
  const [draft, setDraft] = useState(item.text);
  const [dialog, setDialog] = useState<"duplicate" | "move" | null>(null);
  const construct = constructs.find((candidate) => candidate.id === item.construct_id);
  const otherConstructs = constructs.filter((candidate) => candidate.id !== item.construct_id);
  const duplicateChoices = originals
    .filter((original) => original.id !== item.id)
    .map((original) => ({ value: original.id, label: `${original.code}: ${original.text}` }));
  const panelId = `item-actions-${item.id}`;
  const hasTags =
    (showConstruct && construct !== undefined) ||
    item.is_reversed ||
    item.duplicate_of_code !== null ||
    item.is_edited;

  function saveText() {
    onChange({ text: draft });
    onEditingChange(false);
  }

  return (
    <ItemLine item={item} toggle={{ open, controls: panelId, onToggle }}>
      {(hasTags || open) && (
        <div className="item-extra">
          <p className="item-tags">
            {showConstruct && construct && <span>{construct.acronym}</span>}
            {item.is_reversed && <span>{i.reversed}</span>}
            {item.duplicate_of_code && (
              <span data-tag="duplicate">{i.duplicateOf(item.duplicate_of_code)}</span>
            )}
            {item.is_edited && (
              <span title={i.originalText(item.original_text)}>{i.editedTag}</span>
            )}
          </p>

          {open && editing && (
            <div className="field">
              <label htmlFor={`text-${item.id}`}>{i.itemText(item.code)}</label>
              <textarea
                id={`text-${item.id}`}
                value={draft}
                // The editor opens on request, so the focus goes straight to it.
                // eslint-disable-next-line jsx-a11y/no-autofocus
                autoFocus
                onChange={(event) => setDraft(event.target.value)}
                onKeyDown={(event) => {
                  if (event.key === "Escape") {
                    event.stopPropagation();
                    setDraft(item.text);
                    onEditingChange(false);
                  }
                }}
              />
              <p className="field-hint">{i.originalText(item.original_text)}</p>
              <div className="actions">
                <button
                  type="button"
                  className="button button-small button-primary"
                  disabled={busy || !draft.trim()}
                  onClick={saveText}
                >
                  {i.saveText}
                </button>
                <button
                  type="button"
                  className="button button-small"
                  onClick={() => {
                    setDraft(item.text);
                    onEditingChange(false);
                  }}
                >
                  {t.common.cancel}
                </button>
              </div>
            </div>
          )}

          {open && (
            <div
              id={panelId}
              className="item-actions"
              aria-label={i.actions(item.code)}
              role="group"
            >
              <div className="decisions">
                {DECISIONS.filter((decision) => decision.status !== item.status).map((decision) => (
                  <button
                    key={decision.status}
                    type="button"
                    className="button button-small"
                    disabled={busy}
                    aria-keyshortcuts={decision.key}
                    onClick={() => onDecide(decision.status)}
                  >
                    {i.decisions[decision.status]}
                    <kbd aria-hidden="true">{decision.key}</kbd>
                  </button>
                ))}
              </div>
              <label className="choice">
                <input
                  type="checkbox"
                  checked={item.is_reversed}
                  disabled={busy}
                  onChange={(event) => onChange({ is_reversed: event.target.checked })}
                />
                {i.reversed}
              </label>
              {!editing && (
                <button
                  type="button"
                  className="link-button"
                  aria-keyshortcuts="E"
                  onClick={() => {
                    setDraft(item.text);
                    onEditingChange(true);
                  }}
                >
                  {i.edit}
                </button>
              )}
              {item.duplicate_of_id === null ? (
                <button
                  type="button"
                  className="link-button"
                  onClick={() => setDialog("duplicate")}
                >
                  {i.markDuplicate}
                </button>
              ) : (
                <button
                  type="button"
                  className="link-button"
                  disabled={busy}
                  onClick={() => onChange({ duplicate_of_id: null })}
                >
                  {i.unmarkDuplicate}
                </button>
              )}
              <button type="button" className="link-button" onClick={() => setDialog("move")}>
                {i.move}
              </button>
            </div>
          )}
        </div>
      )}

      <ChoiceDialog
        open={dialog === "duplicate"}
        title={i.duplicateDialog.title(item.code)}
        label={i.duplicateDialog.label}
        choices={duplicateChoices}
        confirmLabel={i.duplicateDialog.confirm}
        emptyText={i.duplicateDialog.empty}
        onCancel={() => setDialog(null)}
        onConfirm={(originalId) => {
          setDialog(null);
          onChange({ duplicate_of_id: originalId });
        }}
      />
      <ChoiceDialog
        open={dialog === "move"}
        title={i.moveDialog.title(item.code)}
        label={i.moveDialog.label}
        choices={otherConstructs.map((target) => ({
          value: target.id,
          label: `${target.acronym} – ${target.name}`,
        }))}
        confirmLabel={i.moveDialog.confirm}
        emptyText={i.moveDialog.empty}
        onCancel={() => setDialog(null)}
        onConfirm={(constructId) => {
          setDialog(null);
          onChange({ construct_id: constructId });
        }}
      />
    </ItemLine>
  );
}
