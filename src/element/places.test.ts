/// <reference types="vite/client" />
import type { HistoryEvent, Widget } from "@altnovatrail/spec/canvas";
import type { ExpectedMarks } from "@altnovatrail/spec/formatv0/open";
import { afterEach, describe, expect, inject, test, vi } from "vitest";
import { holdsVector, type MarkVector, nearThresholds } from "../core/places.fixture.js";
import { READY_WITHIN } from "../core/widget.js";
import type { NovatrailCanvas } from "./index.js";
import { deferred, GRIP_MS, hand, paperCrop, pin, placed, settle } from "./pointer.fixture.js";

// The reading of marks and the check marks of a step of a lesson in the three engines: spec's
// vectors read by each engine's doubles, and the element's lesson paper — its words marked by the
// pen, the widget's parts marked by taps, the verdict, its rings, and a hint's outline — with the tests' own widget, `probe`, served
// from the widgets' domain of the tests (scripts/widgets.ts).

const VECTORS = import.meta.glob<MarkVector>(
  "../../node_modules/@altnovatrail/spec/format/vectors/marks/*.json",
  { eager: true, import: "default" },
);

describe("spec's vectors of the reading of marks, in this engine", () => {
  test("the package carries them", () => {
    expect(Object.keys(VECTORS).length).toBeGreaterThanOrEqual(6);
  });
  for (const [path, vector] of Object.entries(VECTORS)) {
    const name = path.split("/").at(-1);
    test(`${name}, and the same with each threshold 1 percent off`, () => {
      holdsVector(vector);
      for (const [, thresholds] of nearThresholds()) holdsVector(vector, thresholds);
    });
  }
});

const WIDGETS = inject("widgets");
const policy = document.createElement("meta");
policy.httpEquiv = "Content-Security-Policy";
policy.content = `frame-src ${WIDGETS}`;
document.head.append(policy);

const made: HTMLElement[] = [];
afterEach(() => {
  vi.restoreAllMocks();
  for (const element of made.splice(0)) element.remove();
});

const PROBE: Widget = {
  src: `${WIDGETS}/probe.html`,
  bundle: {
    kind: "probe",
    kind_version: "1.0",
    protocol: "1.3",
    digest: `sha256:${"0".repeat(64)}`,
    script: `'sha256-${"A".repeat(43)}='`,
    style: `'sha256-${"A".repeat(43)}='`,
  },
  scene: undefined,
  segment: {
    scenes: { start: { cells: 3 } },
    steps: [
      { scene: "start", moves: [] },
      { scene: "start", moves: [1] },
    ],
  },
  seed: "42",
};

/**
 * The paper is the picture of 200 × 50 pixels, 800 × 200 of its units: 4 a pixel. Its word
 * "horns" stands at 10, 10, 30 × 10 pixels — 40, 40, 120 × 40 units.
 */
const WORDS = [{ id: "horns", box: { x: 10, y: 10, width: 30, height: 10 } }];

/**
 * The probe on a segment whose second step lays another scene, as a stage's later step may: its
 * part "a" where the first lays it, then further right.
 */
const TWO_SCENES: Widget = {
  ...PROBE,
  segment: {
    scenes: {
      key: { cells: 3, a: { x: 10, y: 20, width: 30, height: 40 } },
      notebook: { cells: 3, a: { x: 60, y: 20, width: 30, height: 40 } },
    },
    steps: [
      { scene: "key", moves: [] },
      { scene: "notebook", moves: [] },
    ],
  },
};

/** A step of a lesson on an element 500 CSS px wide, its paper pinned, with the probe ready. */
async function lesson(widget: Widget = PROBE) {
  const { element, root, canvas, view } = await placed(made, 500);
  element.paper = { statement: await paperCrop(), source: "lesson", words: WORDS };
  pin(element);
  const grip = root.querySelector<HTMLElement>(".grip");
  if (!grip) throw new Error("the element has no grip");
  await expect.poll(() => grip.hidden, { timeout: GRIP_MS }).toBe(false);
  element.widget = widget;
  await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
  await settle();
  const rings = () => root.querySelectorAll(".overlay .ring");
  const outlines = () => root.querySelectorAll(".overlay .outline");
  const label = () => root.querySelector(".overlay .pill text")?.textContent;
  return { element, root, canvas, view, rings, outlines, label };
}

/**
 * The step's picture is read: `checkMarks` refuses to judge for its want no more. It waits for the
 * read itself, not for frames, which a busy machine draws before the picture is decoded.
 */
async function read(element: NovatrailCanvas): Promise<void> {
  const unread = () => {
    try {
      element.checkMarks(circleA);
    } catch (error) {
      return String(error).includes("no read picture");
    }
    return false;
  };
  await expect.poll(unread, { timeout: GRIP_MS }).toBe(false);
}

/** Pictures that take `ms` longer to decode, as on a slow tablet, till the test ends. */
function slowly(ms: number): void {
  const decode = HTMLImageElement.prototype.decode;
  vi.spyOn(HTMLImageElement.prototype, "decode").mockImplementation(async function (
    this: HTMLImageElement,
  ) {
    await new Promise((resolve) => setTimeout(resolve, ms));
    return decode.call(this);
  });
}

/** Pictures each read only as the test says, by its place in the order they were given. */
function byHand(): (n: number) => void {
  const reads: ReturnType<typeof deferred<void>>[] = [];
  const of = (n: number) => {
    reads[n] ??= deferred<void>();
    return reads[n];
  };
  let given = 0;
  const decode = HTMLImageElement.prototype.decode;
  vi.spyOn(HTMLImageElement.prototype, "decode").mockImplementation(async function (
    this: HTMLImageElement,
  ) {
    const { promise } = of(given++);
    await promise;
    return decode.call(this);
  });
  return (n) => of(n).resolve();
}

/** A stroke on the tracing paper, its points from its corner in its units, as a history has it. */
function onPaper(id: number, points: readonly (readonly [number, number])[]): HistoryEvent {
  return {
    kind: "write",
    t: id * 100 + points.length,
    on: "tracing",
    stroke: {
      id,
      kind: "pen",
      points: points.map(([x, y], n) => ({ x, y, t: id * 100 + n, p: 0.5 })),
    },
  };
}

/** A mark of the program on a part, as a tap puts it and a history has it. */
function tapped(place: string, mark: "cross_out" | "loop", t = 1): HistoryEvent {
  return { kind: "mark", t, place, mark, on: true };
}

/** A line under the word "horns", 40..160 across, its bottom at 80. */
const UNDER_HORNS: readonly (readonly [number, number])[] = [
  [42, 86],
  [100, 88],
  [158, 87],
];

/** A loop round a box, in 24 points, its last past its first. */
function loopRound(x: number, y: number, width: number, height: number) {
  const points: [number, number][] = [];
  const cx = x + width / 2;
  const cy = y + height / 2;
  for (let n = 0; n <= 24; n += 1) {
    const turn = (n / 24) * 2 * Math.PI + 0.1;
    points.push([cx + (width / 2 + 4) * Math.cos(turn), cy + (height / 2 + 4) * Math.sin(turn)]);
  }
  return points;
}

