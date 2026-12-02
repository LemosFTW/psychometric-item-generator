import type { BatchStatus, ItemStatus } from "../api/types";

/** Portuguese names of the review statuses (Tarefa 6). */
export const ITEM_STATUS_LABELS: Readonly<Record<ItemStatus, string>> = {
  pending: "Pendente",
  approved: "Aprovado",
  discarded: "Descartado",
};

/** Portuguese names of the batch statuses (Tarefa 5). */
export const BATCH_STATUS_LABELS: Readonly<Record<BatchStatus, string>> = {
  running: "Em andamento",
  completed: "Concluído",
  failed: "Falhou",
};

/** Who the items refer to (RF02); "Outro" lets the researcher type their own. */
export const REFERENT_OPTIONS = [
  { value: "indivíduo", label: "Indivíduo" },
  { value: "grupo", label: "Grupo" },
  { value: "organização", label: "Organização" },
] as const;

/** "O modelo devolveu 7 dos 10 itens pedidos." when a batch came back short (RF06). */
export function shortfallMessage(itemCount: number, requested: number): string | null {
  return itemCount < requested
    ? `O modelo devolveu ${itemCount} dos ${requested} itens pedidos. Gere outro lote para completar.`
    : null;
}
