// What the element lays over a step of a lesson, on the tracing paper in its units, over the
// picture and the widget's panel and under the strokes: the marks the program put on the widget's
// parts, a part crossed out faded under an even cross, a loop as a ring round it — or one ring
// round a run of neighbours, given as one box —, ✓ or ✗ in a cell, a bar down the middle of a gap
// and a hop as an arc over it; the marker under each word of the statement that a stroke marks, as
// soon as the stroke lands; on a step of words, a dotted line under each word that holds no mark;
// the rings «Not yet» of a verdict round the places that hold a wrong mark; and the dashed outline
// of a hint round the parts it shows — one round a run of them in a line whose outlines would
// meet —, with its label. A part with an outline is crossed out and ringed along it, as its box
// takes in its neighbours where parts overlap in depth, and a hop goes along a gap whose outline
// is a frame turned round a dial. None says anything to a screen reader: the consumer tells the
// verdict and the hint in its own words, and the learner's own stroke on a word tells its mark.

import type { PlaceBox } from "../core/places.js";
import { crossOn, hopOver, type PartShape } from "../core/widget.js";

const SVG = "http://www.w3.org/2000/svg";

/**
 * A ring of a verdict: this far out of its place's box, in the paper's units, rounded so — or less,
 * so that it stays within half the free room to the place beside it, its stroke's half and a unit
 * of air inside that: round cells of a table that touch, it goes inside the cell, and two rings
 * never meet.
 */
const RING = Object.freeze({ out: 5, round: 14, half: 1.25, air: 0.5 });
/** The marker under a word, out of its box, rounded so. */
const LIT = Object.freeze({ out: 2, round: 6 });
/**
 * The dotted line of a step of words, along the foot of a word's box: a dot this share of the
 * box's height, kept between the phone's and the iPad's dots of the mockup, 2 and 3 units, so
 * that it grows with the letters and never steps; its pitch a dot's twice and a unit, 5 and 7.
 */
const DOTS = Object.freeze({ share: 0.097, least: 2, most: 3 });
/**
 * A part crossed out by the program: the share of its box the cross stands in from each corner,
 * which keeps the cross even whatever the card's shape. A loop round a part: a rounded frame this
 * far out of its box, as rounded as a card plus that, so that it hugs the part and stays clear of
 * its neighbours and inside the verdict's ring, which stands further out.
 */
const CROSS = Object.freeze({ inset: 0.14 });
const LOOP = Object.freeze({ out: 2, round: 16 });
/**
 * ✓ and ✗ in a cell: a square at the cell's middle, this share of its shorter side, as the mockup
 * draws the sign at 0.6 of the cell's height; ✓ by three points of that square, from -0.5 to 0.5.
 */
const SIGN = Object.freeze({ side: 0.6 });
const TICK: readonly (readonly [number, number])[] = [
  [-0.45, 0.02],
  [-0.12, 0.36],
  [0.48, -0.38],
];
/**
 * The outline of a hint, out of its part's box, and its label at its top left corner; its stroke as
 * wide as the element's style draws it, so that two outlines whose strokes would touch are joined.
 */
const SHOWN = Object.freeze({ out: 6, round: 14, stroke: 2.5 });
const LABEL = Object.freeze({ dx: 8, dy: -10, height: 20, pad: 8, font: 11.5, em: 0.62 });

const holds = (a: PlaceBox, b: PlaceBox): boolean =>
  a.x <= b.x && a.y <= b.y && a.x + a.width >= b.x + b.width && a.y + a.height >= b.y + b.height;

/**
 * Half the free room between a box and the nearest of the others beside it: a box that holds it or
 * that it holds, as a row holds its cells, and one that overlaps it, as a gap's box a bead's edge,
 * are not beside it.
 */
function roomBeside(box: PlaceBox, others: readonly PlaceBox[]): number {
  let room = Number.POSITIVE_INFINITY;
  for (const other of others) {
    if (other === box || holds(other, box) || holds(box, other)) continue;
    const gapX = Math.max(other.x - (box.x + box.width), box.x - (other.x + other.width));
    const gapY = Math.max(other.y - (box.y + box.height), box.y - (other.y + other.height));
    const gap = Math.max(gapX, gapY);
    if (gap >= 0) room = Math.min(room, gap / 2);
  }
  return room;
}

