import type { ItemStatus } from "../../api/types";

/** The review decisions, each with its keyboard shortcut (shown next to the button). */
export const DECISIONS: { status: ItemStatus; label: string; key: string }[] = [
  { status: "approved", label: "Aprovar", key: "A" },
  { status: "discarded", label: "Descartar", key: "D" },
  { status: "pending", label: "Voltar para pendente", key: "P" },
];