/** The probe's one part "a" in the paper's units, under the picture's 200. */
function partA(element: NovatrailCanvas) {
  const width = element.shadowRoot?.querySelector("iframe")?.offsetWidth ?? 0;
  const unit = 800 / width;
  return { x: 10 * unit, y: 200 + 20 * unit, width: 30 * unit, height: 40 * unit };
}

const circleA: ExpectedMarks = {
  places: [{ place: "a", mark: "loop" }],
  tap: "loop",
  otherwise: "Circle the cell.",
  wrong: [{ place: "horns", mark: "mark", text: "Not the sign: the cell.", trap: true }],
};

describe("a step of a tap", () => {
  /** The paper pinned at 180, 60 of the sheet, at its own scale: the middle of part "a" there. */
  function middleOfA(element: NovatrailCanvas) {
    const a = partA(element);
    return { x: 180 + a.x + a.width / 2, y: 60 + a.y + a.height / 2 };
  }
  const crossed = (root: ShadowRoot) => root.querySelectorAll(".overlay .program .crossed line");
  const looped = (root: ShadowRoot) => root.querySelectorAll(".overlay .program .loop .frame");

  test("a tap on a part puts the program's mark on and a second takes it off, no stroke written", async () => {
    const { element, root, canvas, view } = await lesson();
    const told: unknown[] = [];
    element.addEventListener("historychange", (event) => told.push(...event.detail.events));
    expect(element.tapMark).toBeUndefined();
    expect(() => {
      element.tapMark = "cross" as never;
    }).toThrow(TypeError);
    element.tapMark = "cross_out";
    const { x, y } = middleOfA(element);
    const pen = hand(canvas, view, { pointerType: "pen" });
    pen.down(x, y);
    pen.up(x + 1, y);
    const on = { kind: "mark", t: expect.any(Number), place: "a", mark: "cross_out", on: true };
    expect(element.history).toEqual([on]);
    expect(told).toEqual([on]);
    expect(crossed(root)).toHaveLength(2);
    expect(root.querySelectorAll(".overlay .program .veil")).toHaveLength(1);
    // Undo has no tap to take back; a second tap does.
    expect(element.undo()).toBe(false);
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history.at(-1)).toEqual({ ...on, on: false });
    expect(crossed(root)).toHaveLength(0);
    // A press that moves is a stroke, as any, and so is a tap where the step takes none.
    pen.down(x, y);
    pen.move(x + 30, y + 5);
    pen.up(x + 30, y + 5);
    expect(element.history.at(-1)).toMatchObject({ kind: "write", on: "tracing" });
    element.tapMark = undefined;
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history.at(-1)).toMatchObject({ kind: "write", on: "tracing" });
    expect(element.history.filter(({ kind }) => kind === "mark")).toHaveLength(2);
  });

  test("a tap on a part that tapOn does not admit puts no mark and writes no stroke", async () => {
    const { element, canvas, view } = await lesson();
    expect(element.tapOn).toBeUndefined();
    expect(() => {
      element.tapOn = "a" as never;
    }).toThrow(TypeError);
    expect(() => {
      element.tapOn = [1] as never;
    }).toThrow(TypeError);
    element.tapMark = "cross_out";
    // The probe's one part is a, so z admits nothing: a tap on a is a clue's, and does nothing.
    element.tapOn = ["z"];
    const { x, y } = middleOfA(element);
    const pen = hand(canvas, view, { pointerType: "pen" });
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history).toEqual([]);
    element.tapOn = ["a"];
    expect(element.tapOn).toEqual(["a"]);
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history).toEqual([
      { kind: "mark", t: expect.any(Number), place: "a", mark: "cross_out", on: true },
    ]);
  });

  test("a tap of ✓ goes round in a cell: ✓, then ✗, then none, each drawn by the program and judged", async () => {
    const { element, root, canvas, view } = await lesson();
    const told: unknown[] = [];
    element.addEventListener("historychange", (event) => told.push(...event.detail.events));
    element.tapMark = "tick";
    const ticks = () => root.querySelectorAll(".overlay .program .tick polyline");
    const crosses = () => root.querySelectorAll(".overlay .program .cross line");
    const tickA: ExpectedMarks = {
      places: [{ place: "a", mark: "tick" }],
      others: "ignored",
      tap: "tick",
      wrong: [{ place: "a", mark: "cross", text: "Does it have horns?" }],
      otherwise: "Some cells are still empty.",
    };
    const { x, y } = middleOfA(element);
    const pen = hand(canvas, view, { pointerType: "pen" });
    const at = { kind: "mark", t: expect.any(Number), place: "a" };
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history).toEqual([{ ...at, mark: "tick", on: true }]);
    expect([ticks().length, crosses().length]).toEqual([1, 0]);
    expect(root.querySelectorAll(".overlay .program .veil")).toHaveLength(0);
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history.slice(1)).toEqual([
      { ...at, mark: "tick", on: false },
      { ...at, mark: "cross", on: true },
    ]);
    expect([ticks().length, crosses().length]).toEqual([0, 2]);
    expect(element.checkMarks(tickA)).toEqual({
      verdict: "not_yet",
      text: "Does it have horns?",
      trap: false,
    });
    expect(root.querySelectorAll(".overlay .ring")).toHaveLength(1);
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history.at(-1)).toEqual({ ...at, mark: "cross", on: false });
    expect([ticks().length, crosses().length]).toEqual([0, 0]);
    expect(told).toEqual(element.history);
    // Every tap taken back, the sheet holds nothing to judge.
    expect(element.checkMarks(tickA)).toEqual({ verdict: "empty" });
    // Right, the step is done: a tap changes no cell before Next fixes it.
    pen.down(x, y);
    pen.up(x, y);
    expect(element.checkMarks(tickA)).toEqual({ verdict: "right" });
    const before = element.history;
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history).toBe(before);
    expect([ticks().length, crosses().length]).toEqual([1, 0]);
  });

  test("a tap of a ring puts the program's ring round a part, a second takes it off, and Check judges it", async () => {
    const { element, root, canvas, view } = await lesson();
    element.tapMark = "loop";
    const ringA: ExpectedMarks = {
      places: [{ place: "a", mark: "loop" }],
      tap: "loop",
      otherwise: "Tap the one with horns.",
    };
    const { x, y } = middleOfA(element);
    const pen = hand(canvas, view, { pointerType: "pen" });
    const at = { kind: "mark", t: expect.any(Number), place: "a", mark: "loop" };
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history).toEqual([{ ...at, on: true }]);
    expect(looped(root)).toHaveLength(1);
    expect(crossed(root)).toHaveLength(0);
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history.at(-1)).toEqual({ ...at, on: false });
    expect(looped(root)).toHaveLength(0);
    expect(element.checkMarks(ringA)).toEqual({ verdict: "empty" });
    pen.down(x, y);
    pen.up(x, y);
    expect(element.checkMarks(ringA)).toEqual({ verdict: "right" });
    expect(looped(root)).toHaveLength(1);
  });

  test("a step moved on fixes the marks: a tap there does nothing, and a history given again shows them", async () => {
    const { element, root, canvas, view } = await lesson();
    element.tapMark = "cross_out";
    const { x, y } = middleOfA(element);
    const pen = hand(canvas, view, { pointerType: "pen" });
    pen.down(x, y);
    pen.up(x, y);
    expect(element.keepStep([])).toBe(true);
    expect(element.history.at(-1)).toEqual({
      kind: "keep",
      t: expect.any(Number),
      ids: [],
      words: [],
      places: ["a"],
    });
    expect(element.keepStep([])).toBe(false);
    const before = element.history;
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history).toBe(before);
    expect(crossed(root)).toHaveLength(2);
    const saved = JSON.parse(JSON.stringify(before)) as HistoryEvent[];
    element.history = [];
    expect(crossed(root)).toHaveLength(0);
    element.history = saved;
    expect(crossed(root)).toHaveLength(2);
  });

  test("Check reads the words alone, the program's marks with them, and a right lays its loops", async () => {
    const { element, root, canvas, view } = await lesson();
    element.tapMark = "cross_out";
    const crossA: ExpectedMarks = {
      places: [{ place: "a", mark: "cross_out" }],
      tap: "cross_out",
      otherwise: "Cross out the cell.",
    };
    expect(element.checkMarks(crossA)).toEqual({ verdict: "empty" });
    const a = partA(element);
    // A stroke across the part is scratch on a step of a tap: it reads no mark, and the sheet is
    // as empty as Check judges it.
    element.history = [
      onPaper(1, [
        [a.x + 2, a.y + a.height / 2],
        [a.x + a.width - 2, a.y + a.height / 2 + 3],
      ]),
    ];
    expect(element.checkMarks(crossA)).toEqual({ verdict: "empty" });
    const { x, y } = middleOfA(element);
    const pen = hand(canvas, view, { pointerType: "pen" });
    pen.down(x, y);
    pen.up(x, y);
    expect(element.checkMarks(crossA)).toEqual({ verdict: "right" });
    // A wave over "horns" marks it still; once right, the program rings the part it lays.
    element.history = [
      onPaper(2, [
        [42, 36],
        [72, 30],
        [102, 38],
        [132, 30],
        [158, 36],
      ]),
    ];
    const told: unknown[] = [];
    element.addEventListener("historychange", (event) => told.push(...event.detail.events));
    const markHorns: ExpectedMarks = {
      places: [{ place: "horns", mark: "mark" }],
      tap: "cross_out",
      lays: [{ place: "a", mark: "loop" }],
      otherwise: "Mark the sign.",
    };
    expect(element.checkMarks(markHorns)).toEqual({ verdict: "right" });
    const laid = { kind: "mark", t: expect.any(Number), place: "a", mark: "loop", on: true };
    expect(element.history.at(-1)).toEqual(laid);
    expect(told).toEqual([laid]);
    expect(looped(root)).toHaveLength(1);
    // The loop laid is the step's result: a tap on its part does nothing, and writes no stroke.
    const before = element.history;
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history).toBe(before);
    // Checked again on the same step, the loop it laid is its own result, no mark on a place it
    // does not name, and is laid once; a later step that expects it reads it.
    expect(element.checkMarks(markHorns)).toEqual({ verdict: "right" });
    expect(told).toHaveLength(1);
    const ringA: ExpectedMarks = {
      places: [
        { place: "horns", mark: "mark" },
        { place: "a", mark: "loop" },
      ],
      tap: "loop",
      otherwise: "Circle it.",
    };
    expect(element.checkMarks(ringA)).toEqual({ verdict: "right" });
    expect(element.checkMarks({ ...markHorns, lays: undefined } as ExpectedMarks)).toMatchObject({
      verdict: "not_yet",
    });
    // Past the Check that laid it, a tap takes the program's mark off as any.
    pen.down(x, y);
    pen.up(x, y);
    expect(element.history.at(-1)).toEqual({ ...laid, on: false });
  });

  test("a mark tapped on a part the step lays a loop on is judged, and the loop is not laid", async () => {
    const { element, canvas, view } = await lesson();
    element.tapMark = "cross_out";
    element.history = [
      onPaper(1, [
        [42, 36],
        [72, 30],
        [102, 38],
        [132, 30],
        [158, 36],
      ]),
    ];
    const { x, y } = middleOfA(element);
    const pen = hand(canvas, view, { pointerType: "pen" });
    pen.down(x, y);
    pen.up(x, y);
    const tapped = element.history.at(-1);
    expect(tapped).toMatchObject({ kind: "mark", place: "a", mark: "cross_out", on: true });
    expect(
      element.checkMarks({
        places: [{ place: "horns", mark: "mark" }],
        tap: "cross_out",
        lays: [{ place: "a", mark: "loop" }],
        otherwise: "Mark the sign.",
      }),
    ).toMatchObject({ verdict: "not_yet" });
    expect(element.history.at(-1)).toBe(tapped);
  });

  test("the program's marks of a history given before the widget is ready show once it is", async () => {
    const { element, root } = await placed(made, 500);
    element.paper = { statement: await paperCrop(), source: "lesson", words: WORDS };
    pin(element);
    const grip = root.querySelector<HTMLElement>(".grip");
    await expect.poll(() => grip?.hidden, { timeout: GRIP_MS }).toBe(false);
    element.history = [{ kind: "mark", t: 10, place: "a", mark: "cross_out", on: true }];
    expect(crossed(root)).toHaveLength(0);
    element.widget = PROBE;
    await expect.poll(() => element.widgetStatus, { timeout: READY_WITHIN }).toBe("ready");
    await expect.poll(() => crossed(root).length).toBe(2);
    // Parts of other IDs: the mark has no part to stand on.
    await element.callWidget([{ handle: "grow", arguments: {} }]);
    await expect.poll(() => crossed(root).length).toBe(0);
  });
  test("a stage's marks stay on their parts by ID when a step's view lays another scene", async () => {
    const { element, root } = await lesson(TWO_SCENES);
    /** Where the cross's first line starts, in the paper's units. */
    const crossAt = () => Number(crossed(root)[0]?.getAttribute("x1"));
    const a = partA(element);
    element.widgetView = { step: 0 };
    element.history = [tapped("a", "cross_out"), tapped("b", "loop", 2)];
    await expect.poll(() => crossed(root).length).toBe(2);
    expect(crossAt()).toBeCloseTo(a.x + 0.14 * a.width, 6);
    // The next step lays the scene "notebook", where the widget reports "a" again, 50 px further
    // right: its cross goes with it.
    element.widgetView = { step: 1 };
    const unit = a.width / 30;
    await expect.poll(crossAt).toBeCloseTo(a.x + 50 * unit + 0.14 * a.width, 6);
    expect(crossed(root)).toHaveLength(2);
    expect(element.history).toHaveLength(2);
    // Parts of other IDs: "a" has no part to stand on, and "b", which the stage ringed, takes its ring.
    await element.callWidget([{ handle: "grow", arguments: {} }]);
    await expect.poll(() => crossed(root).length).toBe(0);
    expect(root.querySelectorAll(".overlay .program .loop .frame")).toHaveLength(1);
    expect(element.history).toHaveLength(2);
  });

  test("a part with an outline is crossed out and ringed along it, a verdict's ring wider and under", async () => {
    const { element, root, rings } = await lesson();
    // The probe's part "b": a triangle within its box, the panel's left half.
    await element.callWidget([{ handle: "grow", arguments: {} }]);
    await expect.poll(() => element.widgetStatus).toBe("ready");
    await settle();
    element.history = [tapped("b", "cross_out")];
    expect(root.querySelector(".overlay .program path.veil")).not.toBeNull();
    expect(root.querySelector(".overlay .program rect")).toBeNull();
    expect(crossed(root)).toHaveLength(2);
    element.history = [tapped("b", "loop")];
    const frame = root.querySelector(".overlay .program .loop path.frame.along");
    expect(frame).not.toBeNull();
    const crossB = { places: [{ place: "b", mark: "cross_out" }], otherwise: "Cross b out." };
    expect(element.checkMarks(crossB as ExpectedMarks)).toMatchObject({ verdict: "not_yet" });
    expect(rings()).toHaveLength(1);
    const ring = root.querySelector(".overlay .rings.under path.ring.along");
    if (!ring || !frame) throw new Error("no ring along b");
    expect(getComputedStyle(ring).display).not.toBe("none");
    expect(Number.parseFloat(getComputedStyle(ring).strokeWidth)).toBeGreaterThan(
      Number.parseFloat(getComputedStyle(frame).strokeWidth),
    );
  });
});

