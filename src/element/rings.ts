// What the element lays over a step of a lesson, on the tracing paper in its units, over the
// picture and the widget's panel and under the strokes: the marker under each word of the statement
// that a stroke marks, as soon as the stroke lands; the rings «Not yet» of a verdict round the
// places that hold a wrong mark; and the dashed outline of a hint round the parts it shows, with its
// label. None says anything to a screen reader: the consumer tells the verdict and the hint in its
// own words, and the learner's own stroke on a word tells its mark.

import type { PlaceBox } from "../core/places.js";

const SVG = "http://www.w3.org/2000/svg";

/** A ring of a verdict: this far out of its place's box, in the paper's units, rounded so. */
const RING = Object.freeze({ out: 5, round: 14 });
/** The marker under a word, out of its box, rounded so. */
const LIT = Object.freeze({ out: 2, round: 6 });
/** The outline of a hint, out of its part's box, and its label at its top left corner. */
const SHOWN = Object.freeze({ out: 6, round: 14 });
const LABEL = Object.freeze({ dx: 8, dy: -10, height: 20, pad: 8, font: 11.5, em: 0.62 });

/** The box round several, or none for none. */
export function boxAround(boxes: readonly PlaceBox[]): PlaceBox | undefined {
  if (boxes.length === 0) return undefined;
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const { x, y, width, height } of boxes) {
    left = Math.min(left, x);
    top = Math.min(top, y);
    right = Math.max(right, x + width);
    bottom = Math.max(bottom, y + height);
  }
  return { x: left, y: top, width: right - left, height: bottom - top };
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

/** The marked words, the rings and the outline of one tracing paper, in its overlay. */
export class Overlay {
  readonly #lit = document.createElementNS(SVG, "g");
  readonly #rings = document.createElementNS(SVG, "g");
  readonly #shown = document.createElementNS(SVG, "g");

  constructor(overlay: SVGGElement) {
    this.#lit.setAttribute("class", "lit");
    this.#rings.setAttribute("class", "rings");
    this.#shown.setAttribute("class", "shown");
    overlay.append(this.#lit, this.#rings, this.#shown);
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

  /** Whether any ring stands. */
  get ringed(): boolean {
    return this.#rings.childElementCount > 0;
  }

  /** Whether an outline stands. */
  get outlined(): boolean {
    return this.#shown.childElementCount > 0;
  }

  /** Rings round these boxes, in place of any. */
  ring(boxes: readonly PlaceBox[]): void {
    this.#rings.replaceChildren(
      ...boxes.map((box) => roundedAround(box, RING.out, RING.round, "ring")),
    );
  }

  clearRings(): void {
    if (this.ringed) this.#rings.replaceChildren();
  }

  /**
   * A dashed outline round each box, and the label at the first: its width the label's letters at
   * an average glyph's width, which its text is fitted to, as no layout is read here.
   */
  outline(boxes: readonly PlaceBox[], label: string): void {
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
