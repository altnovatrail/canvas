import { afterEach, describe, expect, test } from "vitest";
import { crossOn, innermost, partTapped } from "../core/widget.js";
import { Overlay } from "./rings.js";

// The overlay's drawing of the program's marks and a verdict's rings on a part with an outline, in
// each engine: along the outline, not round the box, which takes in the neighbours of a part that
// overlaps them in depth. The element's own runs of them are places.test.ts's.

const SVG = "http://www.w3.org/2000/svg";

const made: Element[] = [];
afterEach(() => {
  for (const each of made.splice(0)) each.remove();
});

function overlay() {
  const svg = document.createElementNS(SVG, "svg");
  const group = document.createElementNS(SVG, "g");
  svg.append(group);
  document.body.append(svg);
  made.push(svg);
  return { group, overlay: new Overlay(group) };
}

/** The cube back-1-2 of `solids-cubes-key` on a panel 298 wide: its top and front, an L. */
const CUBE = {
  box: { x: 62, y: 8, width: 39, height: 39 },
  outline: [
    [
      { x: 62, y: 47 },
      { x: 62, y: 21 },
      { x: 75, y: 8 },
      { x: 101, y: 8 },
      { x: 88, y: 21 },
      { x: 88, y: 47 },
    ],
  ],
};
const ALONG = "M 62 47 L 62 21 L 75 8 L 101 8 L 88 21 L 88 47 Z";
const CARD = { box: { x: 200, y: 10, width: 46, height: 40 } };

describe("a part with an outline", () => {
  test("crossed out: the veil fills its outline, the cross stands at its point farthest from its edges", () => {
    const { group, overlay: o } = overlay();
    o.mark([{ ...CUBE, mark: "cross_out" }]);
    const veil = group.querySelector(".program.veils path.veil");
    expect(veil?.getAttribute("d")).toBe(ALONG);
    expect(group.querySelector(".program rect")).toBeNull();
    const lines = [...group.querySelectorAll<SVGLineElement>(".program .crossed line")];
    expect(lines).toHaveLength(2);
    const inner = innermost(CUBE);
    const [first] = lines;
    const middle = {
      x: (Number(first?.getAttribute("x1")) + Number(first?.getAttribute("x2"))) / 2,
      y: (Number(first?.getAttribute("y1")) + Number(first?.getAttribute("y2"))) / 2,
    };
    expect(middle.x).toBeCloseTo(inner.x, 6);
    expect(middle.y).toBeCloseTo(inner.y, 6);
    // Its half at most the less of 0.26 of the box's shorter side and three quarters of the room
    // to the edges, its ends within the outline.
    const half = Number(first?.getAttribute("x2")) - middle.x;
    expect(half).toBeCloseTo(crossOn(CUBE).half, 6);
    expect(half).toBeGreaterThan(0.6 * Math.min(0.26 * 39, 0.75 * inner.clear));
    expect(half).toBeLessThanOrEqual(Math.min(0.26 * 39, 0.75 * inner.clear));
    for (const each of lines) {
      for (const [x, y] of [
        ["x1", "y1"],
        ["x2", "y2"],
      ] as const) {
        const end = { x: Number(each.getAttribute(x)), y: Number(each.getAttribute(y)) };
        expect(partTapped([{ ...CUBE, id: "c", label: "c", changed: 0 }], end)?.id).toBe("c");
      }
    }
  });

  test("ringed: the program's ring and the verdict's go along its outline, the verdict's under the marks", () => {
    const { group, overlay: o } = overlay();
    o.mark([{ ...CUBE, mark: "loop" }]);
    expect(group.querySelector(".program .loop path.frame.along")?.getAttribute("d")).toBe(ALONG);
    o.ring([CUBE, CARD], [CUBE.box, CARD.box]);
    expect(o.ringed).toBe(true);
    const under = group.querySelector(".rings.under");
    expect(under?.querySelector("path.ring.along")?.getAttribute("d")).toBe(ALONG);
    // Under the program's marks, which the overlay lays after it.
    expect(under?.nextElementSibling?.getAttribute("class")).toBe("program");
    // Over the veils, which would fade it.
    expect(under?.previousElementSibling?.getAttribute("class")).toBe("program veils");
    // A card has no outline: its ring stands round its box, over the marks, as before.
    const rects = group.querySelectorAll(".rings:not(.under) rect.ring");
    expect(rects).toHaveLength(1);
    expect(Number(rects[0]?.getAttribute("x"))).toBeLessThan(CARD.box.x);
    o.clearRings();
    expect(o.ringed).toBe(false);
    expect(group.querySelectorAll(".rings *")).toHaveLength(0);
  });
});

describe("a part with no outline", () => {
  test("keeps its box: a veil and a cross corner to corner of it, a rounded frame round it", () => {
    const { group, overlay: o } = overlay();
    o.mark([
      { ...CARD, mark: "cross_out" },
      { box: { x: 300, y: 10, width: 46, height: 40 }, mark: "loop" },
    ]);
    expect(group.querySelector(".program.veils rect.veil")).not.toBeNull();
    expect(group.querySelector(".program path")).toBeNull();
    expect(group.querySelectorAll(".program .crossed line")).toHaveLength(2);
    expect(group.querySelector(".program .loop rect.frame")).not.toBeNull();
  });
});