describe("the taps of 0.8 on a row of beads", () => {
  /** A lesson's step on the probe's row: three beads, b1–b3, and the gaps g12 and g23 between. */
  async function row(under = false) {
    const made = await lesson();
    await made.element.callWidget([{ handle: "row", arguments: under ? { under } : {} }]);
    await expect.poll(() => made.element.widgetStatus).toBe("ready");
    await settle();
    const width = made.element.shadowRoot?.querySelector("iframe")?.offsetWidth ?? 0;
    const unit = 800 / width;
    const lefts: Record<string, readonly [number, number]> = {
      b1: [10, 30],
      g12: [40, 6],
      b2: [46, 30],
      g23: [76, 6],
      b3: [82, 30],
      c1: [10, 30],
      c2: [46, 30],
    };
    /** The middle of a part on the sheet, the paper pinned at 180, 60 at its own scale. */
    const middle = (id: string) => {
      const [x, w] = lefts[id] ?? [0, 0];
      const top = id.startsWith("c") ? 70 : 20;
      return { x: 180 + (x + w / 2) * unit, y: 60 + 200 + (top + 15) * unit };
    };
    const pen = hand(made.canvas, made.view, { pointerType: "pen" });
    /** A tap on a part's middle, or so many CSS pixels of the screen to the left of it. */
    const tap = (id: string, left = 0) => {
      const { x, y } = middle(id);
      const at = x - left / made.view().k;
      pen.down(at, y);
      pen.up(at, y);
    };
    return { ...made, tap };
  }
  const frames = (root: ShadowRoot) => root.querySelectorAll(".overlay .program .loop .frame");

  test("a tap of a bar or a hop lands on the gap the step names, and the program draws it there", async () => {
    const { element, root, tap } = await row();
    element.tapMark = "bar";
    element.tapOn = ["g12", "g23"];
    tap("g12");
    expect(element.history).toEqual([
      { kind: "mark", t: expect.any(Number), place: "g12", mark: "bar", on: true },
    ]);
    expect(root.querySelectorAll(".overlay .program .bar line")).toHaveLength(1);
    // A bead the step does not name takes no tap, and the press writes no stroke.
    tap("b1");
    expect(element.history).toHaveLength(1);
    element.tapMark = "hop";
    tap("g23");
    expect(element.history.at(-1)).toMatchObject({ place: "g23", mark: "hop", on: true });
    expect(root.querySelectorAll(".overlay .program .hop path")).toHaveLength(1);
    expect(() => {
      element.tapMark = "cross" as never;
    }).toThrow(TypeError);
  });

  test("on a paper drawn small a narrow gap takes a tap within 24 pixels of the screen, not of the paper", async () => {
    const { element, view, tap } = await row();
    // The paper lies at its own scale, so 24 of its units are fewer pixels than a fingertip takes.
    expect(view().k * 24).toBeLessThan(18);
    element.tapMark = "bar";
    element.tapOn = ["g12", "g23"];
    // Over the bead beside the gap, which the step does not name.
    tap("g12", 14);
    expect(element.history).toEqual([]);
    tap("g12", 10);
    expect(element.history).toEqual([
      { kind: "mark", t: expect.any(Number), place: "g12", mark: "bar", on: true },
    ]);
  });

  test("a single choice moves its one ring at each tap, two events in one change, and is judged at the tap", async () => {
    const { element, root, tap } = await row();
    expect(element.tapPick).toBe(false);
    expect(() => {
      element.tapPick = "one" as never;
    }).toThrow(TypeError);
    element.tapMark = "loop";
    element.tapOn = ["b1", "b2", "b3"];
    element.tapPick = true;
    const changes: number[] = [];
    element.addEventListener("historychange", (event) => changes.push(event.detail.events.length));
    const choice: ExpectedMarks = {
      places: [{ place: "b2", mark: "loop" }],
      tap: "loop",
      pick: "one",
      tap_on: ["b1", "b2", "b3"],
      wrong: [{ place: "b1", mark: "loop", trap: true, text: "That one was just before." }],
      otherwise: "Look at the last copy.",
    };
    tap("b1");
    expect(element.checkMarks(choice)).toEqual({
      verdict: "not_yet",
      text: "That one was just before.",
      trap: true,
    });
    expect(root.querySelectorAll(".overlay .ring")).toHaveLength(1);
    tap("b2");
    expect(changes).toEqual([1, 2]);
    expect(element.history.slice(1)).toEqual([
      { kind: "mark", t: expect.any(Number), place: "b1", mark: "loop", on: false },
      { kind: "mark", t: expect.any(Number), place: "b2", mark: "loop", on: true },
    ]);
    // A tap on the bead ringed does nothing.
    tap("b2");
    expect(changes).toEqual([1, 2]);
    expect(frames(root)).toHaveLength(1);
    expect(element.checkMarks(choice)).toEqual({ verdict: "right" });
  });

  test("joined rings are one ring round neighbours, and stay one once the step moves on, a history given again too", async () => {
    const { element, root, tap } = await row();
    expect(() => {
      element.tapJoined = 1 as never;
    }).toThrow(TypeError);
    element.tapMark = "loop";
    element.tapOn = ["b1", "b2", "b3"];
    element.tapJoined = true;
    tap("b1");
    tap("b2");
    expect(frames(root)).toHaveLength(1);
    // A single choice joins no rings: the overlay follows tapPick alone too.
    element.tapPick = true;
    expect(frames(root)).toHaveLength(2);
    element.tapPick = false;
    expect(frames(root)).toHaveLength(1);
    tap("b3");
    expect(frames(root)).toHaveLength(1);
    tap("b2");
    // b2 taken off: b1 and b3 are no neighbours, a ring round each.
    expect(frames(root)).toHaveLength(2);
    tap("b2");
    expect(element.keepStep([])).toBe(true);
    expect(element.history.at(-1)).toEqual({
      kind: "keep",
      t: expect.any(Number),
      ids: [],
      words: [],
      places: ["b1", "b3", "b2"],
      joined: [["b1", "b2", "b3"]],
    });
    // The next step taps the gaps: the rings that stay are one ring still, and none of its own.
    element.tapJoined = false;
    element.tapMark = "bar";
    element.tapOn = ["g12", "g23"];
    expect(frames(root)).toHaveLength(1);
    const bars: ExpectedMarks = {
      places: [
        ...["b1", "b2", "b3"].map((place) => ({ place, mark: "loop" as const })),
        { place: "g23", mark: "bar" },
      ],
      tap: "bar",
      tap_on: ["g12", "g23"],
      otherwise: "A bar goes where a copy begins.",
    };
    expect(element.checkMarks(bars)).toEqual({ verdict: "empty" });
    tap("g23");
    expect(element.checkMarks(bars)).toEqual({ verdict: "right" });
    const saved = JSON.parse(JSON.stringify(element.history)) as HistoryEvent[];
    element.history = [];
    expect(frames(root)).toHaveLength(0);
    element.history = saved;
    expect(frames(root)).toHaveLength(1);
  });

  test("joined rings are one ring only along one line: a row's end and the next row's start are two", async () => {
    const { element, root, tap } = await row(true);
    element.tapMark = "loop";
    element.tapOn = ["b1", "b2", "b3", "c1", "c2"];
    element.tapJoined = true;
    for (const id of ["b2", "b3", "c1", "c2"]) tap(id);
    // b3 and c1 stand next to each other in tapOn, on no line: a ring round each row's run.
    expect(frames(root)).toHaveLength(2);
    expect(element.keepStep([])).toBe(true);
    expect(element.history.at(-1)).toMatchObject({
      kind: "keep",
      joined: [
        ["b2", "b3"],
        ["c1", "c2"],
      ],
    });
  });

  test("a step moved on while the parts move keeps its rings joined as they were last drawn", async () => {
    const { element, root, tap } = await row(true);
    element.tapMark = "loop";
    element.tapOn = ["b1", "b2", "b3", "c1", "c2"];
    element.tapJoined = true;
    for (const id of ["b3", "c1", "c2"]) tap(id);
    expect(frames(root)).toHaveLength(2);
    await element.callWidget([{ handle: "hold", arguments: {} }]);
    await expect.poll(() => frames(root).length).toBe(0);
    expect(element.keepStep([])).toBe(true);
    expect(element.history.at(-1)).toMatchObject({ kind: "keep", joined: [["c1", "c2"]] });
  });

  test("joined rings are one ring down a column too, and a run keeps to its one line", async () => {
    const { element, root, tap } = await row(true);
    element.tapMark = "loop";
    element.tapOn = ["c1", "b1", "b2", "c2"];
    element.tapJoined = true;
    for (const id of ["c1", "b1", "b2", "c2"]) tap(id);
    // c1 under b1 a column; b1 and b2 a row, which that column's run does not turn into.
    expect(frames(root)).toHaveLength(2);
    expect(element.keepStep([])).toBe(true);
    expect(element.history.at(-1)).toMatchObject({
      kind: "keep",
      joined: [
        ["c1", "b1"],
        ["b2", "c2"],
      ],
    });
  });
});

