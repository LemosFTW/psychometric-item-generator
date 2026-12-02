import type { Item } from "../api/types";

/** Makes an item's text a button that opens and closes the item's actions. */
export interface ItemToggle {
  open: boolean;
  /** Id of the element the toggle opens (the actions panel). */
  controls: string;
  onToggle: () => void;
}

/** Id of an item's toggle button, so a list can move the focus between items. */
export function itemToggleId(item: Item): string {
  return `item-toggle-${item.id}`;
}
