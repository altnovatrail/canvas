import type { CropNumbers, Frame } from "@altnovatrail/spec/canvas";
import RBush from "rbush";
import { around, type Box, type Extent, extentOf, tenths } from "./geometry.js";
import type { Group } from "./groups.js";
import type { Stroke } from "./ink.js";
import { Sets } from "./sets.js";

/**
 * The crop's rule in its numbers: sizes on the crop in pixels, heights on the sheet in units.
 * The rule counts in whole numbers — places in tenths of a unit, as the groups do — and each
 * number it hands out that is not whole is one division of two whole numbers, so that tutor's
 * runner, which crops by the same rule, gets the same numbers to the bit.
 */
export const CROP = Object.freeze({
  /** The least margin around the work, px: wider where half the widest line and a pixel are. */
  margin: 12,
  /**
   * A stroke lower than this, in units, is a line, not writing — a dot, a minus, a bar, an
   * underline — and is in no bundle, nor joins any.
   */
  flat: 15,
  /** The scale takes the median no higher than this, in units: a drawing alone stays a drawing. */
  ceiling: 100,
  /** The least width and height of a crop, px: Claude may err on images under 200 pixels. */
  side: 200,
  /**
   * The longest side, px, and the most visual tokens, ⌈w / 28⌉ × ⌈h / 28⌉: what every model of
   * Claude takes without scaling the image down, its standard tier.
   */
  edge: 1568,
  tokens: 1568,
  patch: 28,
  /** The height of a digit a crop is drawn at, px, unless a module's manifest names another. */
  digit: 24,
  /**
   * The heights of digits a sample's crops are drawn at, px, as the eval protocol names them,
   * beside the module's own.
   */
  heights: Object.freeze([16, 24, 32, 48] as const),
  /** The tallest digit a crop takes, px: its ink then still stays within the margin. */
  tallest: 256,
});

/**
 * A group's frame on a crop: its label, and its ink in fractions 0–1000 of the crop, [ymin, xmin,
 * ymax, xmax] — every pixel the ink of its strokes touches lies within it. spec's type.
 */
export type { Frame };

/**
 * The crop of a sheet for checking, all but its pixels: what lies where, at what scale. Its
 * numbers the marks are placed by — D′, the size, the margins, `sheet_box`, the frames and the
 * whole numbers they come from — are spec's CropNumbers, and the rest the crop's own.
 */
export interface Crop extends CropNumbers {
  /** D, the height of a digit asked for, px. */
  readonly digit: number;
  /** h_med, the median height of the bundles, in units: the floor if there are none. */
  readonly median: number;
  /** s, the crop's px to a sheet unit: D′ over h_med, or over the ceiling if h_med is above it. */
  readonly scale: number;
  /**
   * The width of its widest line, px: of a stroke without a style D′ / 12, and 1 at least; of one
   * with a style its width at the crop's scale, and 1 at least.
   */
  readonly line: number;
}

/**
 * A stroke's width for the rule of the crop: its style's, in whole tenths of a unit, or null for
 * a stroke without a style.
 */
export function widthOf(stroke: Stroke): number | null {
  return stroke.style === undefined ? null : tenths(stroke.style.width);
}

/**
 * N, the ink of a stroke's line on a crop with its digits `drawn` px high, of a set whose scale
 * takes `unit`, H, in tenths: the line is N / (12 × H) px wide. Without a style, `width` null,
 * N = H × max(D′, 12), the line max(D′, 12) / 12 px; with one of `width` W tenths,
 * N = 12 × max(W × D′, H), its width at the crop's scale and 1 px at least. A whole number.
 */
export function inkOf(width: number | null, drawn: number, unit: number): number {
  return width === null ? unit * Math.max(drawn, 12) : 12 * Math.max(width * drawn, unit);
}

/**
 * The bundles of the strokes on a sheet: strokes no lower than `CROP.flat`, joined by a chain
 * of boxes that touch or overlap, whenever each was written. Each bundle by its IDs ascending, the
 * bundles by their smallest ID.
 */
export function bundlesOf(strokes: readonly Stroke[]): number[][] {
  return bundled(extentsOf(strokes))
    .map((bundle) => bundle.map(({ id }) => id).sort(byNumber))
    .sort((a, b) => (a[0] ?? 0) - (b[0] ?? 0));
}

/** h_med: the lower median of the heights of the bundles, in units; `CROP.flat` if none. */
export function medianOf(strokes: readonly Stroke[]): number {
  return medianTenths(extentsOf(strokes)) / 10;
}

/**
 * The crop of the strokes on a sheet with its digits `digit` px high, and the frames of their
 * groups: the strokes the sheet shows, and their groups by the sheet's rule. A sheet
 * without strokes has no crop: it goes to no check (H3). On a task from paper the crop takes in
 * `also` too, the tracing paper's rectangle in whole tenths, at the same scale.
 */
