/**
 * Keeps the step-by-step documentation of the algorithms in sync with the code, as on the
 * backend (tests/unit/test_step_docs.py): a doc comment with a "Steps:" list must be
 * followed by a function whose body marks each main step with a comment such as `// 2.`.
 */
const sources = import.meta.glob<string>(["../**/*.{ts,tsx}", "!../**/*.test.{ts,tsx}"], {
  query: "?raw",
  import: "default",
  eager: true,
});

const STEP_IN_DOC = /^\s*\*\s+(\d+)(?:\.\d+)*\.\s/gm;
const STEP_IN_COMMENT = /\/\/[^\n]*?\b(\d+)(?:\.\d+)*\./g;

interface Documented {
  name: string;
  steps: Set<string>;
  body: string;
}

function documentedFunctions(): Documented[] {
  return Object.entries(sources).flatMap(([file, source]) =>
    [...source.matchAll(/\/\*\*((?:(?!\*\/)[\s\S])*?Steps:[\s\S]*?)\*\/\n([\s\S]*?)\n}\n/g)].map(
      (match) => ({
        name: `${file}: ${match[2]?.split("\n")[0] ?? ""}`,
        steps: new Set([...(match[1] ?? "").matchAll(STEP_IN_DOC)].map((step) => step[1] ?? "")),
        body: match[2] ?? "",
      }),
    ),
  );
}

const DOCUMENTED = documentedFunctions();

describe("step documentation", () => {
  test("given the source, when collecting documented algorithms, then some are found", () => {
    // Given / When / Then: guards against the collector silently finding nothing
    expect(DOCUMENTED.map((doc) => doc.name).some((name) => name.includes("apiRequest"))).toBe(
      true,
    );
  });

  test.each(DOCUMENTED.map((doc) => [doc.name, doc] as const))(
    "given %s, when reading its body, then every main step is marked",
    (_name, doc) => {
      // Given / When
      const marked = new Set([...doc.body.matchAll(STEP_IN_COMMENT)].map((step) => step[1]));

      // Then
      expect([...doc.steps].filter((step) => !marked.has(step))).toEqual([]);
    },
  );
});
