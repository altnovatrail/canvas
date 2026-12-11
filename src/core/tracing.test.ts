import { describe, expect, test } from "vitest";
import { Clock } from "./clock.js";
import { cropOf } from "./crop.js";
import { boxOf, tenths } from "./geometry.js";
import { groupsOf } from "./groups.js";
import { historyOf } from "./history.js";
import { digestOf, marksOf, placesOf, shownOf } from "./marks.js";
import { rasterOf } from "./raster.js";
import { stroke } from "./sheets.fixture.js";
import { paperWorkForCheck } from "./submission.js";
import {
  boxOnSheet,
  chosenOf,
  goalOf,
  grayOf,
  isPaperGrid,
  keptOn,
  LARGEST,
  layOver,
  nextGrid,
  onSheet,
  onTracing,
  optionsOf,
  optionTriesOf,
  PAPER_GRIDS,
  rectOf,
  rulingsOf,
  SCALE,
  sameTracing,
  scaled,
  scaleOf,
  sizeOf,
  TRACING,
  TRACING_START,
  tenthsOf,
  toTracing,
  tracingStateOf,
  verdictsOf,
  whollyOff,
} from "./tracing.js";
import { Work } from "./work.js";

// The tracing paper of a task from paper: its size and place, its strokes from its corner,
// the history and the work that hold them, and the work for checking with the crop's picture.

/** The value as a store that keeps JSON gives it back. */
function stored<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

/** A grey picture of one value. */
function plain(width: number, height: number, value: number) {
  return { gray: new Uint8Array(width * height).fill(value), width, height };
}

describe("the grid of a task from paper", () => {
  test("it turns dots, lines, blank, squares, and round to dots again", () => {
    expect(PAPER_GRIDS).toEqual(["dots", "lines", "blank", "squares"]);
    expect(nextGrid("dots")).toBe("lines");
    expect(nextGrid("lines")).toBe("blank");
    expect(nextGrid("blank")).toBe("squares");
    expect(nextGrid("squares")).toBe("dots");
  });

  test("each grid has its rulings, and a blank sheet none", () => {
    expect(rulingsOf("dots")).toEqual({ kind: "dots", step: 25 });
    expect(rulingsOf("lines")).toEqual({ kind: "lines", step: 40 });
    expect(rulingsOf("squares")).toEqual({ kind: "squares", step: 25 });
    expect(rulingsOf("blank")).toBeUndefined();
  });

  test("only its four grids are grids", () => {
    expect(PAPER_GRIDS.every(isPaperGrid)).toBe(true);
    for (const each of ["none", "Dots", "", 1, null, undefined])
      expect(isPaperGrid(each)).toBe(false);
  });
});

