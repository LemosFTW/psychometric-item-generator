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

type StoredFormat = Record<string, unknown> | null | undefined;

/**
 * Portuguese description of a batch's response format, as stored by the server
 * (`{"type": "likert", "points": 7}`); no format means neutral statements.
 */
export function responseFormatLabel(format: StoredFormat): string {
  if (!format) {
    return "Sem formato (afirmações neutras)";
  }
  const points = typeof format.points === "number" ? `, ${format.points} pontos` : "";
  switch (format.type) {
    case "likert":
      return `Likert de concordância${points}`;
    case "frequency":
      return `Frequência${points}`;
    case "intensity":
      return `Intensidade${points}`;
    case "semantic_differential":
      return `Diferencial semântico${points}`;
    case "dichotomous":
      return format.options === "true_false"
        ? "Dicotômico (verdadeiro/falso)"
        : "Dicotômico (sim/não)";
    case "other":
      return `Outro: ${typeof format.description === "string" ? format.description : ""}`;
    default:
      return "Formato desconhecido";
  }
}

/** "O modelo devolveu 7 dos 10 itens pedidos." when a batch came back short (RF06). */
export function shortfallMessage(itemCount: number, requested: number): string | null {
  return itemCount < requested
    ? `O modelo devolveu ${itemCount} dos ${requested} itens pedidos. Gere outro lote para completar.`
    : null;
}
