import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, test } from "vitest";
import { holdsVector, type MarkVector, nearThresholds } from "./places.fixture.js";
import { readMarks, signedArea, squaredToSegment, within } from "./places.js";

const require = createRequire(import.meta.url);
/** The folder of the vectors of the reading of marks in the package. */
const VECTORS = join(
  dirname(require.resolve("@altnovatrail/spec/format/page.json")),
  "vectors",
  "marks",
);
const NAMES = readdirSync(VECTORS).filter((name) => name.endsWith(".json"));

const vectorOf = (name: string): MarkVector =>
  JSON.parse(readFileSync(join(VECTORS, name), "utf8")) as MarkVector;

test("the package carries the vectors of the reading of marks", () => {
  expect(NAMES.length).toBeGreaterThanOrEqual(18);
});

describe.each(NAMES)("the vector %s", (name) => {
  const vector = vectorOf(name);
  test("reads its marks and its last loop", () => holdsVector(vector));
  test.each([...nearThresholds()])("and the same with %s", (_, thresholds) =>
    holdsVector(vector, thresholds),
  );
});

describe("the reader's geometry", () => {
  const square = [
    [0, 0],
    [10, 0],
    [10, 10],
    [0, 10],
  ] as const;

  test("a polygon's area keeps its sign by its turn", () => {
    expect(signedArea(square)).toBe(100);
    expect(signedArea([...square].reverse())).toBe(-100);
  });

  test("a ray through a corner counts once", () => {
    expect(within([5, 5], square)).toBe(true);
    expect(within([-1, 0], square)).toBe(false);
    expect(within([-1, 10], square)).toBe(false);
  });

  test("a segment of no length is its point", () => {
    expect(squaredToSegment([3, 4], [0, 0], [0, 0])).toBe(25);
    expect(squaredToSegment([5, 3], [0, 0], [10, 0])).toBe(9);
    expect(squaredToSegment([-3, 4], [0, 0], [10, 0])).toBe(25);
  });
});

describe("what no vector holds", () => {
  const card = { id: "A", box: { x: 0, y: 0, width: 100, height: 100 } };

  test("a stroke with no points reads nothing", () => {
    expect(readMarks([card], [[]])).toEqual({ marks: [], lastLoop: undefined });
  });

  test("a stroke on no place reads nothing", () => {
    expect(
      readMarks(
        [card],
        [
          [
            [300, 300],
            [340, 300],
          ],
        ],
      ).marks,
    ).toEqual([]);
  });

  test("three strokes in a cell are ✗, and a mark comes once", () => {
    const cell = { ...card, as: "cell" as const };
    const dash = (y: number) =>
      [
        [10, y],
        [60, y + 4],
      ] as const;
    const read = readMarks([cell], [dash(20), dash(40), dash(60)]);
    expect(read.marks).toEqual([{ place: "A", mark: "cross" }]);
    const twice = readMarks(
      [card],
      [
        [
          [10, 50],
          [90, 52],
        ],
        [
          [10, 60],
          [90, 62],
        ],
      ],
    );
    expect(twice.marks).toEqual([{ place: "A", mark: "cross_out" }]);
  });
});