describe("a step of a lesson", () => {
  test("its paper shows no sign of a task, and keeps its place from step to step", async () => {
    const { element, root } = await lesson();
    expect(root.querySelector<HTMLElement>(".tracing-sign")?.hidden).toBe(true);
    element.tracing = { at: [240, 90], hidden: false, scale: 1.25 };
    element.history = [
      onPaper(1, [
        [50, 50],
        [90, 52],
      ]),
    ];
    element.paper = { statement: await paperCrop(200, 50), source: "lesson", words: WORDS };
    // Till the next picture is read, its words have no place to judge by: however many frames a
    // busy machine takes to read it.
    expect(() => element.checkMarks(circleA)).toThrow(/no read picture/);
    await read(element);
    expect(element.checkMarks(circleA).verdict).toBe("not_yet");
    expect(element.tracing).toMatchObject({ at: [240, 90], scale: 1.25 });
    expect(element.history).toHaveLength(1);
    expect(element.widgetStatus).toBe("ready");
  });

  describe("moved on before its picture is read", () => {
    /** The learner's strokes on the paper: one under the word "horns", one below the statement. */
    const STROKES: HistoryEvent[] = [
      onPaper(1, UNDER_HORNS),
      onPaper(2, [
        [300, 260],
        [400, 262],
      ]),
    ];
    const next = async (words = WORDS) =>
      ({ statement: await paperCrop(200, 50), source: "lesson", words }) as const;

    test("its strokes on the statement leave, and its words marked stay lit, once it is read, by its own words though the paper has moved on", async () => {
      const { element, root } = await lesson();
      element.history = STROKES;
      const second = await next();
      const third = await next([]);
      slowly(60);
      let told = 0;
      element.addEventListener("historychange", () => {
        told += 1;
      });
      element.paper = second;
      expect(element.keepStep(["horns"])).toBe(false);
      element.paper = third;
      expect(element.history).toHaveLength(2);
      await expect.poll(() => element.history.length, { timeout: GRIP_MS }).toBe(3);
      expect(element.history.at(-1)).toMatchObject({ kind: "keep", ids: [1], words: ["horns"] });
      expect(told).toBe(1);
      // The scratch below the statement stays, and undo reaches no further back than the step.
      expect(element.undo()).toBe(false);
      expect(root.querySelector(".tracing")).not.toBeNull();
    });

    test("what the learner did since keeps its undo and its marks free: the strokes leave with the next step", async () => {
      const { element } = await lesson();
      element.history = STROKES;
      const second = await next();
      const third = await next([]);
      slowly(60);
      element.paper = second;
      expect(element.keepStep([])).toBe(false);
      element.undo();
      expect(element.history).toHaveLength(3);
      element.paper = third;
      await read(element);
      expect(element.history).toHaveLength(3);
      // The stroke under the word went with the next step, though that step names no word.
      expect(element.keepStep([])).toBe(true);
      expect(element.history.at(-1)).toMatchObject({ kind: "keep", ids: [1] });
    });

    test("the next step's strokes leave too when both moved on before their pictures were read", async () => {
      const { element } = await lesson();
      // The second step's word stands further right: the second stroke lies under it alone.
      const other = [{ id: "ears", box: { x: 110, y: 10, width: 30, height: 10 } }];
      const second = await next();
      const third = await next(other);
      element.history = [
        onPaper(1, UNDER_HORNS),
        onPaper(
          2,
          UNDER_HORNS.map(([x, y]) => [x + 400, y] as const),
        ),
      ];
      slowly(60);
      element.paper = second;
      expect(element.keepStep([])).toBe(false);
      element.paper = third;
      expect(element.keepStep(["ears"])).toBe(false);
      await expect.poll(() => element.history.length, { timeout: GRIP_MS }).toBe(4);
      expect(element.history.slice(2)).toMatchObject([
        { kind: "keep", ids: [1], words: [] },
        { kind: "keep", ids: [2], words: ["ears"] },
      ]);
    });

    test("the steps leave in their order though a later picture is read first, and no stroke of the earlier step marks the later one's word", async () => {
      const { element } = await lesson();
      element.history = [onPaper(1, UNDER_HORNS)];
      // The word of the second step to come stands where the first's does.
      const second = await next();
      const third = await next([{ id: "tail", box: WORDS[0]?.box as never }]);
      const decoded = byHand();
      element.paper = second;
      expect(element.keepStep(["horns"])).toBe(false);
      element.paper = third;
      expect(element.keepStep(["tail"])).toBe(false);
      decoded(1);
      await read(element);
      await settle();
      expect(element.history).toHaveLength(1);
      decoded(0);
      await expect.poll(() => element.history.length).toBe(2);
      await settle();
      expect(element.history.slice(1)).toMatchObject([
        { kind: "keep", ids: [1], words: ["horns"] },
      ]);
    });

    test("a step whose picture is read already waits for an earlier one's, and takes it along where the learner wrote between", async () => {
      const { element } = await lesson();
      element.history = STROKES;
      const second = await next();
      const third = await next([{ id: "tail", box: WORDS[0]?.box as never }]);
      const decoded = byHand();
      element.paper = second;
      expect(element.keepStep(["horns"])).toBe(false);
      element.undo();
      element.paper = third;
      decoded(1);
      await read(element);
      expect(element.keepStep([])).toBe(false);
      expect(element.history).toHaveLength(3);
      decoded(0);
      await expect.poll(() => element.history.length).toBe(4);
      expect(element.history.at(-1)).toMatchObject({ kind: "keep", ids: [1], words: ["horns"] });
    });

    test("a stroke taken back and written again since leaves with the next step as the one it was", async () => {
      const { element } = await lesson();
      element.history = STROKES;
      const second = await next();
      const third = await next([]);
      slowly(60);
      element.paper = second;
      expect(element.keepStep(["horns"])).toBe(false);
      element.undo();
      element.undo();
      element.redo();
      const again = element.history.at(-1);
      if (again?.kind !== "write") throw new Error("the stroke was not written again");
      element.paper = third;
      await read(element);
      expect(element.keepStep([])).toBe(true);
      expect(element.history.at(-1)).toMatchObject({
        kind: "keep",
        ids: [again.stroke.id],
        words: ["horns"],
      });
    });

    test("a history given since, or an element off the page, loses no stroke", async () => {
      const { element } = await lesson();
      element.history = STROKES;
      slowly(60);
      element.paper = await next();
      element.keepStep(["horns"]);
      element.history = STROKES.slice(0, 1);
      await read(element);
      await settle();
      expect(element.history).toHaveLength(1);
      element.paper = await next();
      element.keepStep(["horns"]);
      element.remove();
      await new Promise((resolve) => setTimeout(resolve, 200));
      expect(element.history).toHaveLength(1);
    });
  });

  test("words are a lesson's alone, each an ID once and a box", async () => {
    const { element } = await placed(made, 500);
    const statement = await paperCrop();
    for (const wrong of [
      { statement, source: "module", words: WORDS },
      { statement, source: "lesson", words: {} },
      { statement, source: "lesson", words: [...WORDS, ...WORDS] },
      { statement, source: "lesson", words: [{ id: "-x", box: WORDS[0]?.box }] },
      {
        statement,
        source: "lesson",
        words: [{ id: "x", box: { x: -1, y: 0, width: 1, height: 1 } }],
      },
      {
        statement,
        source: "lesson",
        words: [{ id: "x", box: { x: 0, y: 0, width: 0, height: 1 } }],
      },
      { statement, source: "lesson", words: [{ id: "x" }] },
      { statement, source: "lessons" },
    ]) {
      expect(() => {
        element.paper = wrong as never;
      }, JSON.stringify(wrong)).toThrow(TypeError);
    }
    expect(() => element.checkMarks(circleA)).toThrow(TypeError);
  });

  test("judges the marks: empty, right, or not yet with a ring round the place marked wrong", async () => {
    const { element, rings } = await lesson();
    expect(() => element.checkMarks({ places: [] } as never)).toThrow(TypeError);
    // A place the element does not hold now, as a widget's part while it moves.
    expect(() =>
      element.checkMarks({ places: [{ place: "z", mark: "loop" }], otherwise: "Circle z." }),
    ).toThrow(/no place z/);
    expect(element.checkMarks(circleA)).toEqual({ verdict: "empty" });
    // The sign marked in place of the cell: the trap's words, and a ring round the word.
    element.history = [onPaper(1, UNDER_HORNS)];
    expect(element.checkMarks(circleA)).toEqual({
      verdict: "not_yet",
      text: "Not the sign: the cell.",
      trap: true,
    });
    expect(rings()).toHaveLength(1);
    const ring = rings()[0];
    // Shown, not only there: the sheet's focus ring shares the class and is hidden till focus.
    expect(ring && getComputedStyle(ring).display).not.toBe("none");
    expect(Number(ring?.getAttribute("x"))).toBeCloseTo(35, 6);
    expect(Number(ring?.getAttribute("width"))).toBeCloseTo(130, 6);
    // A change of the history takes the ring away; the part ringed by a tap is right.
    element.history = [tapped("a", "loop")];
    expect(rings()).toHaveLength(0);
    expect(element.checkMarks(circleA)).toEqual({ verdict: "right" });
    expect(rings()).toHaveLength(0);
  });

  test("no stroke on a part is read, on a step of no tap too: strokes there alone are an empty sheet", async () => {
    const { element, rings } = await lesson();
    const a = partA(element);
    const markHorns: ExpectedMarks = {
      places: [{ place: "horns", mark: "mark" }],
      otherwise: "Mark the sign.",
    };
    // A loop round the part and a line across it: scratch, no mark, so nothing to judge.
    element.history = [
      onPaper(1, loopRound(a.x, a.y, a.width, a.height)),
      onPaper(2, [
        [a.x + 2, a.y + a.height / 2],
        [a.x + a.width - 2, a.y + a.height / 2 + 3],
      ]),
    ];
    expect(element.checkMarks(markHorns)).toEqual({ verdict: "empty" });
    expect(element.checkMarks(circleA)).toEqual({ verdict: "empty" });
    // The word marked beside them is right: the strokes on the part are no mark on a place not named.
    element.history = [...element.history, onPaper(3, UNDER_HORNS)];
    expect(element.checkMarks(markHorns)).toEqual({ verdict: "right" });
    expect(rings()).toHaveLength(0);
  });

  test("the same picture with other words takes the rings away, with the same words keeps them", async () => {
    const { element, rings } = await lesson();
    element.history = [onPaper(1, UNDER_HORNS)];
    element.checkMarks(circleA);
    const paper = element.paper;
    if (paper === undefined) throw new Error("no paper");
    element.paper = { ...paper, words: [...WORDS] };
    expect(rings()).toHaveLength(1);
    element.paper = {
      ...paper,
      words: [{ id: "horns", box: { x: 12, y: 10, width: 30, height: 10 } }],
    };
    expect(rings()).toHaveLength(0);
  });

  test("a word lies under the marker as soon as a stroke marks it, before any verdict, and leaves it with the stroke", async () => {
    const { element, root, rings } = await lesson();
    const lit = () => [...root.querySelectorAll<SVGRectElement>(".overlay .lit .word")];
    expect(lit()).toHaveLength(0);
    // A wave over the word "horns", 40..160 across, its top at 40: its mark, whatever its shape.
    element.history = [
      onPaper(1, [
        [42, 36],
        [72, 30],
        [102, 38],
        [132, 30],
        [158, 36],
      ]),
    ];
    expect(lit()).toHaveLength(1);
    expect(Number(lit()[0]?.getAttribute("x"))).toBeCloseTo(38, 6);
    expect(Number(lit()[0]?.getAttribute("width"))).toBeCloseTo(124, 6);
    expect(rings()).toHaveLength(0);
    expect(element.undo()).toBe(true);
    expect(lit()).toHaveLength(0);
    expect(element.redo()).toBe(true);
    expect(lit()).toHaveLength(1);
    expect(
      element.checkMarks({
        places: [{ place: "horns", mark: "mark" }],
        otherwise: "Mark the sign.",
      }),
    ).toEqual({
      verdict: "right",
    });
    // A stroke on the widget's part under the statement marks no word.
    const a = partA(element);
    element.history = [onPaper(2, loopRound(a.x, a.y, a.width, a.height))];
    expect(lit()).toHaveLength(0);
  });

  test("a step moved on keeps its words lit and takes the strokes on words off, for good", async () => {
    const { element, root } = await lesson();
    const lit = () => [...root.querySelectorAll<SVGRectElement>(".overlay .lit .word")];
    const paper = element.paper;
    if (paper === undefined) throw new Error("no paper");
    // "hat" stands at 50, 10, 30 × 10 pixels: 200, 40, 120 × 40 units.
    element.paper = {
      ...paper,
      words: [...WORDS, { id: "hat", box: { x: 50, y: 10, width: 30, height: 10 } }],
    };
    expect(element.keepStep(["horns"])).toBe(false);
    element.history = [
      // A wave over "horns", a line under "hat", and "a" crossed out by a tap.
      onPaper(1, [
        [42, 36],
        [72, 30],
        [102, 38],
        [132, 30],
        [158, 36],
      ]),
      onPaper(2, [
        [204, 84],
        [316, 86],
      ]),
      tapped("a", "cross_out", 300),
    ];
    expect(lit()).toHaveLength(2);
    const told: unknown[] = [];
    element.addEventListener("historychange", (event) => told.push(event.detail.events));
    // The step expects "horns" alone: "hat" goes with its stroke, "horns" stays lit without its own.
    expect(element.keepStep(["horns"])).toBe(true);
    const kept = {
      kind: "keep",
      t: expect.any(Number),
      ids: [1, 2],
      words: ["horns"],
      places: ["a"],
    };
    expect(element.history.at(-1)).toEqual(kept);
    expect(told).toEqual([[kept]]);
    expect(lit()).toHaveLength(1);
    expect(Number(lit()[0]?.getAttribute("x"))).toBeCloseTo(38, 6);
    expect(element.undo()).toBe(false);
    expect(element.keepStep(["horns"])).toBe(false);
    // The word kept and the part fixed stay, but are no marks of a later step's own: with none of
    // its own the sheet is empty, whatever stays.
    const crossA: ExpectedMarks = {
      places: [
        { place: "horns", mark: "mark" },
        { place: "a", mark: "cross_out" },
      ],
      tap: "cross_out",
      otherwise: "Cross it out.",
    };
    expect(element.checkMarks(crossA)).toEqual({ verdict: "empty" });
    expect(
      element.checkMarks({ ...crossA, places: [...crossA.places, { place: "hat", mark: "mark" }] }),
    ).toEqual({ verdict: "empty" });
    // The stage opened again: its history gives the word back, and undo still stops there.
    const saved = element.history;
    element.history = [];
    expect(lit()).toHaveLength(0);
    element.history = JSON.parse(JSON.stringify(saved)) as HistoryEvent[];
    expect(lit()).toHaveLength(1);
    expect(element.undo()).toBe(false);
    // A word kept reads marked, as the marker shows it, with no stroke on it, beside a word the
    // step's own stroke marks; kept alone, it is no mark of the step's own.
    const keptAlone: HistoryEvent[] = [
      onPaper(4, [
        [42, 36],
        [102, 38],
        [158, 36],
      ]),
      { kind: "keep", t: 1000, ids: [4], words: ["horns"] },
    ];
    element.history = [
      ...keptAlone,
      onPaper(
        11,
        UNDER_HORNS.map(([x, y]) => [x + 160, y] as const),
      ),
    ];
    const both: ExpectedMarks = {
      places: [
        { place: "horns", mark: "mark" },
        { place: "hat", mark: "mark" },
      ],
      otherwise: "Mark both.",
    };
    expect(element.checkMarks(both)).toEqual({ verdict: "right" });
    expect(
      element.checkMarks({ places: [{ place: "hat", mark: "mark" }], otherwise: "Mark it." }),
    ).toMatchObject({ verdict: "not_yet" });
    element.history = keptAlone;
    expect(
      element.checkMarks({ places: [{ place: "horns", mark: "mark" }], otherwise: "Mark it." }),
    ).toEqual({
      verdict: "empty",
    });
    element.history = [];
    expect(
      element.checkMarks({ places: [{ place: "horns", mark: "mark" }], otherwise: "Mark it." }),
    ).toEqual({
      verdict: "empty",
    });
    expect(() => element.keepStep("horns" as never)).toThrow(TypeError);
    expect(() => element.keepStep([1] as never)).toThrow(TypeError);
  });

  test("a mark only missing gets no ring: the words say it", async () => {
    const { element, rings } = await lesson();
    const underline: ExpectedMarks = {
      places: [
        { place: "horns", mark: "mark" },
        { place: "a", mark: "loop" },
      ],
      tap: "loop",
      otherwise: "Mark the sign, then circle the cell.",
      wrong: [{ place: "a", mark: "none", text: "Now circle the cell." }],
    };
    element.history = [onPaper(1, UNDER_HORNS)];
    expect(element.checkMarks(underline)).toEqual({
      verdict: "not_yet",
      text: "Now circle the cell.",
      trap: false,
    });
    expect(rings()).toHaveLength(0);
  });

  test("the pen's touch takes the rings away", async () => {
    const { element, canvas, view, rings } = await lesson();
    element.history = [onPaper(1, UNDER_HORNS)];
    element.checkMarks(circleA);
    expect(rings()).toHaveLength(1);
    const pen = hand(canvas, view, { pointerType: "pen" });
    pen.down(100, 100);
    expect(rings()).toHaveLength(0);
    pen.up(100, 100);
  });

  test("a hint outlines the parts it names, labelled, till the view changes", async () => {
    const { element, outlines, label } = await lesson();
    expect(
      await element.showHint({ handle: "echo", arguments: { parts: ["a", "z"] } }),
    ).toMatchObject({
      outcome: "done",
    });
    expect(outlines()).toHaveLength(1);
    expect(label()).toBe("Hint");
    element.setAttribute("lang", "ru");
    await settle();
    expect(label()).toBe("Подсказка");
    element.widgetView = { step: 1 };
    expect(outlines()).toHaveLength(0);
    // A call that names no part outlines none, and a part that changed after the call loses it.
    await element.showHint({ handle: "echo", arguments: {} });
    expect(outlines()).toHaveLength(0);
    await element.showHint({ handle: "echo", arguments: { parts: ["a"] } });
    expect(outlines()).toHaveLength(1);
    await element.callWidget([{ handle: "grow", arguments: {} }]);
    await expect.poll(() => outlines().length).toBe(0);
  });

  test("a hint refused throws at once; one that comes back after a new view, or another widget, outlines nothing", async () => {
    const { element, outlines } = await lesson();
    expect(() => element.showHint({ handle: "Echo", arguments: {} })).toThrow(TypeError);
    const late = element.showHint({ handle: "echo", arguments: { parts: ["a"] } });
    element.widgetView = { step: 1 };
    await late;
    await settle();
    expect(outlines()).toHaveLength(0);
    await element.showHint({ handle: "echo", arguments: { parts: ["a"] } });
    expect(outlines()).toHaveLength(1);
    element.widget = undefined;
    expect(outlines()).toHaveLength(0);
  });

  test("a right verdict takes the hint's outline away", async () => {
    const { element, outlines } = await lesson();
    await element.showHint({ handle: "echo", arguments: { parts: ["a"] } });
    element.history = [tapped("a", "loop")];
    expect(element.checkMarks(circleA)).toEqual({ verdict: "right" });
    expect(outlines()).toHaveLength(0);
  });
});

