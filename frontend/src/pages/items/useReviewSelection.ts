import { useEffect, useState } from "react";

import type { Item, ItemStatus } from "../../api/types";
import { itemToggleId } from "../../components/itemToggle";
import { DECISIONS } from "./decisions";

interface ReviewSelection {
  /** The item whose actions are showing, if any. */
  openId: number | null;
  /** The item whose text editor is showing, if any. */
  editingId: number | null;
  toggle: (item: Item) => void;
  setEditing: (item: Item, editing: boolean) => void;
  /** Apply a decision to an item, then open the next one. */
  decide: (item: Item, status: ItemStatus) => void;
}

/** Keys that typing must never trigger: the focus is in a field or a dialog is open. */
function isTyping(event: KeyboardEvent): boolean {
  const target = event.target as HTMLElement | null;
  return (
    target?.closest("input, textarea, select, [contenteditable='true'], dialog") != null ||
    document.querySelector("dialog[open]") !== null
  );
}

/** Open an item and bring it into view, with the focus on its toggle. */
function focusItem(item: Item) {
  const toggle = document.getElementById(itemToggleId(item));
  toggle?.focus();
  toggle?.scrollIntoView({ block: "nearest" });
}

/**
 * Which item of the review list is open, and the keyboard review flow (Tarefa 6):
 * ↑/↓ (or K/J) move between items, A/D/P decide, E edits, Esc closes.
 */
export function useReviewSelection(
  items: Item[],
  onDecide: (item: Item, status: ItemStatus) => void,
): ReviewSelection {
  const [openId, setOpenId] = useState<number | null>(null);
  const [editingId, setEditingId] = useState<number | null>(null);

  function open(item: Item | undefined) {
    if (!item) {
      return;
    }
    setOpenId(item.id);
    setEditingId(null);
    // After the render that opens it, so the toggle shows its new state.
    requestAnimationFrame(() => focusItem(item));
  }

  /**
   * Steps:
   *   1. Send the decision.
   *   2. Open the next item of the list, so the review goes on from where it is;
   *      the last item stays open, showing its new status.
   */
  function decide(item: Item, status: ItemStatus) {
    // 1.
    onDecide(item, status);
    // 2.
    const next = items[items.findIndex((candidate) => candidate.id === item.id) + 1];
    if (next) {
      open(next);
    }
  }

  useEffect(() => {
    /**
     * Steps:
     *   1. Ignore keys typed in a field or a dialog, and keys with a modifier.
     *   2. ↓/J and ↑/K: open the next or previous item (the first one if none is open).
     *   3. Only with an item open:
     *       3.1. Esc closes it;
     *       3.2. A, D, P apply that decision (when it changes the status);
     *       3.3. E opens its text editor.
     */
    function onKey(event: KeyboardEvent) {
      // 1.
      if (isTyping(event) || event.altKey || event.ctrlKey || event.metaKey) {
        return;
      }
      const key = event.key.toLowerCase();
      const index = items.findIndex((item) => item.id === openId);
      // 2.
      if (key === "arrowdown" || key === "j") {
        event.preventDefault();
        open(index === -1 ? items[0] : items[index + 1]);
        return;
      }
      if (key === "arrowup" || key === "k") {
        event.preventDefault();
        open(index === -1 ? items[0] : items[index - 1]);
        return;
      }
      // 3.
      const current = items[index];
      if (!current) {
        return;
      }
      if (key === "escape") {
        // 3.1.
        setOpenId(null);
        setEditingId(null);
        return;
      }
      // 3.2.
      const decision = DECISIONS.find((candidate) => candidate.key.toLowerCase() === key);
      if (decision && decision.status !== current.status) {
        event.preventDefault();
        decide(current, decision.status);
        return;
      }
      // 3.3.
      if (key === "e") {
        event.preventDefault();
        setEditingId(current.id);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  return {
    openId,
    editingId,
    toggle: (item) => {
      setOpenId((current) => (current === item.id ? null : item.id));
      setEditingId(null);
    },
    setEditing: (item, editing) => setEditingId(editing ? item.id : null),
    decide,
  };
}