/** How far two spans overlap: less than nought, the gap between them. */
const overlap = (a: number, aSize: number, b: number, bSize: number): number =>
  Math.min(a + aSize, b + bSize) - Math.max(a, b);

/** Whether one span holds the other, give or take half a unit. */
const level = (a: number, aSize: number, b: number, bSize: number): boolean =>
  (a <= b + 0.5 && a + aSize >= b + bSize - 0.5) || (b <= a + 0.5 && b + bSize >= a + aSize - 0.5);

/**
 * The boxes a hint's outlines go round, a part not drawn given as none: a run of parts named one
 * after another in a column or a row, whose outlines would meet — each level with the one before
 * across the line, its span there holding that one's or held by it, and so near along it that the
 * two strokes would touch — makes one box round the run, so that no pair of dashed lines runs
 * between touching parts. Parts apart, out of line, or with one not drawn between them keep a box
 * each, and only the next part named is joined, never one further on the list, which would take in
 * the parts between: a part named out of the run's order or turning its line stands alone, its
 * outline over the run's.
 */
function outlineRuns(boxes: readonly (PlaceBox | undefined)[]): PlaceBox[] {
  const runs: { box: PlaceBox; last?: PlaceBox; along?: "column" | "row" }[] = [];
  const near = 2 * SHOWN.out + SHOWN.stroke;
  for (const box of boxes) {
    const run = runs.at(-1);
    if (box === undefined) {
      if (run !== undefined) delete run.last;
      continue;
    }
    const last = run?.last;
    if (run !== undefined && last !== undefined) {
      const gapY = -overlap(last.y, last.height, box.y, box.height);
      const gapX = -overlap(last.x, last.width, box.x, box.width);
      const column =
        run.along !== "row" && level(last.x, last.width, box.x, box.width) && gapY < near;
      const row =
        run.along !== "column" && level(last.y, last.height, box.y, box.height) && gapX < near;
      if (column || row) {
        const x = Math.min(run.box.x, box.x);
        const y = Math.min(run.box.y, box.y);
        const width = Math.max(run.box.x + run.box.width, box.x + box.width) - x;
        const height = Math.max(run.box.y + run.box.height, box.y + box.height) - y;
        run.box = { x, y, width, height };
        run.last = box;
        // A part over another, level both ways, says nothing of which way the run goes on.
        if (!(column && row)) run.along = column ? "column" : "row";
        continue;
      }
    }
    runs.push({ box, last: box });
  }
  return runs.map(({ box }) => box);
}

function roundedAround(box: PlaceBox, out: number, round: number, name: string): SVGRectElement {
  const rect = document.createElementNS(SVG, "rect");
  rect.setAttribute("class", name);
  rect.setAttribute("x", String(box.x - out));
  rect.setAttribute("y", String(box.y - out));
  rect.setAttribute("width", String(box.width + 2 * out));
  rect.setAttribute("height", String(box.height + 2 * out));
  rect.setAttribute("rx", String(round));
  return rect;
}

/** A mark of the program on a part, and where the part stands: its box, and its outline if any. */
export interface PartMark extends PartShape {
  readonly mark: "cross_out" | "loop" | "tick" | "cross" | "bar" | "hop";
}

/** A path along the polygons of an outline. */
function along(outline: NonNullable<PartShape["outline"]>, name: string): SVGPathElement {
  const path = document.createElementNS(SVG, "path");
  path.setAttribute("class", name);
  path.setAttribute(
    "d",
    outline.map((polygon) => `M ${polygon.map(({ x, y }) => `${x} ${y}`).join(" L ")} Z`).join(" "),
  );
  return path;
}

function line(x1: number, y1: number, x2: number, y2: number): SVGLineElement {
  const stroke = document.createElementNS(SVG, "line");
  stroke.setAttribute("x1", String(x1));
  stroke.setAttribute("y1", String(y1));
  stroke.setAttribute("x2", String(x2));
  stroke.setAttribute("y2", String(y2));
  return stroke;
}

