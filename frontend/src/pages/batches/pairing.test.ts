import { anItem } from "../../test/fixtures";
import { crossBatchPairCount, linkedIds, repeatedBy } from "./pairing";

// Batch 1 has items 1 and 2; batch 2 has items 3 and 4.
// Item 3 repeats item 1 (across batches); item 2 repeats item 1 (same batch).
const ITEMS = [
  anItem({ id: 1, code: "AE01", batch_id: 1, duplicate_of_id: null }),
  anItem({ id: 2, code: "AE02", batch_id: 1, duplicate_of_id: 1 }),
  anItem({ id: 3, code: "AE03", batch_id: 2, duplicate_of_id: 1 }),
  anItem({ id: 4, code: "AE04", batch_id: 2, duplicate_of_id: null }),
];

describe("repeatedBy", () => {
  test("given duplicates of one original, when grouping, then the original lists their codes", () => {
    // Given / When
    const codes = repeatedBy(ITEMS);

    // Then
    expect(codes.get(1)).toEqual(["AE02", "AE03"]);
    expect(codes.has(4)).toBe(false);
  });
});

describe("crossBatchPairCount", () => {
  test("given duplicates inside and across batches, when counting, then only the cross-batch one counts", () => {
    // Given / When
    const count = crossBatchPairCount(ITEMS);

    // Then
    expect(count).toBe(1);
  });
});

describe("linkedIds", () => {
  test("given nothing under the pointer, when linking, then nothing is lit", () => {
    // Given / When
    const ids = linkedIds(null, ITEMS);

    // Then
    expect(ids.size).toBe(0);
  });

  test("given an original, when linking, then it and every item repeating it are lit", () => {
    // Given / When
    const ids = linkedIds(ITEMS[0] ?? null, ITEMS);

    // Then
    expect([...ids].sort()).toEqual([1, 2, 3]);
  });

  test("given a duplicate, when linking, then it and its original are lit", () => {
    // Given / When
    const ids = linkedIds(ITEMS[2] ?? null, ITEMS);

    // Then
    expect([...ids].sort()).toEqual([1, 3]);
  });
});