describe("a hop", () => {
  /** Clock A's gap from 9 to 10 of `cycle-lesson-key` on a panel 298 wide, turned round the dial. */
  const frame = [
    { x: 32.2, y: 111.73 },
    { x: 41.71, y: 76.23 },
    { x: 85.18, y: 87.87 },
    { x: 75.66, y: 123.37 },
  ];
  const half = (p: { x: number; y: number }, q: { x: number; y: number }) => ({
    x: (p.x + q.x) / 2,
    y: (p.y + q.y) / 2,
  });

  test("along a turned gap: its middle an eighth of the frame's depth past its chord, outwards", () => {
    const { group, overlay: o } = overlay();
    const box = { x: 32.2, y: 76.23, width: 52.98, height: 47.14 };
    o.mark([{ box, outline: [frame], mark: "hop" }]);
    const arc = group.querySelector<SVGPathElement>(".program .hop path");
    if (!arc) throw new Error("no hop");
    const [a, b, c, d] = frame as [typeof box, typeof box, typeof box, typeof box];
    const [from, to, outer, inner] = [half(d, a), half(b, c), half(a, b), half(c, d)];
    const depth = Math.hypot(outer.x - inner.x, outer.y - inner.y);
    const chord = half(from, to);
    const toOuter = { x: (outer.x - inner.x) / depth, y: (outer.y - inner.y) / depth };
    const top = arc.getPointAtLength(arc.getTotalLength() / 2);
    expect(top.x).toBeCloseTo(chord.x + (toOuter.x * depth) / 8, 1);
    expect(top.y).toBeCloseTo(chord.y + (toOuter.y * depth) / 8, 1);
    const start = arc.getPointAtLength(0);
    expect(start.x).toBeCloseTo(from.x, 3);
    expect(start.y).toBeCloseTo(from.y, 3);
  });

  test("over a gap with no outline: half a circle over its box", () => {
    const { group, overlay: o } = overlay();
    o.mark([{ box: { x: 40, y: 20, width: 6, height: 30 }, mark: "hop" }]);
    const arc = group.querySelector<SVGPathElement>(".program .hop path");
    const top = arc?.getPointAtLength((arc?.getTotalLength() ?? 0) / 2);
    expect(top?.x).toBeCloseTo(43, 3);
    expect(top?.y).toBeCloseTo(17, 3);
  });
});

describe("a hint's outline", () => {
  const frames = (group: SVGGElement) =>
    [...group.querySelectorAll<SVGRectElement>(".shown rect.outline")].map((rect) =>
      ["x", "y", "width", "height"].map((name) => Number(rect.getAttribute(name))),
    );
  /** A leaf of a tree, 80 by 30, its top at `y`, its left at `x`. */
  const leaf = (y: number, x = 100, width = 80) => ({ x, y, width, height: 30 });

  test("round three parts that touch in a column: one frame round the run, the label at its top", () => {
    const { group, overlay: o } = overlay();
    o.outline([leaf(10), leaf(40), leaf(70)], "Pip shows");
    expect(frames(group)).toEqual([[94, 4, 92, 102]]);
    expect(Number(group.querySelector(".shown .pill rect")?.getAttribute("y"))).toBe(4 - 10);
  });

  test("round parts whose strokes would touch, named bottom up, or one narrower and held across: one frame", () => {
    const { group, overlay: o } = overlay();
    // 14 apart: the outlines 6 out of each, their strokes 2.5 wide, overlap by half a unit.
    o.outline([leaf(84), leaf(40)], "Pip shows");
    expect(frames(group)).toEqual([[94, 34, 92, 86]]);
    o.outline([leaf(10), leaf(40, 110, 60)], "Pip shows");
    expect(frames(group)).toEqual([[94, 4, 92, 72]]);
  });

  test("round parts apart, out of line, named past one between or with one not drawn between: a frame each", () => {
    const { group, overlay: o } = overlay();
    o.outline([leaf(10), leaf(55)], "Pip shows");
    expect(frames(group)).toHaveLength(2);
    // Overlapping across but not level: the box round both would take in what stands beside them.
    o.outline([leaf(10), leaf(40, 170)], "Pip shows");
    expect(frames(group)).toHaveLength(2);
    o.outline([leaf(10), leaf(70), leaf(40)], "Pip shows");
    expect(frames(group)).toEqual([
      [94, 4, 92, 42],
      [94, 34, 92, 72],
    ]);
    o.outline([leaf(10), undefined, leaf(40)], "Pip shows");
    expect(frames(group)).toHaveLength(2);
    o.outline([undefined], "Pip shows");
    expect(o.outlined).toBe(false);
  });

  test("round cells that touch in a row: one frame; a cell that turns the line starts another", () => {
    const { group, overlay: o } = overlay();
    const cell = (x: number, y = 20) => ({ x, y, width: 40, height: 40 });
    o.outline([cell(10), cell(50), cell(90), cell(90, 60)], "Pip shows");
    expect(frames(group)).toEqual([
      [4, 14, 132, 52],
      [84, 54, 52, 52],
    ]);
  });
});