export function cropOf(
  strokes: readonly Stroke[],
  groups: readonly Group[],
  digit: number = CROP.digit,
  also?: Box,
): Crop | null {
  if (!Number.isInteger(digit) || digit < 1 || digit > CROP.tallest) {
    throw new RangeError(
      `a digit ${digit} px high: a crop takes whole px from 1 to ${CROP.tallest}`,
    );
  }
  const extents = extentsOf(strokes);
  const members = membersOf(groups, extents);
  if (extents.length === 0) return null;
  const box = around(also === undefined ? extents : [...extents, also]);
  const median = medianTenths(extents);
  const unit = Math.min(median, CROP.ceiling * 10);
  const widthById = new Map(strokes.map((stroke) => [stroke.id, widthOf(stroke)]));
  const widths = [...new Set(widthById.values())];
  // N of the widest line of strokes of these widths, at a height drawn.
  const widest = (of: readonly (number | null)[], drawn: number) =>
    Math.max(...of.map((width) => inkOf(width, drawn, unit)));
  const sizeAt = (drawn: number) => sizeOf(box, unit, drawn, widest(widths, drawn));
  let size = sizeAt(digit);
  // At a digit of 1 px every sheet fits: its sides are 200 px, for (14000 / 150 + 24) px is less,
  // and a line 50 units wide is then under 2 px, within the least margin.
  while (!fits(size) && size.drawn > 1) size = sizeAt(size.drawn - 1);
  const { drawn, width, height, top, left } = size;
  // N of the widest line: the line is N / (12 × unit) px wide.
  const line = widest(widths, drawn);
  // Places on the crop as whole numbers, X × 24 × unit. A frame reaches past the points by half its
  // group's widest line and by the pixel at its edge, which the raster still shades: N / (24 ×
  // unit) + 1 px.
  const across = (x: number) => 24 * ((x - box.minX) * drawn + left * unit);
  const down = (y: number) => 24 * ((y - box.minY) * drawn + top * unit);
  const frames = groups.map(({ label, ids }, n): Frame => {
    const frame = around(members[n] ?? []);
    const reach =
      widest([...new Set(ids.map((id) => widthById.get(id) ?? null))], drawn) + 24 * unit;
    return {
      label,
      box: [
        floorDiv(1000 * (down(frame.minY) - reach), 24 * unit * height),
        floorDiv(1000 * (across(frame.minX) - reach), 24 * unit * width),
        ceilDiv(1000 * (down(frame.maxY) + reach), 24 * unit * height),
        ceilDiv(1000 * (across(frame.maxX) + reach), 24 * unit * width),
      ],
    };
  });
  const margins = [top, left] as const;
  const exact = { box, median: unit };
  return {
    digit,
    drawn,
    median: median / 10,
    scale: (10 * drawn) / unit,
    line: line / (12 * unit),
    width,
    height,
    margins,
    sheetBox: sheetBoxOf({ drawn, width, height, margins, exact }),
    frames,
    exact,
  };
}

/**
 * Where a crop with its margins lies on the sheet, its `sheet_box`: [ymin, xmin, ymax, xmax]
 * in units, each one division of two whole numbers, from the whole numbers of the crop. A
 * submission's `sheet_box` is checked by it when the tutor's marks come back with it.
 */
export function sheetBoxOf(
  crop: Pick<Crop, "drawn" | "width" | "height" | "margins" | "exact">,
): readonly [number, number, number, number] {
  const {
    drawn,
    width,
    height,
    margins: [top, left],
    exact: { box, median: unit },
  } = crop;
  return [
    (box.minY * drawn - top * unit) / (10 * drawn),
    (box.minX * drawn - left * unit) / (10 * drawn),
    (box.minY * drawn - top * unit + height * unit) / (10 * drawn),
    (box.minX * drawn - left * unit + width * unit) / (10 * drawn),
  ];
}

/**
 * Where a crop of the sheet, `inner` by its `sheet_box`, lies on another, `outer`: [ymin, xmin,
 * ymax, xmax] in whole thousandths of the outer's height and width, rounded outward so that the
 * inner crop lies wholly within it, and kept to 0–1000 with min < max. The two crops scale and
 * pad each by its own strokes, so the inner may reach past the outer: what lies past it is cut.
 * A box on the inner crop is laid on the outer by it.
 */
export function boxWithin(
  inner: readonly [number, number, number, number],
  outer: readonly [number, number, number, number],
): [number, number, number, number] {
  const [top, left, bottom, right] = outer;
  // A share that is a whole thousandth may come out a last bit off it: not a thousandth more.
  const slack = 1e-9;
  const edges = (from: number, to: number, start: number, end: number): [number, number] => {
    const share = (v: number) => (1000 * (v - start)) / (end - start);
    let min = Math.min(1000, Math.max(0, Math.floor(share(from) + slack)));
    const max = Math.min(1000, Math.max(0, Math.ceil(share(to) - slack)));
    if (min < max) return [min, max];
    // Wholly past an edge, or of no size: the thousandth at that edge.
    if (min === 1000) min = 999;
    return [min, min + 1];
  };
  const [ymin, ymax] = edges(inner[0], inner[2], top, bottom);
  const [xmin, xmax] = edges(inner[1], inner[3], left, right);
  return [ymin, xmin, ymax, xmax];
}

