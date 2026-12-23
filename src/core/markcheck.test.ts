import { readdirSync, readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import type { CheckVector } from "@altnovatrail/spec/formatv0";
import type { ExpectedMarks } from "@altnovatrail/spec/formatv0/open";
import { describe, expect, test } from "vitest";
import { judgeMarks, type MarkName, marksCheckOf, type PlaceMark } from "./markcheck.js";

const on = (place: string, mark: MarkName): PlaceMark => ({ place, mark });
/** A step's own marks judged with none left by earlier steps: the words marked, then the program's. */
const judge = (
  check: ExpectedMarks,
  words: readonly string[],
  program: readonly PlaceMark[] = [],
) => judgeMarks(check, [], [...words.map((word) => on(word, "mark")), ...program]);

// The step Conclude of the lesson's key: the signs marked by the pen, the creatures without horns
// and those with a hat crossed out by taps, and the one left ringed.
const conclude: ExpectedMarks = {
  places: [
    { place: "horns", mark: "mark" },
    { place: "no-hat", mark: "mark" },
    ...["C", "D", "A", "E"].map((place) => ({ place, mark: "cross_out" as const })),
    { place: "B", mark: "loop" },
  ],
  tap: "cross_out",
  otherwise: "Look at each card again: horns, and no hat.",
  wrong: [
    { place: "A", mark: "loop", trap: true, text: "A has horns — and a hat as well." },
    { place: "B", mark: "cross_out", text: "B has no hat." },
    { place: "A", mark: "none", text: "A creature with a hat is still there." },
    { place: "B", mark: "none", text: "Who is left? Circle it." },
  ],
};
const signs = ["horns", "no-hat"];
const outs = (...ids: string[]) => ids.map((id) => on(id, "cross_out"));

describe("the check marks", () => {
  test("every place named holds its mark: right", () => {
    const program = [...outs("C", "D", "A", "E"), on("B", "loop")];
    expect(judge(conclude, signs, program)).toEqual({ verdict: "right", laid: [] });
  });

  test("the trap: a ring round the card ringed alone, none round a card that only lacks its mark", () => {
    const program = [...outs("C", "D"), on("A", "loop")];
    expect(judge(conclude, signs, program)).toEqual({
      verdict: "not_yet",
      text: "A has horns — and a hat as well.",
      trap: true,
      rings: ["A"],
    });
  });

  test("only a mark missing: the words say it, and no ring shows the answer", () => {
    expect(judge(conclude, signs, outs("C", "D", "A", "E"))).toEqual({
      verdict: "not_yet",
      text: "Who is left? Circle it.",
      trap: false,
      rings: [],
    });
  });

  test("every ring counts: two rings where one is expected are wrong", () => {
    const program = [...outs("C", "D", "E"), on("A", "loop"), on("B", "loop")];
    expect(judge(conclude, signs, program)).toMatchObject({ verdict: "not_yet", rings: ["A"] });
  });

  test("a mark on a place not named is wrong, unless the others are ignored", () => {
    const crossed: ExpectedMarks = {
      places: [{ place: "A", mark: "cross_out" }],
      tap: "cross_out",
      otherwise: "Cross out A.",
    };
    expect(judge(crossed, ["C"], outs("A"))).toEqual({
      verdict: "not_yet",
      text: "Cross out A.",
      trap: false,
      rings: ["C"],
    });
    expect(judge({ ...crossed, others: "ignored" }, ["C"], outs("A"))).toEqual({
      verdict: "right",
      laid: [],
    });
  });

  test("a word marked where a part is expected, or a word not marked, is judged by its place", () => {
    const words: ExpectedMarks = {
      places: [
        { place: "horns", mark: "mark" },
        { place: "no-hat", mark: "mark" },
      ],
      otherwise: "Mark both signs.",
      wrong: [{ place: "hat", mark: "mark", trap: true, text: "A hat is not a sign of these." }],
    };
    expect(judge(words, ["no-hat", "horns"])).toEqual({ verdict: "right", laid: [] });
    expect(judge(words, ["horns", "hat"])).toEqual({
      verdict: "not_yet",
      text: "A hat is not a sign of these.",
      trap: true,
      rings: ["hat"],
    });
  });

  test("a place holding another mark is wrong, and an entry with no mark matches any", () => {
    const table: ExpectedMarks = {
      places: [{ place: "A-horns", mark: "tick" }],
      tap: "tick",
      otherwise: "A tick or a cross in every cell.",
      wrong: [{ place: "A-horns", text: "Row A: does A have horns?" }],
    };
    expect(judge(table, [], [on("A-horns", "cross")])).toEqual({
      verdict: "not_yet",
      text: "Row A: does A have horns?",
      trap: false,
      rings: ["A-horns"],
    });
  });
});

describe("a step of a tap", () => {
  const tap: ExpectedMarks = {
    places: [...["C", "D", "A", "E"].map((place) => ({ place, mark: "cross_out" as const }))],
    tap: "cross_out",
    lays: [{ place: "B", mark: "loop" }],
    otherwise: "Look at each card again.",
  };

  test("is a check, its tap a cross, a ring or ✓ as the format has it and its lays a part each once with a loop", () => {
    expect(marksCheckOf(tap)).toBe(tap);
    const rings: ExpectedMarks = {
      places: [
        { place: "A", mark: "loop" },
        { place: "B", mark: "loop" },
      ],
      tap: "loop",
      otherwise: "Tap every creature with spots and two eyes.",
    };
    expect(marksCheckOf(rings)).toBe(rings);
    const cells: ExpectedMarks = {
      places: [
        { place: "cell:A:horns", mark: "tick" },
        { place: "cell:C:horns", mark: "cross" },
      ],
      others: "ignored",
      tap: "tick",
      otherwise: "Some cells are still empty.",
    };
    expect(marksCheckOf(cells)).toBe(cells);
    // A bar or a hop in the gaps a step names, a single choice of a ring, and one ring round neighbours.
    const bars: ExpectedMarks = {
      places: [{ place: "gap-3-4", mark: "bar" }],
      tap: "bar",
      tap_on: ["gap-2-3", "gap-3-4"],
      otherwise: "A bar goes where a copy begins.",
    };
    expect(marksCheckOf(bars)).toBe(bars);
    const hops: ExpectedMarks = {
      ...bars,
      places: [{ place: "gap-3-4", mark: "hop" }],
      tap: "hop",
    };
    expect(marksCheckOf(hops)).toBe(hops);
    const pick: ExpectedMarks = { ...rings, tap_on: ["A", "B", "C"], pick: "one" };
    expect(marksCheckOf(pick)).toBe(pick);
    const joined: ExpectedMarks = { ...rings, tap_on: ["A", "B", "C"], joined: true };
    expect(marksCheckOf(joined)).toBe(joined);
    expect(marksCheckOf({ ...cells, joined: false })).toEqual({ ...cells, joined: false });
    const wrong: unknown[] = [
      { ...tap, tap: "cross" },
      { ...cells, tap: "mark" },
      { ...tap, tap: "bar" },
      { ...tap, places: [{ group: ["A", "B"], mark: "loop" }] },
      { ...tap, places: [{ place: "A", mark: "ring" }] },
      { ...tap, places: [null] },
      { ...tap, others: "some" },
      { ...tap, wrong: {} },
      { ...tap, wrong: [{ place: "A", mark: "ring", text: "No ring." }] },
      { ...tap, tap: "mark", lays: undefined },
      { ...cells, tap_on: ["cell:A:horns", "cell:A:horns"] },
      { ...cells, tap_on: [] },
      { ...cells, tap: undefined, tap_on: ["cell:A:horns"] },
      { ...cells, pick: "one" },
      { ...rings, pick: "all" },
      { ...rings, pick: "one" },
      { ...rings, joined: "yes" },
      { ...rings, pick: "one", joined: true },
      { ...cells, joined: true },
      { ...tap, tap: "hop" },
      { ...tap, wrong: [{ place: "A", text: "" }] },
      { ...rings, lays: [{ place: "C", mark: "loop" }] },
      { ...tap, tap: undefined },
      { ...tap, lays: [] },
      { ...tap, lays: [{ place: "B", mark: "cross_out" }] },
      { ...tap, lays: [{ place: "-B", mark: "loop" }] },
      {
        ...tap,
        lays: [
          { place: "B", mark: "loop" },
          { place: "B", mark: "loop" },
        ],
      },
    ];
    for (const check of wrong) {
      expect(() => marksCheckOf(check), JSON.stringify(check)).toThrow(TypeError);
    }
  });

  test("the program's marks are the parts' marks, beside the words marked", () => {
    expect(judge(tap, [], outs("C", "D", "A", "E"))).toEqual({
      verdict: "right",
      laid: [{ place: "B", mark: "loop" }],
    });
    const ring: ExpectedMarks = {
      places: [
        { place: "horns", mark: "mark" },
        { place: "B", mark: "loop" },
      ],
      otherwise: "Circle it.",
    };
    expect(judge(ring, ["horns"], [on("B", "loop")])).toEqual({ verdict: "right", laid: [] });
    expect(judge(ring, ["horns"], [on("A", "loop"), on("B", "loop")])).toMatchObject({
      verdict: "not_yet",
      rings: ["A"],
    });
    expect(judge(tap, [], outs("C", "D", "A"))).toMatchObject({ verdict: "not_yet" });
  });

  test("on a step of rings by taps, every ring counts, the trap's too", () => {
    const rings: ExpectedMarks = {
      places: [
        { place: "A", mark: "loop" },
        { place: "B", mark: "loop" },
      ],
      tap: "loop",
      wrong: [
        { place: "C", mark: "loop", trap: true, text: "C has spots — but two eyes?" },
        { place: "A", mark: "none", text: "One is not ringed yet." },
      ],
      otherwise: "Tap every creature with spots and two eyes.",
    };
    const ringed = (...ids: string[]) => ids.map((id) => on(id, "loop"));
    expect(judge(rings, [], ringed("A", "B"))).toEqual({ verdict: "right", laid: [] });
    expect(judge(rings, [], ringed("A", "B", "C"))).toEqual({
      verdict: "not_yet",
      text: "C has spots — but two eyes?",
      trap: true,
      rings: ["C"],
    });
    expect(judge(rings, [], ringed("B"))).toEqual({
      verdict: "not_yet",
      text: "One is not ringed yet.",
      trap: false,
      rings: [],
    });
    // One ring expected: every ring counts, the last one as any.
    const one: ExpectedMarks = { ...rings, places: [{ place: "A", mark: "loop" }] };
    expect(judge(one, [], ringed("A", "C"))).toMatchObject({ verdict: "not_yet", trap: true });
  });

  test("on a step of ✓ and ✗ by taps, the cells are judged and the cards fixed before ignored", () => {
    const cells: ExpectedMarks = {
      places: [
        { place: "cell:A:horns", mark: "tick" },
        { place: "cell:C:horns", mark: "cross" },
      ],
      others: "ignored",
      tap: "tick",
      wrong: [{ place: "cell:C:horns", mark: "tick", text: "Row C: does C have horns?" }],
      otherwise: "Some cells are still empty.",
    };
    const cards = [...outs("C", "D", "A", "E"), on("B", "loop")];
    const filled = (c: MarkName) => [...cards, on("cell:A:horns", "tick"), on("cell:C:horns", c)];
    expect(judge(cells, [], filled("cross"))).toEqual({ verdict: "right", laid: [] });
    expect(judge(cells, [], filled("tick"))).toEqual({
      verdict: "not_yet",
      text: "Row C: does C have horns?",
      trap: false,
      rings: ["cell:C:horns"],
    });
    // A cell left empty only lacks its mark: no ring, the words of otherwise.
    expect(judge(cells, [], [...cards, on("cell:A:horns", "tick")])).toEqual({
      verdict: "not_yet",
      text: "Some cells are still empty.",
      trap: false,
      rings: [],
    });
  });
});

const require = createRequire(import.meta.url);
/** The folder of the vectors of checks in the package. */
const CHECKS = join(
  dirname(require.resolve("@altnovatrail/spec/format/areas.json")),
  "vectors",
  "checks",
);
const byCodeUnits = (a: string, b: string): number => (a < b ? -1 : Number(a > b));

describe("spec's vectors of the check marks", () => {
  const names = readdirSync(CHECKS).filter((name) => name.endsWith(".json"));
  test("the package carries them", () => {
    expect(names.length).toBeGreaterThanOrEqual(11);
  });
  test.each(names)("%s", (name) => {
    const vector = JSON.parse(readFileSync(join(CHECKS, name), "utf8")) as CheckVector;
    const check = marksCheckOf(vector.check);
    const judged = judgeMarks(check, vector.stayed, vector.marks as readonly PlaceMark[]);
    expect(judged.verdict).toBe(vector.verdict);
    if (judged.verdict === "right") expect(judged.laid).toEqual(vector.laid ?? []);
    if (judged.verdict === "not_yet") {
      expect(judged.text).toBe(vector.text);
      expect(judged.trap).toBe(vector.trap);
      expect([...judged.rings].sort(byCodeUnits)).toEqual(
        [...(vector.rings ?? [])].sort(byCodeUnits),
      );
    }
  });
});

describe("a step of 0.8's taps", () => {
  const string: ExpectedMarks = {
    places: [
      { place: "place-1", mark: "loop" },
      { place: "gap-1-2", mark: "bar" },
    ],
    tap: "bar",
    tap_on: ["gap-1-2", "gap-2-3"],
    otherwise: "A bar goes where a copy begins.",
  };

  test("the marks that stay are no mark of the step's own: with none of its own, the sheet is empty", () => {
    expect(judgeMarks(string, [on("place-1", "loop")], [])).toEqual({ verdict: "empty" });
    expect(judgeMarks(string, [on("place-1", "loop")], [on("gap-1-2", "bar")])).toEqual({
      verdict: "right",
      laid: [],
    });
    // A mark that stays where the step expects none is wrong, unless others are ignored.
    expect(
      judgeMarks(string, [on("place-1", "loop"), on("place-2", "loop")], [on("gap-1-2", "bar")]),
    ).toMatchObject({ verdict: "not_yet", rings: ["place-2"] });
  });

  test("a single choice: a ring on any option is right, on another part of tap_on wrong whatever others says", () => {
    const pick: ExpectedMarks = {
      places: [
        { place: "coin-a", mark: "loop" },
        { place: "coin-b", mark: "loop" },
      ],
      others: "ignored",
      tap: "loop",
      pick: "one",
      tap_on: ["coin-a", "coin-b", "coin-c"],
      wrong: [{ place: "coin-c", text: "Is that coin worth 5?", trap: true }],
      otherwise: "Which coin is worth 5?",
    };
    expect(judgeMarks(pick, [], [on("coin-b", "loop")])).toEqual({ verdict: "right", laid: [] });
    expect(judgeMarks(pick, [], [on("coin-c", "loop")])).toEqual({
      verdict: "not_yet",
      text: "Is that coin worth 5?",
      trap: true,
      rings: ["coin-c"],
    });
  });
});
