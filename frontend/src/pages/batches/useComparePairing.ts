import { useEffect, useState } from "react";

import type { Item, ItemUpdate } from "../../api/types";
import { linkedIds, repeatedBy } from "./pairing";

/** What the item rows of both columns share: the pairing in progress and the links. */
export interface PairingState {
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
  cancelPairing: () => void;
  highlight: (item: Item | null) => void;
  change: (item: Item, changes: ItemUpdate) => void;
}

/**
 * State of the comparison page (Tarefa 7): which item is open, which one is being paired
 * with its original, and which linked items are lit. Esc leaves a pairing without marking
 * anything; any change ends it.
 */
export function useComparePairing(
  items: Item[],
  busy: boolean,
  onChange: (item: Item, changes: ItemUpdate) => void,
): PairingState {
  const [pairing, setPairing] = useState<Item | null>(null);
  const [hovered, setHovered] = useState<Item | null>(null);
  const [openId, setOpenId] = useState<number | null>(null);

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

  return {
    pairing,
    highlighted: linkedIds(hovered, items),
    busy,
    openId,
    toggle: (item) => setOpenId((current) => (current === item.id ? null : item.id)),
    repeatedBy: repeatedBy(items),
    startPairing: (item) => {
      setOpenId(null);
      setPairing(item);
    },
    cancelPairing: () => setPairing(null),
    highlight: setHovered,
    change: (item, changes) => {
      setPairing(null);
      onChange(item, changes);
    },
  };
}