/** A part crossed out, its veil over the box and its cross, a loop round it, ✓, ✗, a bar or a hop. */
function markOf({ box, outline, mark }: PartMark): SVGGElement {
  const group = document.createElementNS(SVG, "g");
  group.setAttribute("class", mark === "cross_out" ? "crossed" : mark);
  const { x, y, width, height } = box;
  if (mark === "bar") {
    // An even bar down the middle of the gap, as high as its box: as high as the things beside it.
    group.append(line(x + width / 2, y, x + width / 2, y + height));
    return group;
  }
  if (mark === "hop") {
    const { from, to, radius, sweep, large } = hopOver({ box, outline });
    const arc = document.createElementNS(SVG, "path");
    arc.setAttribute(
      "d",
      `M ${from.x} ${from.y} A ${radius} ${radius} 0 ${large} ${sweep} ${to.x} ${to.y}`,
    );
    group.append(arc);
    return group;
  }
  if (mark === "tick" || mark === "cross") {
    const side = Math.min(width, height) * SIGN.side;
    const [cx, cy] = [x + width / 2, y + height / 2];
    if (mark === "cross") {
      const half = side / 2;
      group.append(
        line(cx - half, cy - half, cx + half, cy + half),
        line(cx + half, cy - half, cx - half, cy + half),
      );
      return group;
    }
    const tick = document.createElementNS(SVG, "polyline");
    tick.setAttribute(
      "points",
      TICK.map(([px, py]) => `${cx + px * side},${cy + py * side}`).join(" "),
    );
    group.append(tick);
    return group;
  }
  if (mark === "loop") {
    group.append(
      outline === undefined
        ? roundedAround(box, LOOP.out, LOOP.round, "frame")
        : along(outline, "frame along"),
    );
    return group;
  }
  if (outline !== undefined) {
    const { x: cx, y: cy, half } = crossOn({ box, outline });
    const [left, top, right, bottom] = [cx - half, cy - half, cx + half, cy + half];
    group.append(
      along(outline, "veil"),
      line(left, top, right, bottom),
      line(right, top, left, bottom),
    );
    return group;
  }
  const veil = document.createElementNS(SVG, "rect");
  veil.setAttribute("class", "veil");
  veil.setAttribute("x", String(x));
  veil.setAttribute("y", String(y));
  veil.setAttribute("width", String(width));
  veil.setAttribute("height", String(height));
  const dx = width * CROSS.inset;
  const dy = height * CROSS.inset;
  const [left, top, right, bottom] = [x + dx, y + dy, x + width - dx, y + height - dy];
  group.append(veil, line(left, top, right, bottom), line(right, top, left, bottom));
  return group;
}

/**
 * The program's marks, the marked words, the dotted words, the rings and the outline of one tracing
 * paper, in its overlay.
 */
export class Overlay {
  readonly #veils = document.createElementNS(SVG, "g");
  readonly #under = document.createElementNS(SVG, "g");
  readonly #marks = document.createElementNS(SVG, "g");
  readonly #lit = document.createElementNS(SVG, "g");
  readonly #dots = document.createElementNS(SVG, "g");
  readonly #rings = document.createElementNS(SVG, "g");
  readonly #shown = document.createElementNS(SVG, "g");

  constructor(overlay: SVGGElement) {
    // A verdict's ring along a part's outline lies under the program's rings and crosses: wider
    // than the learner's ring along it, it shows on both sides of that ring. It lies over the
    // veils, which would fade it.
    this.#veils.setAttribute("class", "program veils");
    this.#under.setAttribute("class", "rings under");
    this.#marks.setAttribute("class", "program");
    this.#lit.setAttribute("class", "lit");
    this.#dots.setAttribute("class", "dots");
    this.#rings.setAttribute("class", "rings");
    this.#shown.setAttribute("class", "shown");
    overlay.append(
      this.#veils,
      this.#under,
      this.#marks,
      this.#lit,
      this.#dots,
      this.#rings,
      this.#shown,
    );
  }

  /** How many marks of the program stand. */
  get marked(): number {
    return this.#marks.childElementCount;
  }

  /** The program's marks on these parts, in place of any. */
  mark(marks: readonly PartMark[]): void {
    if (marks.length === 0 && this.marked === 0) return;
    const groups = marks.map(markOf);
    this.#veils.replaceChildren(...groups.flatMap((group) => [...group.querySelectorAll(".veil")]));
    this.#marks.replaceChildren(...groups);
  }

