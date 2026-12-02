import type { ItemStatus } from "../../api/types";

/** The review decisions, each with its keyboard shortcut; labels come from the messages. */
export const DECISIONS: { status: ItemStatus; key: string }[] = [
  { status: "approved", key: "A" },
  { status: "discarded", key: "D" },
  { status: "pending", key: "P" },
];
