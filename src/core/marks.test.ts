import { describe, expect, test } from "vitest";
import type { Cell } from "./boxes.js";
import { budget } from "./budget.fixture.js";
import {
  cropTo,
  type FinalStroke,
  groupsFrom,
  type ProtocolCropSet,
  type ProtocolGroup,
  strokesOf,
  type TenthsBox,
  tenthsOf,
  vectorsOf,
} from "./contracts.fixture.js";
import { CROP, type Crop, cropOf } from "./crop.js";
import { around, type Box, boxOf, tenths } from "./geometry.js";
import { groupsOf } from "./groups.js";
import type { HistoryEvent } from "./history.js";
import type { Stroke } from "./ink.js";
import {
  digestOf,
  lineOf,
  type Mark,
  type Marks,
  marksOf,
  placesOf,
  type SheetSubmission,
  SNAP_RULE,
  type SnapRule,
  type Submission,
  shownOf,
  snapOf,
} from "./marks.js";
import {
  answer,
  CROP_SHEETS,
  crowd,
  Hand,
  limit,
  random,
  SHEETS,
  staircase,
  stroke,
  whole,
} from "./sheets.fixture.js";
import { cellsForCheck } from "./submission.js";
import { erased } from "./workbooks.fixture.js";

// The tutor's marks on the sheet, on strokes code draws, as every test's strokes are:
// the synthetic sheets, crowded sheets of a seeded generator, and a few strokes of a test's own. A
// submission is what the element gives with its crop: the crop's numbers, the
// groups and their digest. The rule of snapping is checked against the rule written out once more
// in BigInt from its words — the box laid on the sheet by the crop's sheet_box — where nothing
// rounds.

const SHEETS_OF_THE_MARKS = [...SHEETS, ...CROP_SHEETS];

const DIGITS = CROP.heights;

type Fractions = readonly [number, number, number, number];

/**
 * What the element gives with its crop at `digit`: the crop's numbers, the groups and their
 * digest — the crop whole here, for the tests read its heights too.
 */
function submissionOf(
  strokes: readonly Stroke[],
  digit: number = CROP.digit,
): SheetSubmission & { crop: Crop } {
  const groups = groupsOf(strokes);
  const crop = cropOf(strokes, groups, digit);
  if (crop === null) throw new Error("the sheet has no crop");
  return { crop, groups, digest: digestOf(strokes, crop, groups) };
}

/** Every stroke a history wrote, erased or not: what the sheet has known. */
function knownOf(history: readonly HistoryEvent[]): Stroke[] {
  return history.flatMap((event) => (event.kind === "write" ? [event.stroke] : []));
}

/**
 * The box of a stroke's points by its ID while the sheet shows it: not erased, nor among the
 * `hidden`, which the eraser under way has taken from the screen.
 */
function onScreen(strokes: readonly Stroke[], hidden: ReadonlySet<number> = new Set()) {
  const shown = new Map(strokes.map((stroke) => [stroke.id, stroke]));
  return (id: number): Box | undefined => {
    const stroke = hidden.has(id) ? undefined : shown.get(id);
    return stroke && boxOf(stroke.points);
  };
}

/** A frame at a box of the crop. */
function frameAt(box: Fractions, name = "the place the model named"): Mark {
  return { kind: "frame", at: { box }, name };
}

/** The frame of the group `label` on the crop. */
function frameOf(crop: Crop, label: string): Fractions {
  const frame = crop.frames.find((each) => each.label === label);
  if (frame === undefined) throw new Error(`no group ${label}`);
  return frame.box;
}

/** The same sheet in another hand: other IDs, the strokes in another order, each one backwards. */
function otherwise(strokes: readonly Stroke[]): Stroke[] {
  return strokes
    .map((each) => ({ ...each, id: 1000 - each.id, points: [...each.points].reverse() }))
    .sort((a, b) => ((a.id * 13) % 23) - ((b.id * 13) % 23));
}

/** A box of whole thousandths from a seed's numbers: min < max, anywhere on the crop. */
function boxFrom(next: () => number): Fractions {
  const pair = (): [number, number] => {
    const a = Math.floor(next() * 1001);
    const b = Math.floor(next() * 1001);
    if (a !== b) return [Math.min(a, b), Math.max(a, b)];
    return a === 1000 ? [999, 1000] : [a, a + 1];
  };
  const [ymin, ymax] = pair();
  const [xmin, xmax] = pair();
  return [ymin, xmin, ymax, xmax];
}

/**
 * An edge of a box, in whole thousandths, where the widened edge falls on a whole tenth: the left
 * edge for −1, the right for 1. There 1000 × ((px − B.xmin) × D′ + mx × H) = (fx × w ± margin × D′)
 * × H.
 */
function edgeOn(crop: Crop, side: -1 | 1): { fx: number; px: number } {
  const {
    drawn,
    width,
    margins: [, left],
    exact: { box, median: unit },
  } = crop;
  for (let fx = 1; fx < 1000; fx++) {
    const across = (fx * width + side * SNAP_RULE.margin * drawn) * unit - 1000 * left * unit;
    const px = box.minX + across / (1000 * drawn);
    if (across > 0 && across % (1000 * drawn) === 0 && px <= 10 * 1000) return { fx, px };
  }
  throw new Error("no edge falls on a whole tenth");
}