  /** How many words lie under the marker. */
  get lit(): number {
    return this.#lit.childElementCount;
  }

  /** The marker under each of these boxes of words, in place of any. */
  light(boxes: readonly PlaceBox[]): void {
    if (boxes.length === 0 && this.lit === 0) return;
    this.#lit.replaceChildren(
      ...boxes.map((box) => roundedAround(box, LIT.out, LIT.round, "word")),
    );
  }

  /** How many words a dotted line lies under. */
  get dotted(): number {
    return this.#dots.childElementCount;
  }

  /** The dotted line of a step of words under each of these boxes of words, in place of any. */
  dot(boxes: readonly PlaceBox[]): void {
    if (boxes.length === 0 && this.dotted === 0) return;
    this.#dots.replaceChildren(
      ...boxes.map(({ x, y, width, height }) => {
        const dot = Math.min(DOTS.most, Math.max(DOTS.least, height * DOTS.share));
        const path = document.createElementNS(SVG, "path");
        path.setAttribute("class", "dot");
        path.setAttribute("d", `M${x} ${y + height}h${width}`);
        path.setAttribute("stroke-width", String(dot));
        path.setAttribute("stroke-dasharray", `0.1 ${2 * dot + 1}`);
        return path;
      }),
    );
  }

  /** Whether any ring stands. */
  get ringed(): boolean {
    return this.#rings.childElementCount > 0 || this.#under.childElementCount > 0;
  }

  /** Whether an outline stands. */
  get outlined(): boolean {
    return this.#shown.childElementCount > 0;
  }

  /**
   * Rings round these places, in place of any: round a box, each clear of the places beside it
   * among `places`; along an outline, under the program's marks.
   */
  ring(shapes: readonly PartShape[], places: readonly PlaceBox[] = []): void {
    this.#rings.replaceChildren(
      ...shapes.flatMap(({ box, outline }) => {
        if (outline !== undefined) return [];
        const out = Math.min(RING.out, roomBeside(box, places) - RING.half - RING.air);
        return [roundedAround(box, out, Math.max(4, RING.round + out - RING.out), "ring")];
      }),
    );
    this.#under.replaceChildren(
      ...shapes.flatMap(({ outline }) =>
        outline === undefined ? [] : [along(outline, "ring along")],
      ),
    );
  }

  clearRings(): void {
    if (!this.ringed) return;
    this.#rings.replaceChildren();
    this.#under.replaceChildren();
  }

  /**
   * A dashed outline round each box, or one round a run of them whose outlines would meet, none
   * where a part is not drawn, and the label at the first: its width the label's letters at an
   * average glyph's width, which its text is fitted to, as no layout is read here.
   */
  outline(parts: readonly (PlaceBox | undefined)[], label: string): void {
    const boxes = outlineRuns(parts);
    const [first] = boxes;
    if (first === undefined) {
      this.clearOutline();
      return;
    }
    const pill = document.createElementNS(SVG, "g");
    pill.setAttribute("class", "pill");
    const words = [...label].length * LABEL.font * LABEL.em;
    const x = first.x - SHOWN.out + LABEL.dx;
    const y = first.y - SHOWN.out + LABEL.dy;
    const ground = document.createElementNS(SVG, "rect");
    ground.setAttribute("x", String(x));
    ground.setAttribute("y", String(y));
    ground.setAttribute("width", String(words + 2 * LABEL.pad));
    ground.setAttribute("height", String(LABEL.height));
    ground.setAttribute("rx", String(LABEL.height / 2));
    const text = document.createElementNS(SVG, "text");
    text.setAttribute("x", String(x + LABEL.pad));
    text.setAttribute("y", String(y + LABEL.height / 2));
    text.setAttribute("dominant-baseline", "central");
    text.setAttribute("textLength", String(words));
    text.setAttribute("lengthAdjust", "spacingAndGlyphs");
    text.textContent = label;
    pill.append(ground, text);
    this.#shown.replaceChildren(
      ...boxes.map((box) => roundedAround(box, SHOWN.out, SHOWN.round, "outline")),
      pill,
    );
  }

  clearOutline(): void {
    if (this.outlined) this.#shown.replaceChildren();
  }
}
