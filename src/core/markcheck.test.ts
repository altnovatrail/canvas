import type { ExpectedMarks } from "@altnovatrail/spec/formatv0/open";
import { describe, expect, test } from "vitest";
import { judgeMarks, type MarkName, marksCheckOf, type PlaceMark } from "./markcheck.js";

const on = (place: string, mark: MarkName): PlaceMark => ({ place, mark });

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
    expect(judgeMarks(conclude, signs, program)).toEqual({ right: true });
  });

  test("the trap: a ring round the card ringed alone, none round a card that only lacks its mark", () => {
    const program = [...outs("C", "D"), on("A", "loop")];
    expect(judgeMarks(conclude, signs, program)).toEqual({
      right: false,
      text: "A has horns — and a hat as well.",
      trap: true,
      rings: ["A"],
    });
  });

  test("only a mark missing: the words say it, and no ring shows the answer", () => {
    expect(judgeMarks(conclude, signs, outs("C", "D", "A", "E"))).toEqual({
      right: false,
      text: "Who is left? Circle it.",
      trap: false,
      rings: [],
    });
  });

  test("every ring counts: two rings where one is expected are wrong", () => {
    const program = [...outs("C", "D", "E"), on("A", "loop"), on("B", "loop")];
    expect(judgeMarks(conclude, signs, program)).toMatchObject({ right: false, rings: ["A"] });
  });

  test("a mark on a place not named is wrong, unless the others are ignored", () => {
    const crossed: ExpectedMarks = {
      places: [{ place: "A", mark: "cross_out" }],
      tap: "cross_out",
      otherwise: "Cross out A.",
    };
    expect(judgeMarks(crossed, ["C"], outs("A"))).toEqual({
      right: false,
      text: "Cross out A.",
      trap: false,
      rings: ["C"],
    });
    expect(judgeMarks({ ...crossed, others: "ignored" }, ["C"], outs("A"))).toEqual({
      right: true,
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
    expect(judgeMarks(words, ["no-hat", "horns"])).toEqual({ right: true });
    expect(judgeMarks(words, ["horns", "hat"])).toEqual({
      right: false,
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
    expect(judgeMarks(table, [], [on("A-horns", "cross")])).toEqual({
      right: false,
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
    const wrong: unknown[] = [
      { ...tap, tap: "cross" },
      { ...cells, tap: "mark" },
      { ...tap, tap: "bar" },
      { ...tap, places: [{ group: ["A", "B"], mark: "loop" }] },
      { ...tap, places: [{ place: "A", mark: "bar" }] },
      { ...tap, places: [null] },
      { ...tap, others: "some" },
      { ...tap, wrong: {} },
      { ...tap, wrong: [{ place: "A", mark: "bar", text: "No bar." }] },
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
    expect(judgeMarks(tap, [], outs("C", "D", "A", "E"))).toEqual({ right: true });
    const ring: ExpectedMarks = {
      places: [
        { place: "horns", mark: "mark" },
        { place: "B", mark: "loop" },
      ],
      otherwise: "Circle it.",
    };
    expect(judgeMarks(ring, ["horns"], [on("B", "loop")])).toEqual({ right: true });
    expect(judgeMarks(ring, ["horns"], [on("A", "loop"), on("B", "loop")])).toMatchObject({
      right: false,
      rings: ["A"],
    });
    expect(judgeMarks(tap, [], outs("C", "D", "A"))).toMatchObject({ right: false });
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
    expect(judgeMarks(rings, [], ringed("A", "B"))).toEqual({ right: true });
    expect(judgeMarks(rings, [], ringed("A", "B", "C"))).toEqual({
      right: false,
      text: "C has spots — but two eyes?",
      trap: true,
      rings: ["C"],
    });
    expect(judgeMarks(rings, [], ringed("B"))).toEqual({
      right: false,
      text: "One is not ringed yet.",
      trap: false,
      rings: [],
    });
    // One ring expected: every ring counts, the last one as any.
    const one: ExpectedMarks = { ...rings, places: [{ place: "A", mark: "loop" }] };
    expect(judgeMarks(one, [], ringed("A", "C"))).toMatchObject({ right: false, trap: true });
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
    expect(judgeMarks(cells, [], filled("cross"))).toEqual({ right: true });
    expect(judgeMarks(cells, [], filled("tick"))).toEqual({
      right: false,
      text: "Row C: does C have horns?",
      trap: false,
      rings: ["cell:C:horns"],
    });
    // A cell left empty only lacks its mark: no ring, the words of otherwise.
    expect(judgeMarks(cells, [], [...cards, on("cell:A:horns", "tick")])).toEqual({
      right: false,
      text: "Some cells are still empty.",
      trap: false,
      rings: [],
    });
  });
});