describe("a step of words", () => {
  const dots = (root: ShadowRoot) => [
    ...root.querySelectorAll<SVGPathElement>(".overlay .dots .dot"),
  ];
  const markHorns: ExpectedMarks = {
    places: [{ place: "horns", mark: "mark" }],
    otherwise: "Mark the sign.",
  };
  /** A wave over the word "horns", 40..160 across, its top at 40: its mark. */
  const WAVE: readonly (readonly [number, number])[] = [
    [42, 36],
    [72, 30],
    [102, 38],
    [132, 30],
    [158, 36],
  ];

  test("dots each place with no mark, till it is marked and till the step is right", async () => {
    const { element, root } = await lesson();
    expect(element.wordStep).toBe(false);
    expect(dots(root)).toHaveLength(0);
    expect(() => {
      element.wordStep = "yes" as never;
    }).toThrow(TypeError);
    element.wordStep = true;
    // Under "horns", 40, 40, 120 × 40 units: a dot 3 units on a pitch of 7, its box's height large.
    expect(dots(root)).toHaveLength(1);
    const [dot] = dots(root);
    expect(dot?.getAttribute("d")).toBe("M40 80h120");
    expect(dot?.getAttribute("stroke-width")).toBe("3");
    expect(dot?.getAttribute("stroke-dasharray")).toBe("0.1 7");
    expect(dot && getComputedStyle(dot).stroke).toBe("rgb(91, 155, 239)");
    // The word marked loses it, and finds it again with its stroke undone.
    element.history = [onPaper(1, WAVE)];
    expect(dots(root)).toHaveLength(0);
    expect(element.undo()).toBe(true);
    expect(dots(root)).toHaveLength(1);
    // A wrong mark is no reason to leave it: a word marked wrong keeps none, a right step none.
    expect(element.redo()).toBe(true);
    expect(element.checkMarks(markHorns)).toEqual({ verdict: "right" });
    expect(dots(root)).toHaveLength(0);
    element.history = [];
    expect(dots(root)).toHaveLength(1);
    element.wordStep = false;
    expect(dots(root)).toHaveLength(0);
  });

  test("a dot is no smaller than 2 units and no larger than 3, its pitch twice it and a unit", async () => {
    const { element, root } = await lesson();
    element.wordStep = true;
    const paper = element.paper;
    if (paper === undefined) throw new Error("no paper");
    // A word 5 pixels high, 20 units: 0.097 of it is under 2.
    element.paper = {
      ...paper,
      words: [{ id: "horns", box: { x: 10, y: 10, width: 30, height: 5 } }],
    };
    await settle();
    expect(dots(root)[0]?.getAttribute("stroke-width")).toBe("2");
    expect(dots(root)[0]?.getAttribute("stroke-dasharray")).toBe("0.1 5");
    // 6.5 pixels, 26 units: between the two.
    element.paper = {
      ...paper,
      words: [{ id: "horns", box: { x: 10, y: 10, width: 30, height: 6.5 } }],
    };
    await settle();
    expect(Number(dots(root)[0]?.getAttribute("stroke-width"))).toBeCloseTo(2.522, 6);
  });

  test("a press of a speck's span writes no stroke and tells offwords, on a part, a word or the sheet", async () => {
    const { element, canvas, view, rings } = await lesson();
    let told = 0;
    element.addEventListener("offwords", (event) => {
      expect(event.detail).toBeNull();
      told += 1;
    });
    element.wordStep = true;
    const a = partA(element);
    const pen = hand(canvas, view, { pointerType: "pen" });
    const press = (x: number, y: number, to = x + 1) => {
      pen.down(x, y);
      pen.up(to, y);
    };
    // On the part, in the middle of the word "horns", and on the sheet off the paper.
    press(180 + a.x + a.width / 2, 60 + a.y + a.height / 2);
    press(280, 120);
    press(120, 400);
    expect(told).toBe(3);
    expect(element.history).toEqual([]);
    // A press off the words after a "not yet" takes its rings away, as the pen's touch does.
    element.history = [onPaper(1, WAVE)];
    expect(element.checkMarks(circleA).verdict).toBe("not_yet");
    expect(rings()).toHaveLength(1);
    press(120, 400);
    expect(rings()).toHaveLength(0);
    expect(told).toBe(4);
    element.history = [];
    // A stroke wider than a speck is written, as any, and tells nothing: scratch on the part.
    press(180 + a.x + 2, 60 + a.y + a.height / 2, 180 + a.x + 30);
    expect(element.history).toHaveLength(1);
    expect(told).toBe(4);
    // Once right, a speck is a stroke again; and so it is off a step of words.
    element.history = [onPaper(1, WAVE)];
    expect(element.checkMarks(markHorns)).toEqual({ verdict: "right" });
    press(120, 400);
    expect(element.history).toHaveLength(2);
    element.history = [];
    element.wordStep = false;
    press(120, 400);
    expect(element.history).toHaveLength(1);
    expect(told).toBe(4);
  });

  test("the frame round the step's picture stands while the consumer asks for it", async () => {
    const { element, root } = await lesson();
    const frame = root.querySelector<SVGRectElement>(".tracing .asked");
    if (frame === null) throw new Error("no frame");
    expect(element.statementFramed).toBe(false);
    expect(getComputedStyle(frame).display).toBe("none");
    expect(() => {
      element.statementFramed = 1 as never;
    }).toThrow(TypeError);
    element.statementFramed = true;
    expect(element.statementFramed).toBe(true);
    expect(getComputedStyle(frame).display).not.toBe("none");
    expect(getComputedStyle(frame).stroke).toBe("rgb(0, 113, 227)");
    // Round the picture alone, 800 × 200 units at 180, 60, not the widget's panel under it.
    expect(frame.getAttribute("x")).toBe("180");
    expect(frame.getAttribute("y")).toBe("60");
    expect(Number(frame.getAttribute("width"))).toBeCloseTo(800, 6);
    expect(Number(frame.getAttribute("height"))).toBeCloseTo(200, 6);
    element.statementFramed = false;
    expect(getComputedStyle(frame).display).toBe("none");
  });
});
