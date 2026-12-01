import type { ItemStatus } from "../api/types";
import type { BubbleMark } from "./Bubble";

/** The bubble of each review status: empty, filled in pencil, or struck out. */
export const ITEM_MARKS: Readonly<Record<ItemStatus, BubbleMark>> = {
  pending: "empty",
  approved: "filled",
  discarded: "struck",
};
