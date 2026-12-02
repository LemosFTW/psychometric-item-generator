/** The generation form's data and its translation into the API's batch request. */

import type { BatchInput } from "../../api/types";

export interface FormState {
  count: number;
  reversedPercent: number;
  connectorId: number | null;
  instructions: string;
}

/**
 * Turn the form into the API's batch request.
 *
 * Steps:
 *   1. Convert the reverse-keyed percentage into a ratio (20% -> 0.2).
 *   2. Leave empty instructions out.
 */
export function toBatchInput(form: FormState): BatchInput {
  // 1.
  const input: BatchInput = {
    requested_count: form.count,
    reversed_ratio: form.reversedPercent / 100,
    connector_id: form.connectorId,
  };
  // 2.
  if (form.instructions.trim()) {
    input.extra_instructions = form.instructions;
  }
  return input;
}