describe("the snapping", () => {
  test("takes a point on the edge of the widened box, and not one a tenth of a unit past it", () => {
    const { crop } = submissionOf(staircase().work.strokes);
    const y = (crop.exact.box.minY + crop.exact.box.maxY) / 20;
    const west = edgeOn(crop, -1);
    const east = edgeOn(crop, 1);
    for (const px of [west.px, east.px]) expect(tenths(px / 10)).toBe(px);
    const at = (id: number, px: number) => stroke(id, [px / 10, y, 0]);
    expect(snapOf([0, west.fx, 1000, 1000], crop, [at(1, west.px), at(2, west.px - 1)])).toEqual([
      1,
    ]);
    expect(snapOf([0, 0, 1000, east.fx], crop, [at(1, east.px), at(2, east.px + 1)])).toEqual([1]);
  });

  test("takes a stroke with two thirds of its points in the box, not one with less, nor one with none at a share of 0", () => {
    const { crop } = submissionOf(staircase().work.strokes);
    const frame = frameOf(crop, "A");
    const [ymin, xmin, ymax, xmax] = frame;
    const [top, left, bottom, right] = crop.sheetBox;
    // A place in the middle of the frame of A, and one far off the crop.
    const x = left + ((xmin + xmax) / 2000) * (right - left);
    const y = top + ((ymin + ymax) / 2000) * (bottom - top);
    const twoOfThree = stroke(1, [x, y, 0], [x, y, 10], [990, 1390, 20]);
    const half = stroke(2, [x, y, 0], [990, 1390, 10]);
    const none = stroke(3, [990, 1390, 0]);
    const strokes = [twoOfThree, half, none];
    expect(snapOf(frame, crop, strokes)).toEqual([1]);
    expect(snapOf(frame, crop, strokes, { margin: 250, share: [1, 2] })).toEqual([1, 2]);
    expect(snapOf(frame, crop, strokes, { margin: 250, share: [0, 1] })).toEqual([1, 2]);
    expect(snapOf(frame, crop, strokes, { margin: 250, share: [1, 1] })).toEqual([]);
  });

  test("with the frame of a group takes at least its strokes, at every height and margin", () => {
    for (const make of SHEETS_OF_THE_MARKS) {
      const { name, work } = make();
      for (const digit of DIGITS) {
        const { crop, groups } = submissionOf(work.strokes, digit);
        for (const margin of [0, 125, 250, 500]) {
          for (const { label, ids } of groups) {
            const taken = snapOf(frameOf(crop, label), crop, work.strokes, {
              margin,
              share: [1, 1],
            });
            expect(taken, `${name}, ${digit} px, ${margin}, ${label}`).toEqual(
              expect.arrayContaining([...ids]),
            );
          }
        }
      }
    }
  });

  test("with a larger box takes no fewer strokes", () => {
    for (const seed of Array.from({ length: 60 }, (_, n) => n + 1)) {
      const strokes = crowd(seed);
      const { crop } = submissionOf(strokes);
      const next = random(seed + 500);
      for (let n = 0; n < 10; n++) {
        const [ymin, xmin, ymax, xmax] = boxFrom(next);
        const grown: Fractions = [
          Math.max(ymin - Math.floor(next() * 100), 0),
          Math.max(xmin - Math.floor(next() * 100), 0),
          Math.min(ymax + Math.floor(next() * 100), 1000),
          Math.min(xmax + Math.floor(next() * 100), 1000),
        ];
        const rule: SnapRule = { margin: 250, share: [0, 1] };
        const small = snapOf([ymin, xmin, ymax, xmax], crop, strokes, rule);
        expect(snapOf(grown, crop, strokes, rule), `seed ${seed}`).toEqual(
          expect.arrayContaining(small),
        );
      }
    }
  });

  test("takes the same wherever the work lies on the sheet, at its edge too", () => {
    const strokes = staircase().work.strokes;
    const { crop } = submissionOf(strokes);
    const points = strokes.flatMap(({ points }) => points);
    const minX = Math.min(...points.map(({ x }) => x));
    const minY = Math.min(...points.map(({ y }) => y));
    const maxY = Math.max(...points.map(({ y }) => y));
    const lower = Math.floor(1400 - maxY);
    for (const [dx, dy] of [
      [-minX, -minY],
      [3.7, 0],
      [0, lower],
      [-minX, lower - 0.1],
    ] as const) {
      const moved = strokes.map((each) => ({
        ...each,
        points: each.points.map((point) => ({
          ...point,
          x: (tenths(point.x) + tenths(dx)) / 10,
          y: (tenths(point.y) + tenths(dy)) / 10,
        })),
      }));
      const there = submissionOf(moved).crop;
      expect(there.frames).toEqual(crop.frames);
      expect([there.width, there.height, there.margins]).toEqual([
        crop.width,
        crop.height,
        crop.margins,
      ]);
      const next = random(7);
      for (let n = 0; n < 40; n++) {
        const box = boxFrom(next);
        expect(snapOf(box, there, moved), `${dx}, ${dy}`).toEqual(snapOf(box, crop, strokes));
      }
    }
  });

  test("widens a box in the margin past the sheet's edge first, so it takes the ink at the edge", () => {
    // A line at the sheet's left edge: the crop's margin lies past the edge, off the sheet.
    const hand = new Hand();
    hand.line(0, 100, 0, 136);
    const { crop } = submissionOf(hand.work.strokes);
    expect(crop.sheetBox[1]).toBeLessThan(0);
    // A box in the margin, a px short of the ink.
    const box: Fractions = [0, 0, 1000, Math.floor((1000 * (crop.margins[1] - 1)) / crop.width)];
    expect(snapOf(box, crop, hand.work.strokes)).toEqual([1]);
    expect(snapOf(box, crop, hand.work.strokes, { margin: 0, share: [2, 3] })).toEqual([]);
  });

  test("is checked: a margin of whole thousandths from 0 to 1000, and a share no more than 1", () => {
    const { crop } = submissionOf(staircase().work.strokes);
    const bad: SnapRule[] = [
      { margin: -1, share: [2, 3] },
      { margin: 1001, share: [2, 3] },
      { margin: 0.5, share: [2, 3] },
      { margin: 250, share: [-1, 3] },
      { margin: 250, share: [4, 3] },
      { margin: 250, share: [1, 0] },
      { margin: 250, share: [1, 1001] },
      { margin: 250, share: [0.5, 2] },
      { margin: 250, share: [Number.NaN, 2] },
    ];
    for (const rule of bad) {
      expect(() => snapOf([0, 0, 1000, 1000], crop, [], rule), JSON.stringify(rule)).toThrow(
        RangeError,
      );
    }
    expect(Object.isFrozen(SNAP_RULE)).toBe(true);
  });
});

