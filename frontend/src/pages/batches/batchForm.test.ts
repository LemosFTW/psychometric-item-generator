import { type FormState, toBatchInput } from "./batchForm";

const BASE: FormState = {
  count: 10,
  reversedPercent: 20,
  connectorId: 3,
  formatType: "",
  points: 5,
  dichotomous: "yes_no",
  otherDescription: "",
  instructions: "",
};

describe("toBatchInput", () => {
  test("given no format and blank instructions, when converting, then neutral statements are asked", () => {
    // Given
    const form = { ...BASE, instructions: "   " };

    // When
    const input = toBatchInput(form);

    // Then
    expect(input).toEqual({ requested_count: 10, reversed_ratio: 0.2, connector_id: 3 });
  });

  test.each([
    [
      { formatType: "likert", points: 7 },
      { type: "likert", points: 7 },
    ],
    [
      { formatType: "semantic_differential", points: 9 },
      { type: "semantic_differential", points: 9 },
    ],
    [
      { formatType: "dichotomous", dichotomous: "true_false" },
      { type: "dichotomous", options: "true_false" },
    ],
    [
      { formatType: "other", otherDescription: "Escala visual" },
      { type: "other", description: "Escala visual" },
    ],
  ] as const)(
    "given format %o, when converting, then the API format is %o",
    (changes, expected) => {
      // Given
      const form: FormState = { ...BASE, ...changes };

      // When
      const input = toBatchInput(form);

      // Then
      expect(input.response_format).toEqual(expected);
    },
  );
});