/**
 * The strokes as the crop sees them. A stroke without points, or an ID twice, is no sheet's, and a
 * point that is no finite place on the sheet is no point of it.
 */
function extentsOf(strokes: readonly Stroke[]): Extent[] {
  const seen = new Set<number>();
  return strokes.map((stroke) => {
    if (seen.has(stroke.id)) throw new TypeError(`the stroke ${stroke.id} is on the sheet twice`);
    seen.add(stroke.id);
    return extentOf(stroke);
  });
}

/**
 * Each group's strokes. The groups are those of the strokes given: each stroke in one of them, and
 * no stroke of a group missing from the sheet.
 */
function membersOf(groups: readonly Group[], extents: readonly Extent[]): Extent[][] {
  const byId = new Map(extents.map((extent) => [extent.id, extent]));
  const grouped = new Set<number>();
  const members = groups.map(({ label, ids }) => {
    if (ids.length === 0) throw new TypeError(`the group ${label} has no strokes`);
    return ids.map((id) => {
      const extent = byId.get(id);
      if (extent === undefined)
        throw new TypeError(`the group ${label} has a stroke ${id} not on the sheet`);
      if (grouped.has(id)) throw new TypeError(`the stroke ${id} is in two groups`);
      grouped.add(id);
      return extent;
    });
  });
  for (const { id } of extents) {
    if (!grouped.has(id)) throw new TypeError(`the stroke ${id} is in no group`);
  }
  return members;
}

/** The bundles, each the extents of its strokes: the index finds the boxes that touch. */
function bundled(extents: readonly Extent[]): Extent[][] {
  const tall = extents.filter(({ minY, maxY }) => maxY - minY >= CROP.flat * 10);
  const index = new RBush<Extent & { readonly at: number }>().load(
    tall.map((extent, at) => ({ ...extent, at })),
  );
  const sets = new Sets(tall.length);
  for (const [at, extent] of tall.entries()) {
    for (const other of index.search(extent)) sets.join(at, other.at);
  }
  const bundles = new Map<number, Extent[]>();
  for (const [at, extent] of tall.entries()) {
    const root = sets.root(at);
    const bundle = bundles.get(root);
    if (bundle === undefined) bundles.set(root, [extent]);
    else bundle.push(extent);
  }
  return [...bundles.values()];
}

/** h_med in tenths: the height of the bundle in the lower middle, ⌊(n − 1) / 2⌋ from the lowest. */
function medianTenths(extents: readonly Extent[]): number {
  const heights = bundled(extents)
    .map((bundle) => {
      const { minY, maxY } = around(bundle);
      return maxY - minY;
    })
    .sort(byNumber);
  return heights[Math.floor((heights.length - 1) / 2)] ?? CROP.flat * 10;
}

/** The size of the crop with digits `drawn` px high, and the margins that centre the work in it. */
interface Size {
  readonly drawn: number;
  readonly width: number;
  readonly height: number;
  readonly top: number;
  readonly left: number;
}

/**
 * The size at a height drawn, of strokes whose widest line is `ink`, N: the margin holds half that
 * line and a pixel, ⌈N / (24 × unit)⌉ + 1 px, and `CROP.margin` at least.
 */
function sizeOf(box: Box, unit: number, drawn: number, ink: number): Size {
  const margin = Math.max(CROP.margin, ceilDiv(ink, 24 * unit) + 1);
  const width = ceilDiv((box.maxX - box.minX) * drawn, unit) + 2 * margin;
  const height = ceilDiv((box.maxY - box.minY) * drawn, unit) + 2 * margin;
  return {
    drawn,
    width: Math.max(width, CROP.side),
    height: Math.max(height, CROP.side),
    top: margin + floorDiv(Math.max(CROP.side - height, 0), 2),
    left: margin + floorDiv(Math.max(CROP.side - width, 0), 2),
  };
}

/** Whether every model of Claude takes the crop as it is: no side too long, no tokens too many. */
function fits(size: Size): boolean {
  return Math.max(size.width, size.height) <= CROP.edge && tokensOf(size) <= CROP.tokens;
}

/** What Claude counts an image as: ⌈w / 28⌉ × ⌈h / 28⌉ visual tokens, each a patch 28 px square. */
export function tokensOf({ width, height }: { width: number; height: number }): number {
  return ceilDiv(width, CROP.patch) * ceilDiv(height, CROP.patch);
}

/**
 * ⌊a / b⌋ of two whole numbers, a ≥ 0 and b > 0: what is left over is taken away first, so the
 * division is exact. The numbers of the rule stay below 2^53, where whole numbers are exact.
 */
function floorDiv(a: number, b: number): number {
  return (a - (a % b)) / b;
}

function ceilDiv(a: number, b: number): number {
  return floorDiv(a + b - 1, b);
}

function byNumber(a: number, b: number): number {
  return a - b;
}
