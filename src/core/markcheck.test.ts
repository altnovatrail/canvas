import type { ExpectedMarks } from "@altnovatrail/spec/formatv0/open";
import { describe, expect, test } from "vitest";
import { judgeMarks, marksCheckOf } from "./markcheck.js";
import type { Circled, Reading, ReadMark } from "./places.js";

const read = (marks: readonly ReadMark[], lastLoop?: Circled): Reading => ({ marks, lastLoop });
const on = (place: string, mark: ReadMark["mark"]): ReadMark => ({ place, mark }) as ReadMark;

// The step Conclude of the lesson's key, as spec's mockup writes it: the signs marked, the
// creatures without horns and those with a hat crossed out, and the one left circled.
const conclude: ExpectedMarks = {
  places: [
    { place: "horns", mark: "mark" },
    { place: "no-hat", mark: "mark" },
    ...["C", "D", "A", "E"].map((place) => ({ place, mark: "cross_out" as const })),
    { place: "B", mark: "loop" },
  ],
  otherwise: "Look at each card again: horns, and no hat.",
  wrong: [
    { place: "A", mark: "loop", trap: true, text: "A has horns — and a hat as well." },
    { place: "B", mark: "cross_out", text: "B has no hat." },
    { place: "A", mark: "none", text: "A creature with a hat is still there." },
    { place: "B", mark: "none", text: "Who is left? Circle it." },
  ],
};
const signs = [on("horns", "mark"), on("no-hat", "mark")];
const outs = (...ids: string[]) => ids.map((id) => on(id, "cross_out"));

describe("the check marks", () => {
  test("every place named holds its mark: right", () => {
    const marks = [...signs, ...outs("C", "D", "A", "E"), on("B", "loop")];
    expect(judgeMarks(conclude, read(marks, { place: "B" }))).toEqual({ right: true });
  });

  test("the trap: a ring round the card circled alone, none round a card that only lacks its mark", () => {
    const marks = [...signs, ...outs("C", "D"), on("A", "loop")];
    expect(judgeMarks(conclude, read(marks, { place: "A" }))).toEqual({
      right: false,
      text: "A has horns — and a hat as well.",
      trap: true,
      rings: [["A"]],
    });
  });

  test("only a mark missing: the words say it, and no ring shows the answer", () => {
    const marks = [...signs, ...outs("C", "D", "A", "E")];
    expect(judgeMarks(conclude, read(marks))).toEqual({
      right: false,
      text: "Who is left? Circle it.",
      trap: false,
      rings: [],
    });
  });

  test("one loop expected: the last loop is the answer, the loops before it count for nothing", () => {
    const marks = [...signs, ...outs("C", "D", "A", "E"), on("A", "loop"), on("B", "loop")];
    expect(judgeMarks(conclude, read(marks, { place: "B" }))).toEqual({ right: true });
  });

  test("a mark on a place not named is wrong, unless the others are ignored", () => {
    const crossed: ExpectedMarks = {
      places: [{ place: "A", mark: "cross_out" }],
      otherwise: "Cross out A.",
    };
    const marks = [on("A", "cross_out"), on("C", "mark")];
    expect(judgeMarks(crossed, read(marks))).toEqual({
      right: false,
      text: "Cross out A.",
      trap: false,
      rings: [["C"]],
    });
    expect(judgeMarks({ ...crossed, others: "ignored" }, read(marks))).toEqual({ right: true });
  });

  test("a place holding its mark and another is wrong, and an entry with no mark matches any", () => {
    const table: ExpectedMarks = {
      places: [{ place: "A-horns", mark: "tick" }],
      otherwise: "A tick or a cross in every cell.",
      wrong: [{ place: "A-horns", text: "Row A: does A have horns?" }],
    };
    expect(judgeMarks(table, read([on("A-horns", "cross")]))).toEqual({
      right: false,
      text: "Row A: does A have horns?",
      trap: false,
      rings: [["A-horns"]],
    });
  });

  test("a group whatever its order; a wrong group is one ring, matched by any of its places", () => {
    const both: ExpectedMarks = {
      places: [{ group: ["A", "B"], mark: "loop" }],
      otherwise: "Circle both.",
      wrong: [{ place: "C", mark: "loop", text: "C has a hat." }],
    };
    const loop = { group: ["B", "A"], mark: "loop" } as const;
    expect(judgeMarks(both, read([loop], { group: loop.group }))).toEqual({ right: true });
    const three = { group: ["A", "B", "C"], mark: "loop" } as const;
    expect(judgeMarks(both, read([three], { group: three.group }))).toEqual({
      right: false,
      text: "C has a hat.",
      trap: false,
      rings: [["A", "B", "C"]],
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

  test("the program's marks stand beside those read, and the last loop drawn drops no loop of the program", () => {
    expect(judgeMarks(tap, read([]), outs("C", "D", "A", "E"))).toEqual({ right: true });
    // The ring round the one card left is the program's: a loop drawn after it is a loop of its own.
    const ring: ExpectedMarks = { places: [{ place: "B", mark: "loop" }], otherwise: "Circle it." };
    const drawn = read([on("A", "loop")], { place: "A" });
    expect(judgeMarks(ring, drawn, [on("B", "loop")])).toMatchObject({
      right: false,
      rings: [["A"]],
    });
    expect(judgeMarks(ring, read([]), [on("B", "loop")])).toEqual({ right: true });
    expect(judgeMarks(tap, read([]), outs("C", "D", "A"))).toMatchObject({ right: false });
  });

  test("on a step of rings by taps, every ring counts, the trap's too, whatever loop was drawn last", () => {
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
    expect(judgeMarks(rings, read([]), ringed("A", "B"))).toEqual({ right: true });
    expect(judgeMarks(rings, read([]), ringed("A", "B", "C"))).toEqual({
      right: false,
      text: "C has spots — but two eyes?",
      trap: true,
      rings: [["C"]],
    });
    expect(judgeMarks(rings, read([]), ringed("B"))).toEqual({
      right: false,
      text: "One is not ringed yet.",
      trap: false,
      rings: [],
    });
    // One ring expected: the program's rings are no loops drawn, and the last one drops none of them.
    const one: ExpectedMarks = { ...rings, places: [{ place: "A", mark: "loop" }] };
    expect(judgeMarks(one, read([]), ringed("A", "C"))).toMatchObject({ right: false, trap: true });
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
    const filled = (c: ReadMark["mark"]) => [
      ...cards,
      on("cell:A:horns", "tick"),
      on("cell:C:horns", c),
    ];
    expect(judgeMarks(cells, read([]), filled("cross"))).toEqual({ right: true });
    expect(judgeMarks(cells, read([]), filled("tick"))).toEqual({
      right: false,
      text: "Row C: does C have horns?",
      trap: false,
      rings: [["cell:C:horns"]],
    });
    // A cell left empty only lacks its mark: no ring, the words of otherwise.
    expect(judgeMarks(cells, read([]), [...cards, on("cell:A:horns", "tick")])).toEqual({
      right: false,
      text: "Some cells are still empty.",
      trap: false,
      rings: [],
    });
  });
});