describe("a mark", () => {
  /** A sheet of «12» and «3» apart, sent for checking. */
  function sent() {
    const hand = new Hand();
    const twelve = hand.write("12", 100, 100);
    hand.wait(3000);
    const three = hand.write("3", 400, 100);
    return { hand, twelve, three, submission: submissionOf(hand.work.strokes) };
  }

  test("holds the strokes its box takes, as the model saw them; what is written after is none of it", () => {
    const { hand, twelve, submission } = sent();
    hand.wait(3000);
    // Written after the submission, over «12».
    const later = hand.write("1", 120, 104);
    const [first, ...rest] = twelve;
    hand.erase([first ?? 0]);
    const known = knownOf(hand.work.history);
    const [placed] = placesOf(
      { submission, marks: [frameAt(frameOf(submission.crop, "A"))] },
      known,
    );
    if (placed === null || placed === undefined) throw new Error("no place");
    expect(placed.ids).toEqual(twelve);
    expect(placed.ids.some((id) => later.includes(id))).toBe(false);
    const points = known.filter(({ id }) => twelve.includes(id)).flatMap(({ points }) => points);
    expect(placed.box).toEqual(boxOf(points));
    // On the sheet it shows what is left of «12».
    const left = hand.work.strokes.filter(({ id }) => rest.includes(id));
    expect(shownOf(placed, onScreen(hand.work.strokes))).toEqual(
      boxOf(left.flatMap(({ points }) => points)),
    );
  });

  test("of a group holds its strokes by the table, and one of an answer cell holds none on a sheet, which takes no zones", () => {
    const { hand, twelve, submission } = sent();
    const places = placesOf(
      {
        submission,
        marks: [
          { kind: "frame", at: { group: "A" }, name: "this" },
          { kind: "frame", at: { cell: { item: 1, slot: 1 } }, name: "the answer" },
        ],
      },
      knownOf(hand.work.history),
    );
    expect(places[0]?.ids).toEqual(twelve);
    expect(places[1]).toBeNull();
  });

  test("of a box over empty paper has no place", () => {
    const { hand, submission } = sent();
    const marks: Marks = { submission, marks: [frameAt([0, 0, 1, 1])] };
    expect(placesOf(marks, knownOf(hand.work.history))).toEqual([null]);
  });

  test("shows its strokes as they are now: fewer as they are erased, none when all are, all again with undo", () => {
    const { hand, twelve, submission } = sent();
    const [placed] = placesOf(
      { submission, marks: [{ kind: "frame", at: { group: "A" }, name: "this" }] },
      knownOf(hand.work.history),
    );
    if (placed === null || placed === undefined) throw new Error("no place");
    const all = shownOf(placed, onScreen(hand.work.strokes));
    expect(all).toEqual(placed.box);
    hand.wait(3000);
    hand.write("4", 104, 102);
    expect(shownOf(placed, onScreen(hand.work.strokes))).toEqual(all);
    // The eraser under way has them off the screen already.
    expect(shownOf(placed, onScreen(hand.work.strokes, new Set(twelve)))).toBeNull();
    hand.erase(twelve);
    expect(shownOf(placed, onScreen(hand.work.strokes))).toBeNull();
    hand.undo();
    expect(shownOf(placed, onScreen(hand.work.strokes))).toEqual(all);
    hand.clear();
    expect(shownOf(placed, onScreen(hand.work.strokes))).toBeNull();
    hand.undo();
    expect(shownOf(placed, onScreen(hand.work.strokes))).toEqual(all);
  });

  test("comes the same whatever the IDs and the order of the strokes, the way each went, and a trip through JSON", () => {
    for (const make of SHEETS) {
      const { name, work } = make();
      const strokes = work.strokes;
      const other = otherwise(strokes);
      const submission = submissionOf(strokes);
      const theirs = submissionOf(other);
      expect(theirs.crop.frames, name).toEqual(submission.crop.frames);
      const next = random(11);
      const marks = Array.from({ length: 20 }, () => frameAt(boxFrom(next)));
      const mine = placesOf({ submission, marks }, strokes);
      const given = marksOf(JSON.parse(JSON.stringify({ submission: theirs, marks })));
      const back = placesOf(given, other).map(
        (placed) =>
          placed && { ...placed, ids: placed.ids.map((id) => 1000 - id).sort((a, b) => a - b) },
      );
      expect(back, name).toEqual(mine);
    }
  });

  test("comes back to its own sheet after erasing, undo and clearing, and to no other", () => {
    const { hand, twelve, three, submission } = sent();
    hand.erase(twelve);
    hand.clear();
    hand.undo();
    hand.undo();
    hand.clear();
    const marks: Marks = { submission, marks: [frameAt(frameOf(submission.crop, "B"))] };
    expect(placesOf(marks, knownOf(hand.work.history))[0]?.ids).toEqual(three);
    // Another element's sheet: strokes of the same IDs, elsewhere.
    const other = new Hand();
    other.write("12", 600, 900);
    other.wait(3000);
    other.write("3", 100, 400);
    expect(() => placesOf(marks, knownOf(other.work.history))).toThrow(TypeError);
    expect(() => placesOf(marks, knownOf(other.work.history))).toThrow(/not this sheet's/);
    // A sheet that has known none of them.
    expect(() => placesOf(marks, [])).toThrow(/not this sheet's/);
    // The same strokes, but for a point a tenth of a unit off: another sheet's too.
    const nudged = knownOf(hand.work.history).map((stroke) =>
      stroke.id === three[0]
        ? {
            ...stroke,
            points: stroke.points.map((point, n) =>
              n === 0 ? { ...point, x: point.x + 0.1 } : point,
            ),
          }
        : stroke,
    );
    expect(() => placesOf(marks, nudged)).toThrow(/not this sheet's/);
  });

  test("is not placed by a context changed since the sheet gave it", () => {
    const { hand, submission } = sent();
    const known = knownOf(hand.work.history);
    const marks: Marks = { submission, marks: [frameAt(frameOf(submission.crop, "B"))] };
    expect(() => placesOf(marks, known)).not.toThrow();
    const [first, second] = submission.crop.frames;
    if (first === undefined || second === undefined) throw new Error("two groups");
    const changes: SheetSubmission[] = [
      // A frame of another group's place: the frames are the context's, and the digest holds them.
      {
        ...submission,
        crop: { ...submission.crop, frames: [{ ...first, box: second.box }, second] },
      },
      // The table in another order: the IDs of a group as the sheet did not give them.
      {
        ...submission,
        groups: submission.groups.map((group) => ({ ...group, ids: [...group.ids].reverse() })),
      },
      // A digest of its own.
      { ...submission, digest: "0".repeat(16) },
    ];
    for (const changed of changes) {
      const given = marksOf(JSON.parse(JSON.stringify({ ...marks, submission: changed })));
      expect(() => placesOf(given, known)).toThrow(/not this sheet's, or it was changed/);
    }
  });
});

describe("the digest of a submission", () => {
  const { work } = staircase();
  const strokes = work.strokes;
  const groups = groupsOf(strokes);
  // At 32 px, not the default: the test pins how the digest is written, whatever the default.
  const crop = cropOf(strokes, groups, 32);
  if (crop === null) throw new Error("the sheet has no crop");
  const digest = digestOf(strokes, crop, groups);

  test("is 16 hex digits, the same for the strokes in any order", () => {
    expect(digest).toMatch(/^[0-9a-f]{16}$/);
    // A context a consumer kept goes on matching only while the digest does: a new way of writing
    // it is a new version of the context, and this test says so.
    expect(digest).toBe("90ceddb590b89425");
    expect(digestOf([...strokes].reverse(), crop, groups)).toBe(digest);
  });

  test("holds every point as the rules see it: in tenths of a unit and whole milliseconds", () => {
    const [first] = strokes;
    if (first === undefined) throw new Error("no stroke");
    const moved = (change: (point: Stroke["points"][number]) => Stroke["points"][number]) =>
      digestOf(
        strokes.map((stroke) =>
          stroke === first
            ? { ...first, points: first.points.map((p, n) => (n === 0 ? change(p) : p)) }
            : stroke,
        ),
        crop,
        groups,
      );
    // Less than a tenth, and less than half a millisecond: nothing the rules see.
    const near = (v: number) =>
      Math.round(10 * v + 0.2) === Math.round(10 * v) ? v + 0.02 : v - 0.02;
    expect(moved((p) => ({ ...p, x: near(p.x) }))).toBe(digest);
    expect(
      moved((p) => ({
        ...p,
        t: Math.round(p.t) === Math.round(p.t + 0.2) ? p.t + 0.2 : p.t - 0.2,
      })),
    ).toBe(digest);
    // The pressure is none of it.
    expect(moved((p) => ({ ...p, p: 1 - p.p }))).toBe(digest);
    // A tenth, a millisecond, or the points in another order: another digest.
    expect(moved((p) => ({ ...p, x: p.x + 0.1 }))).not.toBe(digest);
    expect(moved((p) => ({ ...p, y: p.y - 0.1 }))).not.toBe(digest);
    expect(moved((p) => ({ ...p, t: p.t + 1 }))).not.toBe(digest);
    expect(
      digestOf(
        strokes.map((stroke) =>
          stroke === first ? { ...first, points: [...first.points].reverse() } : stroke,
        ),
        crop,
        groups,
      ),
    ).not.toBe(first.points.length > 1 ? digest : "");
  });

  test("holds the whole numbers of the context, but not sheet_box", () => {
    expect(digestOf(strokes, { ...crop, drawn: crop.drawn - 1 }, groups)).not.toBe(digest);
    expect(
      digestOf(strokes, { ...crop, margins: [crop.margins[0] + 1, crop.margins[1]] }, groups),
    ).not.toBe(digest);
    const { box, median } = crop.exact;
    expect(
      digestOf(
        strokes,
        { ...crop, exact: { box: { ...box, maxY: box.maxY + 1 }, median } },
        groups,
      ),
    ).not.toBe(digest);
    expect(digestOf(strokes, { ...crop, exact: { box, median: median + 1 } }, groups)).not.toBe(
      digest,
    );
    // sheet_box comes from the numbers above, and is checked against them within its slack.
    const elsewhere = { ...crop, sheetBox: [0, 0, 1, 1] as const };
    expect(digestOf(strokes, elsewhere, groups)).toBe(digest);
  });
});

/** Values the check of marks refuses: a TypeError each, whose message the pattern matches. */
function refused(cases: readonly (readonly [unknown, RegExp])[]): void {
  for (const [value, message] of cases) {
    expect(() => marksOf(value), String(message)).toThrow(TypeError);
    expect(() => marksOf(value), String(message)).toThrow(message);
  }
}

describe("the marks given", () => {
  const hand = new Hand();
  hand.write("12", 100, 100);
  hand.wait(3000);
  hand.write("3", 400, 100);
  const submission = submissionOf(hand.work.strokes);
  const good: Marks = {
    submission,
    marks: [
      { kind: "frame", at: { group: "A" }, name: "this" },
      { kind: "frame", at: { box: [100, 100, 900, 900] }, name: "that" },
      { kind: "frame", at: { cell: { item: 1, slot: 1 } }, name: "the answer" },
    ],
  };

  /** A copy of the good marks through JSON, with values set at paths of fields: undefined takes one out. */
  function changed(...changes: [readonly (string | number)[], unknown][]): unknown {
    const copy: unknown = JSON.parse(JSON.stringify(good));
    for (const [path, value] of changes) {
      let at = copy as Record<string | number, unknown>;
      for (const key of path.slice(0, -1)) at = at[key] as Record<string | number, unknown>;
      const last = path.at(-1) ?? "";
      if (value === undefined) Reflect.deleteProperty(at, last);
      else at[last] = value;
    }
    return copy;
  }

  test("are taken as they are, fields the sheet does not read passed over", () => {
    const given = marksOf(
      changed(
        [["extra"], 1],
        [["marks", 0, "colour"], "blue"],
        [["submission", "crop", "extra"], true],
      ),
    );
    expect(given.marks).toEqual(good.marks);
    const back = given.submission;
    if (!("crop" in back)) throw new Error("not a sheet's context");
    expect(back.groups).toEqual(submission.groups);
    expect(back.crop.sheetBox).toEqual(submission.crop.sheetBox);
    expect(back.crop.frames).toEqual(submission.crop.frames);
    // A sheet_box a store kept to fewer digits than JSON: the crop's whole numbers stand.
    const rounded = marksOf(
      changed([
        ["submission", "crop", "sheetBox"],
        submission.crop.sheetBox.map((v) => Number(v.toFixed(7))),
      ]),
    );
    expect(rounded.submission).toMatchObject({ crop: { sheetBox: submission.crop.sheetBox } });
  });

  test("are a TypeError, which names the field, when they are not the marks of a submission", () => {
    const [a, b] = submission.groups;
    const sheetBox = submission.crop.sheetBox;
    const cases: [unknown, RegExp][] = [
      [null, /^marks: an object/],
      [undefined, /^marks: an object/],
      [changed([["marks"], "all"]), /^marks\.marks: a list/],
      [changed([["marks", 0, "kind"], "underline"]), /^marks\.marks\[0\]\.kind/],
      [changed([["marks", 0, "name"], " "]), /^marks\.marks\[0\]\.name/],
      [changed([["marks", 1, "name"], undefined]), /^marks\.marks\[1\]\.name/],
      [changed([["marks", 0, "at", "cell"], "x"]), /^marks\.marks\[0\]\.at: one of/],
      [changed([["marks", 0, "at"], {}]), /^marks\.marks\[0\]\.at: one of/],
      [changed([["marks", 0, "at", "group"], "Z"]), /^marks\.marks\[0\]\.at\.group/],
      [changed([["marks", 2, "at", "cell"], "answer"]), /^marks\.marks\[2\]\.at\.cell: an object/],
      [changed([["marks", 2, "at", "cell", "item"], 0]), /^marks\.marks\[2\]\.at\.cell\.item/],
      [changed([["marks", 2, "at", "cell", "slot"], 1.5]), /^marks\.marks\[2\]\.at\.cell\.slot/],
      [changed([["submission", "boxes"], []]), /^marks\.submission: a sheet's context/],
      [
        changed([
          ["marks", 1, "at", "box"],
          [100, 100, 100, 900],
        ]),
        /^marks\.marks\[1\]\.at\.box/,
      ],
      [
        changed([
          ["marks", 1, "at", "box"],
          [100, 100, 900.5, 900],
        ]),
        /^marks\.marks\[1\]\.at\.box/,
      ],
      [
        changed([
          ["marks", 1, "at", "box"],
          [100, 100, 900, 1001],
        ]),
        /^marks\.marks\[1\]\.at\.box/,
      ],
      [
        changed([
          ["marks", 1, "at", "box"],
          [100, 100, 900],
        ]),
        /^marks\.marks\[1\]\.at\.box/,
      ],
      [changed([["submission", "groups"], []]), /^marks\.submission\.groups:/],
      [
        changed([["submission", "groups", 1, "label"], "A"]),
        /^marks\.submission\.groups\[1\]\.label/,
      ],
      [
        changed([
          ["submission", "groups", 1, "ids"],
          [...(b?.ids ?? []), a?.ids[0]],
        ]),
        /^marks\.submission\.groups\[1\]\.ids/,
      ],
      [changed([["submission", "groups", 0, "ids"], []]), /^marks\.submission\.groups\[0\]\.ids/],
      [changed([["submission", "crop", "drawn"], 0]), /^marks\.submission\.crop\.drawn/],
      [changed([["submission", "crop", "width"], 199]), /^marks\.submission\.crop\.width/],
      [changed([["submission", "crop", "margins"], [12]]), /^marks\.submission\.crop\.margins/],
      [
        changed([["submission", "crop", "exact", "median"], 149]),
        /^marks\.submission\.crop\.exact\.median/,
      ],
      [
        changed([["submission", "crop", "exact", "box", "minX"], -1]),
        /^marks\.submission\.crop\.exact\.box\.minX/,
      ],
      [
        changed([["submission", "crop", "sheetBox", 0], sheetBox[0] + 1e-3]),
        /^marks\.submission\.crop\.sheetBox/,
      ],
      [
        changed([["submission", "crop", "frames"], submission.crop.frames.slice(0, -1)]),
        /^marks\.submission\.crop\.frames:/,
      ],
      [
        changed([["submission", "crop", "frames", 0, "label"], "B"]),
        /^marks\.submission\.crop\.frames\[0\]\.label/,
      ],
      [
        changed([
          ["submission", "crop", "frames", 0, "box"],
          [0, 0, 0, 0],
        ]),
        /^marks\.submission\.crop\.frames\[0\]\.box/,
      ],
      [changed([["submission", "digest"], undefined]), /^marks\.submission\.digest/],
      [changed([["submission", "digest"], 1234]), /^marks\.submission\.digest/],
      [changed([["submission", "digest"], "0123456789abcde"]), /^marks\.submission\.digest/],
      [changed([["submission", "digest"], "0123456789ABCDEF"]), /^marks\.submission\.digest/],
    ];
    refused(cases);
  });
});

describe("a line marker", () => {
  // Strokes of a test's own, on one line but for the last: the first, 40 units high, is the one
  // the model's box takes; the second lies three quarters within its band, the third three
  // eighths, the fourth, a flat bar, wholly; the last is on another line.
  const strokes = [
    stroke(1, [100, 100, 0], [100, 120, 20], [100, 140, 40]),
    stroke(2, [300, 110, 1000], [300, 130, 1020], [300, 150, 1040]),
    stroke(3, [500, 125, 2000], [500, 145, 2020], [500, 165, 2040]),
    stroke(4, [700, 120, 3000], [730, 120, 3020], [760, 120, 3040]),
    stroke(5, [100, 400, 4000], [100, 420, 4020], [100, 440, 4040]),
  ];
  const submission = submissionOf(strokes);
  /** A box of the sheet, in units, on the crop in whole thousandths, rounded inward. */
  const onCrop = ({ minX, minY, maxX, maxY }: Box): Fractions => {
    const [top, left, bottom, right] = submission.crop.sheetBox;
    const y = (v: number) => (1000 * (v - top)) / (bottom - top);
    const x = (v: number) => (1000 * (v - left)) / (right - left);
    return [Math.ceil(y(minY)), Math.ceil(x(minX)), Math.floor(y(maxY)), Math.floor(x(maxX))];
  };
  const marker = (box: Fractions): Mark => ({
    kind: "line_marker",
    at: { box },
    name: "Tutor's mark: where the mistake is. Open the hint",
  });

  test("widens its box to the line: a stroke at least half within the band of those taken joins them, one less within does not", () => {
    const box = onCrop({ minX: 95, minY: 98, maxX: 105, maxY: 142 });
    expect(snapOf(box, submission.crop, strokes)).toEqual([1]);
    expect(lineOf([1], strokes)).toEqual([1, 2, 4]);
    const [placed] = placesOf({ submission, marks: [marker(box)] }, strokes);
    if (!placed) throw new Error("no place");
    expect(placed).toEqual({
      ids: [1, 2, 4],
      box: { minX: 100, minY: 100, maxX: 760, maxY: 150 },
      line: true,
    });
    // It follows its strokes as they are on the screen, and goes once none of them is.
    const shown = onScreen(strokes.filter(({ id }) => id !== 4));
    expect(shownOf(placed, shown)).toEqual({ minX: 100, minY: 100, maxX: 300, maxY: 150 });
    expect(shownOf(placed, () => undefined)).toBeNull();
    // With none taken there is no band, and no line.
    expect(lineOf([], strokes)).toEqual([]);
  });

  test("with no stroke taken stands at its box itself, on the sheet", () => {
    const empty: Box = { minX: 300, minY: 250, maxX: 400, maxY: 300 };
    const [placed] = placesOf({ submission, marks: [marker(onCrop(empty))] }, strokes);
    if (!placed) throw new Error("no place");
    expect(placed.ids).toEqual([]);
    expect(placed.line).toBe(true);
    for (const key of ["minX", "minY", "maxX", "maxY"] as const) {
      expect(Math.abs(placed.box[key] - empty[key]), key).toBeLessThan(2);
    }
    expect(shownOf(placed, () => undefined)).toEqual(placed.box);
  });

  test("is taken on a sheet at a box alone, by its name; a wavy line is no mark", () => {
    const of = (mark: object) => () => marksOf({ submission, marks: [mark] });
    expect(of(marker([0, 0, 1000, 1000]))().marks).toEqual([marker([0, 0, 1000, 1000])]);
    expect(of({ kind: "line_marker", at: { group: "A" }, name: "T" })).toThrow(
      /^marks\.marks\[0\]\.at: a line marker stands at a box alone/,
    );
    expect(of({ kind: "line_marker", at: { cell: { item: 1, slot: 1 } }, name: "T" })).toThrow(
      /a line marker stands at a box alone/,
    );
    expect(of({ kind: "line_marker", at: { box: [0, 0, 1000, 1000] }, name: " " })).toThrow(
      /^marks\.marks\[0\]\.name/,
    );
    expect(of({ kind: "wavy_line", at: { box: [0, 0, 1000, 1000] }, name: "T" })).toThrow(
      /^marks\.marks\[0\]\.kind: the sheet draws "frame" and "line_marker" marks, not "wavy_line"/,
    );
  });
});

describe("a workbook's marks", () => {
  // «erased»: writing, an erasing and writing again, three boxes of ten filled.
  const { cells, work } = erased();
  const known = knownOf(work.history);
  const sent = cellsForCheck(work.strokes, cells, CROP.digit);
  if (sent === null) throw new Error("the workbook has no box filled");
  const { submission } = sent;
  const [first, second] = submission.boxes;
  if (first === undefined || second === undefined) throw new Error("two boxes filled");
  const filled = (cell: { item: number; slot: number }) =>
    submission.boxes.some(({ item, slot }) => item === cell.item && slot === cell.slot);
  const empty = cells.find((cell) => !filled(cell));
  if (empty === undefined) throw new Error("an empty box");
  const at = ({ item, slot }: { item: number; slot: number }): Mark => ({
    kind: "frame",
    at: { cell: { item, slot } },
    name: `box ${item}.${slot}`,
  });
  const of = (marks: readonly Mark[], given: Submission = submission): Marks => ({
    submission: given,
    marks,
  });
  /** Marks of the context with some of its fields changed, as a consumer might give them. */
  const broken = (change: object): unknown => ({
    submission: { ...submission, ...change },
    marks: [],
  });
  /** The box of a cell of the page, in units. */
  const boxAt = ({ item, slot }: { item: number; slot: number }): Box => {
    const { left, top, width, height } = cells.find(
      (cell) => cell.item === item && cell.slot === slot,
    )?.box ?? { left: 0, top: 0, width: 0, height: 0 };
    return { minX: left, minY: top, maxX: left + width, maxY: top + height };
  };
  const ink = boxOf(
    work.strokes.filter(({ id }) => first.ids.includes(id)).flatMap(({ points }) => points),
  );

  test("are taken through JSON as they are and stand on cells alone, by a table that names each box and each stroke once", () => {
    const good = of([at(first), at(empty)]);
    expect(marksOf(JSON.parse(JSON.stringify(good)))).toEqual(good);
    // A store that writes the fields of the other kind as null gives the same context.
    expect(marksOf(broken({ crop: null, groups: null })).submission).toEqual(submission);
    const cases: [unknown, RegExp][] = [
      [
        of([{ kind: "frame", at: { group: "A" }, name: "this" }]),
        /^marks\.marks\[0\]\.at: a mark of a workbook/,
      ],
      [of([frameAt([0, 0, 1000, 1000])]), /^marks\.marks\[0\]\.at: a mark of a workbook/],
      // A line marker stands on a sheet or a task from paper, at a box: never on a workbook.
      [
        of([{ kind: "line_marker", at: { cell: { item: 1, slot: 1 } }, name: "here" } as never]),
        /^marks\.marks\[0\]\.kind: the workbook draws "frame" marks, not "line_marker"/,
      ],
      [
        of([{ kind: "line_marker", at: { box: [0, 0, 1000, 1000] }, name: "here" }]),
        /^marks\.marks\[0\]\.kind: the workbook draws "frame" marks/,
      ],
      [broken({ boxes: [first, first] }), /^marks\.submission\.boxes\[1\]: a box of its own/],
      [
        broken({
          boxes: [first, { ...second, ids: [...second.ids, ...first.ids] }],
        }),
        /^marks\.submission\.boxes\[1\]\.ids: a stroke's ID in one box alone/,
      ],
      [broken({ boxes: [{ ...first, item: 0 }] }), /^marks\.submission\.boxes\[0\]\.item/],
      [broken({ boxes: [{ ...first, slot: "1" }] }), /^marks\.submission\.boxes\[0\]\.slot/],
      [broken({ boxes: [{ ...first, ids: [] }] }), /^marks\.submission\.boxes\[0\]\.ids/],
      [broken({ groups: [] }), /^marks\.submission: a sheet's context/],
      [broken({ digest: "x" }), /^marks\.submission\.digest/],
    ];
    refused(cases);
  });

  test("of a cell holds the strokes of its row and the box of its cell, the strokes erased since known too; one of an empty box holds its box alone, and one of none on the page has no place", () => {
    expect(known.length).toBeGreaterThan(work.strokes.length);
    const places = placesOf(of([at(first), at(empty), at({ item: 99, slot: 1 })]), known, cells);
    expect(places).toEqual([
      { ids: first.ids, box: ink, cell: boxAt(first) },
      { ids: [], box: boxAt(empty), cell: boxAt(empty) },
      null,
    ]);
  });

  test("shows round its box and its ink together, and nothing while all its strokes are erased; an empty box's, round the box alone", () => {
    const [placed, blank] = placesOf(of([at(first), at(empty)]), known, cells);
    if (!placed || !blank) throw new Error("no place");
    expect(shownOf(placed, onScreen(work.strokes))).toEqual(around([ink, boxAt(first)]));
    expect(shownOf(placed, onScreen(work.strokes, new Set(first.ids)))).toBeNull();
    expect(shownOf(blank, onScreen(work.strokes))).toEqual(boxAt(empty));
    expect(shownOf(blank, onScreen(work.strokes, new Set(first.ids)))).toEqual(boxAt(empty));
  });

  test("of a context of the other kind, of another page, or of strokes the page has not, is a TypeError", () => {
    const marks = of([at(first)]);
    const elsewhere: Cell = {
      item: 11,
      slot: 1,
      box: { left: 40, top: 1260, width: 100, height: 100 },
    };
    const moved = cells.map((cell) =>
      filled(cell) ? cell : { ...cell, box: { ...cell.box, top: cell.box.top + 1 } },
    );
    const cases: [() => unknown, RegExp][] = [
      [() => placesOf(marks, known), /a workbook's context, and this is a sheet/],
      [
        () => placesOf(of([], submissionOf(work.strokes)), known, cells),
        /a sheet's context, and this is a workbook/,
      ],
      [() => placesOf(marks, known, [...cells, elsewhere]), /^marks\.submission\.digest/],
      [() => placesOf(marks, known, moved), /^marks\.submission\.digest/],
      [
        () =>
          placesOf(
            marks,
            known.filter(({ id }) => id !== first.ids[0]),
            cells,
          ),
        /^marks\.submission: the page has no stroke/,
      ],
      [
        () => placesOf(of([], { ...submission, boxes: [second, first] }), known, cells),
        /^marks\.submission\.digest/,
      ],
    ];
    for (const [place, message] of cases) {
      expect(place, String(message)).toThrow(TypeError);
      expect(place, String(message)).toThrow(message);
    }
  });
});

const big = (value: number): bigint => BigInt(value);

/**
 * The rule written out once more, from its words: the box laid on the sheet by the crop's
 * `sheet_box` and widened there by H × margin / 1000 tenths, in exact fractions over 1000 × D′
 * tenths; a stroke taken with the share of its points in it, and one at least.
 */
function reference(
  box: Fractions,
  crop: Crop,
  strokes: readonly Stroke[],
  rule: SnapRule,
): number[] {
  const d = big(crop.drawn);
  const unit = big(crop.exact.median);
  const [top, left] = crop.margins.map(big) as [bigint, bigint];
  const bx = big(crop.exact.box.minX);
  const by = big(crop.exact.box.minY);
  // sheet_box in tenths: its xmin is (B.xmin × D′ − left × H) / D′, and the crop spans w × H / D′.
  expect(Number(bx * d - left * unit) / Number(10n * d)).toBe(crop.sheetBox[1]);
  expect(Number(by * d - top * unit) / Number(10n * d)).toBe(crop.sheetBox[0]);
  const xmin = 1000n * (bx * d - left * unit);
  const ymin = 1000n * (by * d - top * unit);
  const reach = big(rule.margin) * unit * d;
  const [fy0, fx0, fy1, fx1] = box.map(big) as [bigint, bigint, bigint, bigint];
  const west = xmin + fx0 * big(crop.width) * unit - reach;
  const east = xmin + fx1 * big(crop.width) * unit + reach;
  const north = ymin + fy0 * big(crop.height) * unit - reach;
  const south = ymin + fy1 * big(crop.height) * unit + reach;
  return strokes
    .filter(({ points }) => {
      const inside = points.filter(({ x, y }) => {
        const px = big(tenths(x)) * 1000n * d;
        const py = big(tenths(y)) * 1000n * d;
        return px >= west && px <= east && py >= north && py <= south;
      }).length;
      const [above, below] = rule.share.map(big) as [bigint, bigint];
      return inside > 0 && below * big(inside) >= above * big(points.length);
    })
    .map(({ id }) => id)
    .sort((a, b) => a - b);
}

const RULES: readonly SnapRule[] = [
  SNAP_RULE,
  { margin: 250, share: [1, 2] },
  { margin: 0, share: [1, 1] },
  { margin: 500, share: [0, 1] },
  { margin: 1000, share: [667, 1000] },
];

/**
 * Boxes about a crop's groups, as a model might give them: each frame, the frame shrunk by a
 * quarter of its size on every side, and moved by half its width; a box in the margin left of the
 * first group, past the sheet's edge where the work touches it; and a corner of empty paper.
 */
function boxesAbout(crop: Crop): Fractions[] {
  const boxes: Fractions[] = [];
  for (const { box } of crop.frames) {
    const [ymin, xmin, ymax, xmax] = box;
    const dy = Math.floor((ymax - ymin) / 4);
    const dx = Math.floor((xmax - xmin) / 4);
    const half = Math.floor((xmax - xmin) / 2);
    boxes.push(box, [ymin + dy, xmin + dx, ymax - dy, xmax - dx]);
    if (xmax + half <= 1000) boxes.push([ymin, xmin + half, ymax, xmax + half]);
  }
  const first = crop.frames[0];
  const margin = Math.floor((1000 * (crop.margins[1] - 1)) / crop.width);
  if (first !== undefined && margin > 0) boxes.push([first.box[0], 0, first.box[2], margin]);
  boxes.push([0, 0, 1, 1]);
  return boxes.filter(([ymin, xmin, ymax, xmax]) => ymin < ymax && xmin < xmax);
}

describe("the rule written out once more", () => {
  test("takes the strokes the snapping takes, on crowded sheets, at every height of digit", {
    timeout: budget(2_022),
  }, () => {
    for (const seed of Array.from({ length: 200 }, (_, n) => n + 1)) {
      const strokes = crowd(seed);
      const next = random(seed + 2000);
      for (const digit of [...DIGITS, 1 + Math.floor(next() * 256)]) {
        const { crop } = submissionOf(strokes, digit);
        for (const rule of RULES) {
          for (let n = 0; n < 3; n++) {
            const box = boxFrom(next);
            expect(snapOf(box, crop, strokes, rule), `seed ${seed}, ${digit} px`).toEqual(
              reference(box, crop, strokes, rule),
            );
          }
        }
      }
    }
  });

  test("takes them on the synthetic sheets, by the frames of their groups and boxes about them", {
    timeout: budget(485),
  }, () => {
    for (const make of [...SHEETS_OF_THE_MARKS, whole, answer, limit]) {
      const { name, work } = make();
      for (const digit of DIGITS) {
        const { crop } = submissionOf(work.strokes, digit);
        for (const box of boxesAbout(crop)) {
          for (const rule of RULES) {
            expect(snapOf(box, crop, work.strokes, rule), `${name}, ${digit} px`).toEqual(
              reference(box, crop, work.strokes, rule),
            );
          }
        }
      }
    }
  });
});

/** A case of spec's vectors of the snapping. */
interface SnapCase {
  readonly name: string;
  readonly digit_height: number;
  readonly strokes: readonly FinalStroke[];
  readonly groups: readonly ProtocolGroup[];
  readonly crops: ProtocolCropSet;
  readonly snaps: readonly {
    readonly digit_height: number;
    readonly box: TenthsBox;
    readonly stroke_ids: readonly number[];
    readonly snapped: TenthsBox | null;
  }[];
}

describe("spec's test vectors of the snapping", () => {
  const { rule, cases } = vectorsOf<SnapCase>("snaps");

  test("are of the sheet's rule", () => {
    expect(rule).toEqual(SNAP_RULE);
  });

  test.each(cases.map((each) => [each.name, each] as const))(
    "%s: each box of a model takes the vectors' strokes, and snaps to the box of their points",
    (_, { strokes, groups, crops, snaps }) => {
      const sheet = strokesOf(strokes);
      const given = groupsFrom(groups);
      for (const { digit_height, box, stroke_ids, snapped } of snaps) {
        const crop = cropOf(sheet, given, digit_height);
        if (crop === null) throw new Error("the case has no crop");
        // The box is the model's on the vectors' crop: the sheet's crop is the same one.
        expect(cropTo(crop)).toEqual(
          crops.crops.find((each) => each.digit_height === digit_height),
        );
        const submission = { crop, groups: given, digest: digestOf(sheet, crop, given) };
        const at: Fractions = [box.ymin, box.xmin, box.ymax, box.xmax];
        const [placed] = placesOf({ submission, marks: [frameAt(at)] }, sheet);
        expect(placed?.ids ?? []).toEqual(stroke_ids);
        expect(placed === null || placed === undefined ? null : tenthsOf(placed.box)).toEqual(
          snapped,
        );
      }
    },
  );
});
