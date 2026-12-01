/** The generation form's data and its translation into the API's batch request. */

import type { BatchInput } from "../../api/types";

export type FormatType =
  "" | "likert" | "frequency" | "intensity" | "semantic_differential" | "dichotomous" | "other";

export const FORMAT_OPTIONS: { value: FormatType; label: string; defaultPoints?: number }[] = [
  { value: "", label: "Sem formato (afirmações neutras)" },
  { value: "likert", label: "Likert de concordância", defaultPoints: 5 },
  { value: "frequency", label: "Frequência (de nunca a sempre)", defaultPoints: 5 },
  { value: "intensity", label: "Intensidade (de nada a extremamente)", defaultPoints: 5 },
  { value: "semantic_differential", label: "Diferencial semântico", defaultPoints: 7 },
  { value: "dichotomous", label: "Dicotômico" },
  { value: "other", label: "Outro, descrito em texto" },
];

export interface FormState {
  count: number;
  reversedPercent: number;
  connectorId: number | null;
  formatType: FormatType;
  points: number;
  dichotomous: "yes_no" | "true_false";
  otherDescription: string;
  instructions: string;
}

/**
 * Turn the form into the API's batch request.
 *
 * Steps:
 *   1. Convert the reverse-keyed percentage into a ratio (20% -> 0.2).
 *   2. Build the response format the type needs:
 *      2.1. none -> no format (neutral statements);
 *      2.2. Likert, frequency, intensity, semantic differential -> with the points;
 *      2.3. dichotomous -> yes/no or true/false;
 *      2.4. other -> with the researcher's description.
 *   3. Leave empty instructions out.
 */
export function toBatchInput(form: FormState): BatchInput {
  // 1.
  const input: BatchInput = {
    requested_count: form.count,
    reversed_ratio: form.reversedPercent / 100,
    connector_id: form.connectorId,
  };
  // 2.
  switch (form.formatType) {
    case "":
      // 2.1.
      break;
    case "dichotomous":
      // 2.3.
      input.response_format = { type: "dichotomous", options: form.dichotomous };
      break;
    case "other":
      // 2.4.
      input.response_format = { type: "other", description: form.otherDescription };
      break;
    default:
      // 2.2.
      input.response_format = { type: form.formatType, points: form.points };
  }
  // 3.
  if (form.instructions.trim()) {
    input.extra_instructions = form.instructions;
  }
  return input;
}
