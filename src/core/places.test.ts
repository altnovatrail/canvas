import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, test } from "vitest";
import { holdsVector, type MarkVector, nearThresholds } from "./places.fixture.js";
import { MOST_WORDS, onStatement, type PlacePoint, readMarks } from "./places.js";

const require = createRequire(import.meta.url);
/** The folder of the vectors of the reading of marks in the package. */
const VECTORS = join(
  dirname(require.resolve("@altnovatrail/spec/format/areas.json")),
  "vectors",
  "marks",
);
const NAMES = readdirSync(VECTORS).filter((name) => name.endsWith(".json"));

const vectorOf = (name: string): MarkVector =>
  JSON.parse(readFileSync(join(VECTORS, name), "utf8")) as MarkVector;

test("the package carries the vectors of the reading of marks", () => {
  expect(NAMES.length).toBeGreaterThanOrEqual(6);
});

describe.each(NAMES)("the vector %s", (name) => {
  const vector = vectorOf(name);
  test("reads the words it marks", () => holdsVector(vector));
  test.each([...nearThresholds()])("and the same with %s", (_, thresholds) =>
    holdsVector(vector, thresholds),
  );
});

describe("what no vector holds", () => {
  const words = [0, 1, 2, 3].map((n) => ({
    id: `w${n}`,
    box: { x: 120 * n, y: 0, width: 100, height: 40 },
  }));
  const under: PlacePoint[] = [
    [10, 44],
    [90, 46],
  ];
  const across: PlacePoint[] = [
    [5, 44],
    [460, 46],
  ];
  const away: PlacePoint[] = [
    [10, 300],
    [90, 300],
  ];

  test("a stroke with no points, or a speck, reads nothing", () => {
    expect(readMarks(words, [[]])).toEqual([]);
    expect(
      readMarks(words, [
        [
          [40, 44],
          [48, 46],
        ],
      ]),
    ).toEqual([]);
  });

  test("each word once, in the order first marked", () => {
    const on = (x: number): PlacePoint[] => [
      [x + 10, 44],
      [x + 90, 46],
    ];
    expect(readMarks(words, [on(240), on(0), on(240), on(120)])).toEqual(["w2", "w0", "w1"]);
  });

  test(`a stroke on more than ${MOST_WORDS} words marks none, and a stroke away from them none`, () => {
    expect(readMarks(words, [across])).toEqual([]);
    expect(readMarks(words.slice(0, MOST_WORDS), [across])).toEqual(["w0", "w1", "w2"]);
    expect(readMarks(words, [away])).toEqual([]);
  });

  test("onStatement says whether a word takes a stroke, on however many words, and judges nothing", () => {
    expect(onStatement(words, under)).toBe(true);
    // On four words a stroke marks none, yet lies on the statement.
    expect(onStatement(words, across)).toBe(true);
    expect(onStatement(words, away)).toBe(false);
    expect(onStatement(words, [])).toBe(false);
    expect(onStatement([], under)).toBe(false);
  });
});
