import { type FormState, toBatchInput } from "./batchForm";

const BASE: FormState = {
  count: 10,
  reversedPercent: 20,
  connectorId: 3,
  instructions: "",
};

describe("toBatchInput", () => {
  test("given blank instructions, when converting, then they are left out and the percentage becomes a ratio", () => {
    // Given
    const form = { ...BASE, instructions: "   " };

    // When
    const input = toBatchInput(form);

    // Then
    expect(input).toEqual({ requested_count: 10, reversed_ratio: 0.2, connector_id: 3 });
  });

  test("given instructions, when converting, then they are sent as typed", () => {
    // Given
    const form = { ...BASE, instructions: "Itens curtos." };

    // When
    const input = toBatchInput(form);

    // Then
    expect(input.extra_instructions).toBe("Itens curtos.");
  });
});
