import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { describe, expect, test } from "vitest";
import { holdsVector, type MarkVector, nearThresholds } from "./places.fixture.js";
import {
  onStatement,
  type PlacePoint,
  readMarks,
  signedArea,
  squaredToSegment,
  within,
} from "./places.js";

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

  test("onStatement says whether a word takes a stroke, on however many words, and judges nothing", () => {
    const words = [0, 1, 2, 3].map((n) => ({
      id: `w${n}`,
      as: "word" as const,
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
    expect(onStatement(words, under)).toBe(true);
    // On four words a stroke marks none, yet lies on the statement.
    expect(readMarks(words, [across]).marks).toEqual([]);
    expect(onStatement(words, across)).toBe(true);
    expect(onStatement(words, away)).toBe(false);
    expect(onStatement(words, [])).toBe(false);
    expect(onStatement([card], under)).toBe(false);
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

  test("of two places with the same frame, neither lies within the other: the first takes it", () => {
    const twin = { ...card, id: "twin" };
    const stroke = [
      [10, 10],
      [90, 90],
    ] as const;
    expect(readMarks([twin, card], [stroke]).marks).toEqual([{ place: "twin", mark: "cross_out" }]);
  });

  describe("of nested places", () => {
    const group = { id: "cards", box: { x: -20, y: -20, width: 340, height: 140 } };
    const other = { id: "B", box: { x: 200, y: 0, width: 100, height: 100 } };
    const line = ([x1, y1]: PlacePoint, [x2, y2]: PlacePoint, n = 12): PlacePoint[] =>
      Array.from({ length: n + 1 }, (_, i) => [x1 + ((x2 - x1) * i) / n, y1 + ((y2 - y1) * i) / n]);
    const ring = (cx: number, cy: number, rx: number, ry: number, n = 40): PlacePoint[] =>
      Array.from({ length: n + 1 }, (_, i) => {
        const a = -Math.PI / 2 + (2 * Math.PI * i) / n;
        return [cx + Math.cos(a) * rx, cy + Math.sin(a) * ry];
      });

    test("a stroke goes to the inner, though more of it lies on the outer", () => {
      const read = readMarks([group, card, other], [line([-15, -15], [115, 115])]);
      expect(read.marks).toEqual([{ place: "A", mark: "cross_out" }]);
    });

    test("a stroke that no inner place holds half of goes to the outer", () => {
      const read = readMarks([group, card, other], [line([-10, 50], [310, 50])]);
      expect(read.marks).toEqual([{ place: "cards", mark: "cross_out" }]);
    });

    test("a loop round the outer and its inner places circles the outer", () => {
      expect(readMarks([group, card, other], [ring(150, 50, 180, 85)])).toEqual({
        marks: [{ place: "cards", mark: "loop" }],
        lastLoop: { place: "cards" },
      });
    });

    test("pieces with outlines nest in nothing, though one's box holds the other's", () => {
      const big = {
        id: "big",
        box: { x: 0, y: 0, width: 200, height: 200 },
        outline: [
          [
            [0, 0],
            [200, 0],
            [0, 200],
          ],
        ] as PlacePoint[][],
      };
      const small = {
        id: "small",
        box: { x: 130, y: 130, width: 70, height: 70 },
        outline: [
          [
            [200, 130],
            [200, 200],
            [130, 200],
          ],
        ] as PlacePoint[][],
      };
      expect(readMarks([big, small], [ring(100, 100, 150, 150)]).marks).toEqual([
        { group: ["big", "small"], mark: "loop" },
      ]);
    });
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