describe("the options of a task of a module", () => {
  test("are a task of a module's alone, two texts at least, none blank, and come frozen", () => {
    const given = ["7", "eight", " 9 "];
    const options = optionsOf(given, "module");
    expect(options).toEqual(given);
    expect(options).not.toBe(given);
    expect(Object.isFrozen(options)).toBe(true);
    expect(optionsOf(undefined, "module")).toBeUndefined();
    expect(optionsOf(undefined, "photo")).toBeUndefined();
    expect(() => optionsOf(["7"], "photo")).toThrow(/a task of a module's alone/);
    for (const value of [[], ["7"], ["7", ""], ["7", " \n\u00a0"], [7], "7", null, { 0: "7" }]) {
      expect(() => optionsOf(value, "module"), JSON.stringify(value)).toThrow(TypeError);
    }
  });

  test("have one chosen by its index within them, or none", () => {
    expect(chosenOf(undefined, 3)).toBeUndefined();
    expect(chosenOf(undefined, 0)).toBeUndefined();
    expect([chosenOf(0, 3), chosenOf(2, 3)]).toEqual([0, 2]);
    for (const value of [3, -1, 0.5, Number.NaN, "1", null]) {
      expect(() => chosenOf(value, 3), String(value)).toThrow(/the index of one of 3 options/);
    }
    expect(() => chosenOf(0, 0)).toThrow(/has no options/);
  });

  test("come to a verdict each, or none, a list of their length, frozen", () => {
    const given = ["correct", null, "not_yet"];
    const verdicts = verdictsOf(given, 3);
    expect(verdicts).toEqual(given);
    expect(verdicts).not.toBe(given);
    expect(Object.isFrozen(verdicts)).toBe(true);
    expect(verdictsOf([], 0)).toEqual([]);
    for (const value of [
      [],
      [null, null],
      [null, null, null, null],
      ["right", null, null],
      [undefined, null, null],
      [false, null, null],
      "correct",
      null,
      undefined,
    ]) {
      expect(() => verdictsOf(value, 3), JSON.stringify(value)).toThrow(/optionVerdicts/);
    }
  });
});

describe("the band's state on the last answer", () => {
  test("is a state last or spent, 1 or 2 tries and words not blank, frozen, on options alone", () => {
    const tries = optionTriesOf({ state: "last", tries: 2, line: "One more try" }, 2);
    expect(tries).toEqual({ state: "last", tries: 2, line: "One more try" });
    expect(Object.isFrozen(tries)).toBe(true);
    expect(optionTriesOf({ state: "spent", tries: 1, line: "No tries left" }, 2)?.state).toBe(
      "spent",
    );
    expect(optionTriesOf(undefined, 0)).toBeUndefined();
    expect(() => optionTriesOf({ state: "last", tries: 2, line: "One more try" }, 0)).toThrow(
      /has no options/,
    );
    for (const value of [
      null,
      "last",
      { state: "left", tries: 2, line: "x" },
      { state: "last", tries: 2.5, line: "x" },
      { state: "last", tries: "2", line: "x" },
      { state: "last", tries: 2, line: "" },
      { state: "last", tries: 2, line: " \n" },
      { state: "last", tries: 2 },
    ]) {
      expect(() => optionTriesOf(value, 3), JSON.stringify(value)).toThrow(/optionTries/);
    }
  });
});

describe("the item of the goal on a task of a module", () => {
  test("is a task of a module's alone, a text not blank, as the consumer gave it", () => {
    expect(goalOf("Goal 1 · Logic and reasoning", "module")).toBe("Goal 1 · Logic and reasoning");
    expect(goalOf(" Logic ", "module")).toBe(" Logic ");
    expect(goalOf(undefined, "module")).toBeUndefined();
    expect(goalOf(undefined, "photo")).toBeUndefined();
    expect(() => goalOf("Goal 1 · Logic", "photo")).toThrow(/a task of a module's alone/);
    for (const value of ["", " \n\u00a0", 1, null, ["Goal 1"], { goal: "Goal 1" }]) {
      expect(() => goalOf(value, "module"), JSON.stringify(value)).toThrow(TypeError);
    }
  });
});

describe("the tracing paper's size and place", () => {
  test("fits the rule's box in the crop's proportions", () => {
    expect(sizeOf(1600, 400)).toEqual({ width: 800, height: 200 });
    expect(sizeOf(300, 600)).toEqual({ width: 350, height: 700 });
    expect(sizeOf(0, 10)).toBe(LARGEST);
  });

  test("starts right of the bar, shown, frozen", () => {
    expect(TRACING_START).toEqual({ at: [180, 60], hidden: false, scale: 1 });
    expect(Object.isFrozen(TRACING_START) && Object.isFrozen(TRACING_START.at)).toBe(true);
    // The largest paper at the start lies wholly on the sheet.
    expect(keptOn(TRACING_START.at, LARGEST)).toEqual([180, 60]);
  });

  test("is kept wholly within the sheet's reach by the grip and the keys, past the page too", () => {
    const size = { width: 400, height: 100 };
    expect(keptOn([-50, -10], size)).toEqual([0, 0]);
    expect(keptOn([900, 1390], size)).toEqual([900, 1390]);
    expect(keptOn([9900, 13990], size)).toEqual([9600, 13900]);
    expect(keptOn([300, 500], size)).toEqual([300, 500]);
  });

  test("takes a state that leaves it in part within the sheet's reach, and no other", () => {
    const size = { width: 400, height: 100 };
    const state = tracingStateOf({ at: [-399, 13999], hidden: true, more: 1 }, size);
    expect(state).toEqual({ at: [-399, 13999], hidden: true, scale: 1 });
    expect(Object.isFrozen(state) && Object.isFrozen(state.at)).toBe(true);
    // Past the page it is on the sheet still.
    expect(tracingStateOf({ at: [1000, 1400], hidden: false }, size).at).toEqual([1000, 1400]);
    for (const at of [
      [-400, 0],
      [10000, 0],
      [0, 14000],
      [0, -100],
    ]) {
      expect(() => tracingStateOf({ at, hidden: false }, size), String(at)).toThrow(TypeError);
    }
    for (const bad of [
      null,
      { at: [1], hidden: false },
      { at: [0, Number.NaN], hidden: false },
      { at: [0, 0], hidden: "no" },
      { at: [0, 0], hidden: false, scale: 0.3 },
      { at: [0, 0], hidden: false, scale: 4.01 },
      { at: [0, 0], hidden: false, scale: "2" },
    ]) {
      expect(() => tracingStateOf(bad, size), JSON.stringify(bad)).toThrow(TypeError);
    }
  });

  test("takes a scale from 0.4 to 4, and tells a place wholly off by the paper's size at it", () => {
    const size = { width: 400, height: 100 };
    expect(tracingStateOf({ at: [0, 0], hidden: false, scale: 2.5 }, size).scale).toBe(2.5);
    // At twice its size, a paper 800 wide reaches the sheet from 800 to its left.
    expect(tracingStateOf({ at: [-799, 0], hidden: false, scale: 2 }, size).at).toEqual([-799, 0]);
    expect(() => tracingStateOf({ at: [-799, 0], hidden: false }, size)).toThrow(TypeError);
    expect(scaleOf(5)).toBe(SCALE.max);
    expect(scaleOf(0.1)).toBe(SCALE.min);
    expect(scaleOf(1.2345)).toBe(1.23);
    expect(scaled(size, 2)).toEqual({ width: 800, height: 200 });
  });

  test("takes opaque, true or false, and keeps it only while it is true", () => {
    const size = { width: 400, height: 100 };
    const opaque = tracingStateOf({ at: [0, 0], hidden: false, opaque: true }, size);
    expect(opaque).toEqual({ at: [0, 0], hidden: false, scale: 1, opaque: true });
    expect(Object.isFrozen(opaque)).toBe(true);
    const clear = tracingStateOf({ at: [0, 0], hidden: false, opaque: false }, size);
    expect("opaque" in clear).toBe(false);
    expect(sameTracing(clear, tracingStateOf({ at: [0, 0], hidden: false }, size))).toBe(true);
    expect(sameTracing(clear, opaque)).toBe(false);
    expect(() => tracingStateOf({ at: [0, 0], hidden: false, opaque: "yes" }, size)).toThrow(
      TypeError,
    );
  });

  test("holds a point by its corner at its scale, and puts its strokes back on the sheet at it", () => {
    const size = { width: 400, height: 100 };
    expect(toTracing({ x: 300, y: 70 }, [100, 50], size, 2)).toEqual({ x: 100, y: 10 });
    expect(toTracing({ x: 1300, y: 70 }, [100, 50], size, 2)).toEqual({ x: 400, y: 10 });
    const back = onSheet(stroke(1, [100, 10, 0]), [100, 50], 2);
    expect(back.points.map(({ x, y }) => [x, y])).toEqual([[300, 70]]);
    expect(boxOnSheet({ minX: 0, minY: 0, maxX: 10, maxY: 5 }, [100, 50], 2)).toEqual({
      minX: 100,
      minY: 50,
      maxX: 120,
      maxY: 60,
    });
  });

  test("tells a place wholly off the sheet for a paper's size, which its real size may make so", () => {
    // A state checked against the largest paper may leave a smaller one wholly off.
    expect(whollyOff([-750, 100], LARGEST)).toBe(false);
    const read = { width: 400, height: 100 };
    expect(whollyOff([-750, 100], read)).toBe(true);
    expect(keptOn([-750, 100], read)).toEqual([0, 100]);
    expect(whollyOff([-400, 0], read)).toBe(true);
    expect(whollyOff([-399.9, 0], read)).toBe(false);
    expect(whollyOff([1000, 0], read)).toBe(false);
    expect(whollyOff([10000, 0], read)).toBe(true);
    expect(whollyOff([0, 14000], read)).toBe(true);
  });

  test("holds a point by its corner, kept to it, and puts its strokes back on the sheet", () => {
    const size = { width: 400, height: 100 };
    expect(onTracing({ x: 300, y: 150 }, [200, 100], size)).toBe(true);
    expect(onTracing({ x: 199, y: 150 }, [200, 100], size)).toBe(false);
    expect(toTracing({ x: 250, y: 260 }, [200, 100], size)).toEqual({ x: 50, y: 100 });
    const moved = onSheet(stroke(3, [10, 20, 5], [990, 30, 9]), [100, 50]);
    expect(moved.points.map(({ x, y }) => [x, y])).toEqual([
      [110, 70],
      [1090, 80],
    ]);
    // A stroke carried past the sheet's reach is kept to it.
    const far = onSheet(stroke(5, [10, 20, 5], [990, 30, 9]), [9500, 13980]);
    expect(far.points.map(({ x, y }) => [x, y])).toEqual([
      [9510, 14000],
      [10000, 14000],
    ]);
    expect(moved.id).toBe(3);
    // A style goes with it, its width as large as the paper's scale draws it, within its bounds.
    const styled = { pen: "marker", color: "#ffcc00", width: 18, opacity: 40 } as const;
    const widths = [2, 0.4, 4].map(
      (scale) => onSheet({ ...stroke(6, [10, 20, 5]), style: styled }, [0, 0], scale).style,
    );
    expect(widths).toEqual([
      { ...styled, width: 36 },
      { ...styled, width: 7.2 },
      { ...styled, width: 50 },
    ]);
    expect(
      onSheet({ ...stroke(7, [1, 1, 0]), style: { ...styled, width: 0.1 } }, [0, 0], 0.4).style
        ?.width,
    ).toBe(0.1);
    // The box moved with the paper is the moved stroke's, kept to the sheet as its points are.
    const traced = stroke(4, [10, 20, 5], [990, 30, 9], [-5, 13995, 12]);
    for (const at of [
      [100, 50],
      [9500, 10],
      [-30, 10],
      [0, 0],
    ] as const) {
      expect(boxOnSheet(boxOf(traced.points), at), String(at)).toEqual(
        boxOf(onSheet(traced, at).points),
      );
    }
    expect(Object.isFrozen(moved.points[0])).toBe(true);
    expect(tenthsOf(rectOf([-10, 13950], size))).toEqual({
      minX: 0,
      minY: 139500,
      maxX: 3900,
      maxY: 140000,
    });
  });
});

describe("the history of a task from paper", () => {
  const written = { kind: "write", t: 10, stroke: stroke(1, [5, 5, 10]), on: "tracing" };

  test("keeps the strokes of the tracing paper, and a sheet takes none", () => {
    expect(historyOf([written], true)).toEqual([written]);
    expect(() => historyOf([written])).toThrow(/on: none/);
    expect(() => historyOf([{ ...written, on: "sheet" }], true)).toThrow(/"tracing", or none/);
  });

  test("replays into a work that knows which strokes are the paper's", () => {
    const history = [
      written,
      { kind: "write", t: 20, stroke: stroke(2, [500, 500, 20]) },
      { kind: "undo", t: 30, removed: [2], restored: [] },
    ];
    const work = Work.restore(history, new Clock(), true);
    expect(work.onTracing(1)).toBe(true);
    expect(work.onTracing(2)).toBe(false);
    expect(work.traced).toBe(true);
    expect(work.history).toEqual(history);
    expect(() => Work.restore(history, new Clock())).toThrow(TypeError);
  });

  test("writes a stroke on the paper with its mark, and erases by layer", () => {
    const clock = new Clock();
    const work = new Work(clock);
    work.write(stroke(1, [50, 50, 1], [60, 50, 2]), "tracing");
    work.write(stroke(2, [50, 50, 3], [60, 50, 4]));
    expect(work.history.map((event) => "on" in event && event.on)).toEqual(["tracing", false]);
    const at = { x: 55, y: 50 };
    expect(
      work
        .near(at, at, 5)
        .map(({ id }) => id)
        .sort(),
    ).toEqual([1, 2]);
    expect(work.near(at, at, 5, "tracing").map(({ id }) => id)).toEqual([1]);
    expect(work.near(at, at, 5, "sheet").map(({ id }) => id)).toEqual([2]);
  });
});

describe("the work of a task from paper for checking", () => {
  const at = [200, 100] as const;
  const size = { width: 400, height: 100 };
  const tracing = { at, hidden: false };
  // One stroke on the tracing paper, from its corner, and one on the sheet below it.
  const onPaper = stroke(1, [20, 20, 0], [20, 70, 100]);
  const below = stroke(2, [300, 400, 3000], [300, 460, 3100]);
  const strokes = [onSheet(onPaper, at), below];
  const paper = { at, scale: 1, onTracing: (id: number) => id === 1 };

  test("crops the paper with the strokes, and multiplies the crop's picture into it", () => {
    const work = paperWorkForCheck(strokes, paper, tracing, rectOf(at, size), plain(8, 2, 128), 24);
    if (work === null) throw new Error("no work");
    const { crop, groups, tracing: lay } = work.submission;
    expect(lay).toEqual({ ...tracing, scale: 1 });
    expect(groups).toEqual(groupsOf(strokes));
    // The crop takes in the whole paper: its box reaches its corners, in tenths.
    expect(crop.exact.box).toEqual({ minX: 2000, minY: 1000, maxX: 6000, maxY: 4600 });
    const expected = cropOf(strokes, groups, 24, tenthsOf(rectOf(at, size)));
    if (expected === null) throw new Error("no crop");
    expect(crop.sheetBox).toEqual(expected.sheetBox);
    // Under the paper and away from the ink the crop is the picture's grey; elsewhere white.
    const png = work.png;
    expect(png.subarray(1, 4)).toEqual(Uint8Array.from([0x50, 0x4e, 0x47]));
    const ink = rasterOf(strokes, expected);
    layOver(ink, expected.width, plain(8, 2, 128), {
      left: expected.margins[1],
      top: expected.margins[0],
      right: expected.margins[1] + (4000 * expected.drawn) / expected.exact.median,
      bottom: expected.margins[0] + (1000 * expected.drawn) / expected.exact.median,
    });
    expect(ink.includes(128)).toBe(true);
    expect(ink[0]).toBe(255);
    expect(Object.isFrozen(work.submission.tracing.at)).toBe(true);
  });

  test("is RGB where a stroke has a style, the picture multiplied into each channel", () => {
    const liner = { pen: "liner", color: "#e5322d", width: 2, opacity: 100 } as const;
    const styled = [onSheet(onPaper, at), { ...below, style: liner }];
    const work = paperWorkForCheck(styled, paper, tracing, rectOf(at, size), plain(8, 2, 128), 24);
    if (work === null) throw new Error("no work");
    // IHDR's colour type, after the signature, its length and type, and width, height and depth.
    expect(work.png[8 + 8 + 9]).toBe(2);
    const crop = cropOf(styled, groupsOf(styled), 24, tenthsOf(rectOf(at, size)));
    if (crop === null) throw new Error("no crop");
    expect(work.submission.crop.frames).toEqual(crop.frames);
  });

  test("has a digest that holds where the paper lay and its strokes", () => {
    const work = paperWorkForCheck(strokes, paper, tracing, rectOf(at, size), null, 24);
    if (work === null) throw new Error("no work");
    const { crop, groups, digest } = work.submission;
    expect(digest).toBe(digestOf(strokes, crop, groups, paper));
    expect(digest).not.toBe(digestOf(strokes, crop, groups));
    expect(digest).not.toBe(
      digestOf(strokes, crop, groups, { at: [200, 101], scale: 1, onTracing: paper.onTracing }),
    );
    expect(digest).not.toBe(
      digestOf(strokes, crop, groups, { at, scale: 1, onTracing: () => false }),
    );
    // A scale tells in the digest; a scale of 1 adds nothing to it.
    expect(digest).not.toBe(digestOf(strokes, crop, groups, { ...paper, scale: 2 }));
  });

  test("goes back to its sheet, the paper where it lay, and to no other", () => {
    const work = paperWorkForCheck(strokes, paper, tracing, rectOf(at, size), null, 24);
    if (work === null) throw new Error("no work");
    const marks = marksOf(
      stored({
        submission: work.submission,
        marks: [{ kind: "frame", at: { group: "A" }, name: "Tutor's mark 1 of 1" }],
      }),
    );
    expect("tracing" in marks.submission).toBe(true);
    const places = placesOf(marks, strokes, null, undefined, paper);
    expect(places[0]?.ids.length).toBeGreaterThan(0);
    expect(() => placesOf(marks, strokes)).toThrow(/a task from paper's context/);
    expect(() =>
      placesOf(marks, strokes, null, undefined, {
        at: [0, 0],
        scale: 1,
        onTracing: paper.onTracing,
      }),
    ).toThrow(/lie elsewhere/);
    // A sheet's context is no task from paper's, which a sheet's marks never go back to.
    const { tracing: _, ...sheet } = work.submission;
    const sheets = marksOf(stored({ submission: sheet, marks: [] }));
    expect(() => placesOf(sheets, strokes, null, undefined, paper)).toThrow(
      /a sheet's context, and this is a task from paper/,
    );
  });

  test("stands a verdict by the strokes nearest its box, a group each, or at its box", () => {
    const work = paperWorkForCheck(strokes, paper, tracing, rectOf(at, size), null, 24);
    if (work === null) throw new Error("no work");
    const [top, left, bottom, right] = work.submission.crop.sheetBox;
    const on = ([ymin, xmin, ymax, xmax]: readonly [number, number, number, number]) => ({
      minX: left + ((right - left) * xmin) / 1000,
      minY: top + ((bottom - top) * ymin) / 1000,
      maxX: left + ((right - left) * xmax) / 1000,
      maxY: top + ((bottom - top) * ymax) / 1000,
    });
    const verdict = (box: [number, number, number, number], correct: boolean) => ({
      kind: "verdict",
      at: { box },
      correct,
      name: "Task",
    });
    // The paper's stroke, near the first box and the last; the sheet's, near the second; none
    // near the third, far right.
    const far = [0, 900, 100, 1000] as [number, number, number, number];
    const loose = [0, 0, 300, 150] as [number, number, number, number];
    const marks = marksOf(
      stored({
        submission: work.submission,
        marks: [
          verdict([100, 60, 250, 140], true),
          verdict([800, 150, 1000, 300], false),
          verdict(far, true),
          verdict(loose, false),
        ],
      }),
    );
    const places = placesOf(marks, strokes, null, undefined, paper);
    expect(places).toEqual([
      { ids: [], box: { minX: 220, minY: 120, maxX: 220, maxY: 170 }, correct: true },
      { ids: [], box: { minX: 300, minY: 400, maxX: 300, maxY: 460 }, correct: false },
      // No strokes within its reach: where the model saw the answer, which may be ink on the photo.
      { ids: [], box: on(far), correct: true },
      // The stroke it is nearest stands by a nearer verdict already.
      { ids: [], box: on(loose), correct: false },
    ]);
    const first = places[0];
    if (!first) throw new Error("no place");
    expect(shownOf(first, () => undefined)).toEqual(first.box);
  });

  test("takes a verdict at a box alone, with whether it is right, and on no sheet", () => {
    const work = paperWorkForCheck(strokes, paper, tracing, rectOf(at, size), null, 24);
    if (work === null) throw new Error("no work");
    const of = (mark: object) => () =>
      marksOf(stored({ submission: work.submission, marks: [mark] }));
    const box = { box: [0, 0, 500, 500] };
    expect(of({ kind: "verdict", at: { group: "A" }, correct: true, name: "T" })).toThrow(
      /a verdict stands at a box alone/,
    );
    expect(of({ kind: "verdict", at: box, name: "T" })).toThrow(/correct: whether the answer/);
    expect(of({ kind: "verdict", at: box, correct: "yes", name: "T" })).toThrow(/correct/);
    expect(of({ kind: "verdict", at: box, correct: true, name: " " })).toThrow(/name/);
    expect(of({ kind: "line_marker", at: { group: "A" }, name: "T" })).toThrow(
      /a line marker stands at a box alone/,
    );
    expect(of({ kind: "line_marker", at: box, name: "" })).toThrow(/name/);
    expect(of({ kind: "underline", at: box, name: "T" })).toThrow(
      /"frame", "line_marker" and "verdict" marks/,
    );
    // A wavy line is no mark: api sends none.
    expect(of({ kind: "wavy_line", at: box, name: "T" })).toThrow(/not "wavy_line"/);
    const { tracing: _, ...sheet } = work.submission;
    expect(() =>
      marksOf(
        stored({
          submission: sheet,
          marks: [{ kind: "verdict", at: box, correct: true, name: "T" }],
        }),
      ),
    ).toThrow(/the sheet draws "frame" and "line_marker" marks, not "verdict"/);
  });

  test("stands a line marker under the line of the strokes its box takes, or at its box, for the mistake may be the photo's ink", () => {
    const work = paperWorkForCheck(strokes, paper, tracing, rectOf(at, size), null, 24);
    if (work === null) throw new Error("no work");
    const [top, left, bottom, right] = work.submission.crop.sheetBox;
    const far: [number, number, number, number] = [0, 900, 100, 1000];
    const marker = (box: [number, number, number, number]) => ({
      kind: "line_marker",
      at: { box },
      name: "Tutor's mark: where the mistake is. Open the hint",
    });
    const marks = marksOf(
      stored({ submission: work.submission, marks: [marker([0, 0, 1000, 1000]), marker(far)] }),
    );
    expect(marks.marks[0]).toEqual(marker([0, 0, 1000, 1000]));
    const [taken, none] = placesOf(marks, strokes, null, undefined, paper);
    if (!taken || !none) throw new Error("no place");
    expect(taken.ids.length).toBeGreaterThan(0);
    expect(taken.line).toBe(true);
    // Its strokes erased, it goes with them.
    expect(shownOf(taken, () => undefined)).toBeNull();
    const there = {
      minX: left + ((right - left) * far[1]) / 1000,
      minY: top + ((bottom - top) * far[0]) / 1000,
      maxX: left + ((right - left) * far[3]) / 1000,
      maxY: top + ((bottom - top) * far[2]) / 1000,
    };
    expect(none).toEqual({ ids: [], box: there, line: true });
    expect(shownOf(none, () => undefined)).toEqual(there);
  });

  test("is none with no stroke on the sheet or the paper", () => {
    expect(paperWorkForCheck([], paper, tracing, rectOf(at, size), null, 24)).toBeNull();
  });
});

describe("the crop's picture", () => {
  test("is grey by its luma, over white where it is transparent", () => {
    const rgba = Uint8Array.from([255, 0, 0, 255, 0, 0, 0, 0, 10, 20, 30, 255]);
    expect([...grayOf(rgba, 3, 1).gray]).toEqual([76, 255, 18]);
    expect(() => grayOf(rgba, 2, 1)).toThrow(RangeError);
  });

  test("lies over the ink multiplied, shrunk by the means of its pixels", () => {
    const ink = new Uint8Array(4 * 2).fill(255);
    ink[0] = 0;
    // A picture of four columns, 100 and 200 by turns, laid over two pixels of the first row.
    const picture = { gray: Uint8Array.from([100, 200, 100, 200]), width: 4, height: 1 };
    layOver(ink, 4, picture, { left: 0, top: 0, right: 2, bottom: 1 });
    expect([...ink]).toEqual([0, 150, 255, 255, 255, 255, 255, 255]);
  });

  test("lies over each channel of RGB alike", () => {
    const ink = Uint8Array.from([255, 255, 255, 10, 99, 214]);
    const picture = { gray: Uint8Array.from([100, 200]), width: 2, height: 1 };
    layOver(ink, 2, picture, { left: 0, top: 0, right: 2, bottom: 1 }, 3);
    expect([...ink]).toEqual([100, 100, 100, 8, 78, 168]);
  });

  test("grows by the pixel nearest each centre", () => {
    const ink = new Uint8Array(4).fill(255);
    layOver(
      ink,
      4,
      { gray: Uint8Array.from([0, 200]), width: 2, height: 1 },
      {
        left: 0,
        top: 0,
        right: 4,
        bottom: 1,
      },
    );
    expect([...ink]).toEqual([0, 0, 200, 200]);
  });

  test("lays nothing where the paper has no size", () => {
    const ink = new Uint8Array(4).fill(255);
    layOver(ink, 2, plain(2, 2, 0), { left: 1, top: 0, right: 1, bottom: 2 });
    layOver(ink, 2, plain(2, 2, 0), { left: 0, top: 1, right: 2, bottom: 1 });
    expect([...ink]).toEqual([255, 255, 255, 255]);
  });

  test("leaves the pixels beyond the crop as they are", () => {
    const ink = new Uint8Array(4).fill(255);
    layOver(ink, 2, plain(2, 2, 0), { left: -1, top: -1, right: 1, bottom: 1 });
    expect([...ink]).toEqual([0, 255, 255, 255]);
    expect(tenths(TRACING.width)).toBe(8000);
  });
});
