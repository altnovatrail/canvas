import type {
  Anchor,
  CellPlace,
  CropNumbers,
  Filling,
  Mark,
  Marks,
  PaperSubmission,
  SheetSubmission,
  Submission,
  WorkbookSubmission,
} from "@altnovatrail/spec/canvas";
import type { Cell } from "./boxes.js";
import { CROP, sheetBoxOf } from "./crop.js";
import { record, shown, whole } from "./fields.js";
import { around, type Box, boxOf, tenths } from "./geometry.js";
import type { Group } from "./groups.js";
import type { Stroke } from "./ink.js";
import { adler32, crc32 } from "./png.js";
import type { Point } from "./screen.js";
import { REACH } from "./sheet.js";
import { tracingFieldsOf } from "./tracing.js";

/**
 * The rule that snaps a model's box to the learner's strokes: the box widens on every side by
 * `margin` thousandths of the height its crop draws digits at, D′, and a stroke is taken if its
 * share of points in it, its edges too, is `share` at least, and one point at least. Both are
 * parameters of eval (C2). The rule counts in whole numbers, places on the crop as the crop's
 * raster has them, so that whoever snaps by it takes the same strokes.
 */
export interface SnapRule {
  /** How far the box widens on every side, in thousandths of D′: 0 to 1000. */
  readonly margin: number;
  /**
   * The least share of a stroke's points in the widened box, a fraction of whole numbers
   * [above, below]: 0 ≤ above ≤ below, and below from 1 to 1000.
   */
  readonly share: readonly [above: number, below: number];
}

/**
 * The rule the sheet snaps by: a quarter of a digit — 6 px at 24, a quarter of H on the
 * sheet, H the height the crop scales by — and two thirds of the points. A sweep over the
 * synthetic sheets chose two thirds over the half canvas-api took: as many strokes taken
 * whole, and fewer of their neighbours.
 */
export const SNAP_RULE: SnapRule = Object.freeze({
  margin: 250,
  share: Object.freeze([2, 3] as const),
});

/**
 * The context of one submission, of a sheet or of a workbook, and its parts: spec's types, of the
 * contract of canvas and app. A sheet's context, which the element gives with its
 * crop and takes back with the tutor's marks, holds the crop's numbers — its `sheet_box`, the
 * frames of the groups and the whole numbers they come from — the groups of the strokes, the table
 * «label → stroke IDs», and the digest of it all, `digestOf` it. It goes back to a sheet
 * whose history holds its strokes: the same sheet, or one given the same history later. Each sheet
 * numbers its strokes from 1, so a sheet of other strokes with the same IDs tells it by the digest.
 * A workbook's holds the table «box → stroke IDs», each filled box by its place, in the task's
 * order, and the digest of its strokes and of every box of the page, `workbookDigestOf` it: no
 * numbers of the crops, for no mark on a workbook is snapped. A task from paper's holds
 * what a sheet's does, its strokes where they lie on the sheet, and where the tracing paper lay,
 * which its digest holds with the strokes written on it. An answer cell has no ID:
 * its place names it, its item and its place among the item's cells, each from 1.
 *
 * The tutor's marks of one submission, with the submission's context, are spec's types too, of the
 * same contract: a mark is a frame, with where it is and the name a screen
 * reader gives it, in the consumer's words — the element words nothing. Where it is: a group of
 * strokes by its label, an answer cell by its place, or a box on the crop the model saw,
 * [ymin, xmin, ymax, xmax] in whole thousandths of its height and width, min < max. On a
 * workbook a mark stands on a cell alone. On a sheet and on a task from paper a mark may be a line
 * marker, under the line of the first mistake, at a box alone; on a task from paper a verdict too,
 * a tick or a cross at a box alone: the box of an answer its reading gave.
 */
export type {
  Anchor,
  CellPlace,
  CropNumbers,
  Mark,
  Marks,
  PaperSubmission,
  SheetSubmission,
  Submission,
  WorkbookSubmission,
};

/**
 * What a task from paper's sheet tells `placesOf` and `digestOf`: where its tracing paper
 * lies, and which strokes were written on it.
 */
export interface Paper {
  readonly at: readonly [number, number];
  /** The tracing paper's scale. */
  readonly scale: number;
  readonly onTracing: (id: number) => boolean;
}

/**
 * A mark on the sheet, `{stroke_ids, snapped_box}` (C2): the strokes it holds on to, by ID in
 * ascending order, and the rectangle of their points, in units, as the model saw them. A mark of a
 * workbook's cell has the box of its cell too, which its frame stands round with the ink. A
 * mark of a box the submission found empty holds no strokes, and its `box` is then the cell's own:
 * `shownOf` frames it alone. A verdict stands by the group of strokes `verdictsOf` gives it, its
 * `box` theirs, or, with none, by the answer's box laid on the sheet by the crop's `sheetBox`: the
 * answer may be ink on the photo of the page. `correct` says a tick or a cross. A line
 * marker holds on to the strokes of the line its box takes (`lineOf`), and with none stands at
 * the box laid on the sheet, the place of the mistake; `line` says it is one.
 */
export interface Placed {
  readonly ids: readonly number[];
  readonly box: Box;
  readonly cell?: Box;
  readonly correct?: boolean;
  readonly line?: true;
}

/**
 * How far a given `sheet_box` may be from the one the crop's whole numbers give, in units: what a
 * store that keeps numbers to fewer digits than JSON may lose of it. The rule counts by the whole
 * numbers, never by `sheet_box`.
 */
const SHEET_BOX_SLACK = 1e-6;

/** A digest as `digestOf` writes it. */
const DIGEST = /^[0-9a-f]{16}$/;

/**
 * The tutor's marks a value gives, checked. A value that is not the marks of a submission is
 * a TypeError that names the field; fields the sheet does not read are passed over. The context's
 * keys tell its kind: a sheet's crop and groups, or a workbook's boxes. The crop's
 * `sheet_box` must be the one its whole numbers give, to a millionth of a unit, its frames the
 * groups', in their order, a group's label must be one of the submission's, and the digest 16 hex
 * digits. A workbook's rows name each box once and each stroke in one box, and its marks stand on
 * cells alone. Whether the submission is this sheet's, its strokes tell (`placesOf`).
 */
export function marksOf(value: unknown): Marks {
  const fields = record(value, "marks");
  const submission = submissionOf(fields.submission, "marks.submission");
  if (!Array.isArray(fields.marks)) {
    throw new TypeError(`marks.marks: a list of marks, not ${shown(fields.marks)}`);
  }
  // What a mark may stand on: a group of a sheet's, or on a workbook a cell alone.
  const labels =
    "groups" in submission ? new Set(submission.groups.map(({ label }) => label)) : null;
  const paper = "tracing" in submission && submission.tracing !== undefined;
  return {
    submission,
    marks: fields.marks.map((mark: unknown, n) => markOf(mark, `marks.marks[${n}]`, labels, paper)),
  };
}

/**
 * The strokes a model's box takes, by ID in ascending order: of the strokes given, those with
 * the rule's share of their points, and one at least, in the box widened by the rule's margin. The
 * box is in thousandths of the crop the model saw, and a point counts where it lies on that crop:
 * the same as the box laid on the sheet by the crop's `sheet_box` and widened there by H × margin /
 * 1000. The box widens first: clipped to the sheet after, it takes the same, for the points lie on
 * the sheet.
 */
export function snapOf(
  box: readonly [number, number, number, number],
  crop: CropNumbers,
  strokes: readonly Stroke[],
  rule: SnapRule = SNAP_RULE,
): number[] {
  checkRule(rule);
  const within = withinOf(box, crop, rule.margin);
  return strokes
    .filter(({ points }) => {
      let inside = 0;
      for (const point of points) if (within(point)) inside += 1;
      const [above, below] = rule.share;
      return inside > 0 && below * inside >= above * points.length;
    })
    .map(({ id }) => id)
    .sort(byNumber);
}

/**
 * The line of the strokes `taken`, by ID in ascending order: the band of height their points
 * span, and every stroke of `strokes` whose own height lies at least half within it, those taken
 * among them. A model's box lands on the line of a mistake but not on the digit within it, so a
 * line marker stands under the whole line. A stroke of no height joins when it lies within the
 * band. With none taken there is no band, and no line.
 */
export function lineOf(taken: readonly number[], strokes: readonly Stroke[]): number[] {
  if (taken.length === 0) return [];
  const own = new Set(taken);
  const band = boxOf(strokes.filter(({ id }) => own.has(id)).flatMap(({ points }) => points));
  return strokes
    .filter(({ id, points }) => {
      if (own.has(id)) return true;
      const { minY, maxY } = boxOf(points);
      const inside = Math.min(maxY, band.maxY) - Math.max(minY, band.minY);
      if (maxY === minY) return inside >= 0;
      return 2 * inside >= maxY - minY;
    })
    .map(({ id }) => id)
    .sort(byNumber);
}

/**
 * Where each mark of a submission is on the sheet: the strokes it holds on to, or null for a
 * mark that has none — the question is asked without it. `known` is every stroke
 * the sheet has known, erased or not, as its history wrote them: a mark holds on to the strokes the
 * model saw, and shows those of them the sheet shows at the time (C2). A stroke written after the
 * submission is in none of its groups, and no mark takes it. A group's mark holds its strokes, a
 * box's the strokes it snaps to; an answer cell's holds none on a sheet, which takes no zones.
 * `cells` are the boxes of a workbook's page, in the task's order, and null on a sheet: there a
 * cell's mark holds the strokes of its row of the table, with its box; one of a box not in the
 * table, an empty one, holds its box alone, and one of a box not on the page holds none. A verdict
 * of a task from paper always has its place, its box on the sheet.
 *
 * A submission of other strokes is a TypeError: a stroke of its groups the sheet does not know, or
 * a digest the sheet's strokes of those IDs do not give with the submission's numbers. A
 * sheet of other strokes would have those IDs too — each numbers its strokes from 1 — and a
 * context changed since the sheet gave it would place the marks by other numbers. The sheet's own
 * submission always passes, the strokes erased since too, and so does the same history given to
 * another sheet. A workbook's digest holds every box of its page too, so a page of another layout
 * is not its submission's, and a context of the other kind of canvas is a TypeError.
 * On a task from paper, `paper`, `known` are the strokes where they lie on the sheet now, and a
 * context of the tracing paper at another place is a TypeError: its strokes lie elsewhere.
 */
export function placesOf(
  marks: Marks,
  known: readonly Stroke[],
  cells: readonly Cell[] | null = null,
  rule: SnapRule = SNAP_RULE,
  paper?: Paper,
): (Placed | null)[] {
  checkRule(rule);
  const { submission } = marks;
  const byId = new Map(known.map((stroke) => [stroke.id, stroke]));
  if ("boxes" in submission) {
    if (cells === null)
      throw new TypeError(`marks.submission: ${otherKind("a workbook's", "a sheet")}`);
    return cellsPlacesOf(marks.marks, submission, byId, cells);
  }
  if (cells !== null)
    throw new TypeError(`marks.submission: ${otherKind("a sheet's", "a workbook")}`);
  const traced = "tracing" in submission ? submission.tracing : undefined;
  if (traced !== undefined && paper === undefined) {
    throw new TypeError(`marks.submission: ${otherKind("a task from paper's", "a sheet")}`);
  }
  if (traced === undefined && paper !== undefined) {
    throw new TypeError(`marks.submission: ${otherKind("a sheet's", "a task from paper")}`);
  }
  if (traced !== undefined && paper !== undefined) {
    if (traced.at[0] !== paper.at[0] || traced.at[1] !== paper.at[1]) {
      throw new TypeError(
        `marks.submission.tracing.at: ${shown(traced.at)}, and the tracing paper lies at ${shown(paper.at)}: the submission's strokes lie elsewhere`,
      );
    }
    if ((traced.scale ?? 1) !== paper.scale) {
      throw new TypeError(
        `marks.submission.tracing.scale: ${shown(traced.scale ?? 1)}, and the tracing paper's scale is ${shown(paper.scale)}: the submission's strokes lie elsewhere`,
      );
    }
  }
  const { crop, groups, digest } = submission;
  const sent: Stroke[] = [];
  for (const [n, { label, ids }] of groups.entries()) {
    const frame = crop.frames[n];
    if (frame === undefined || frame.label !== label) {
      throw new TypeError(`marks.submission.crop.frames[${n}]: the frame of the group ${label}`);
    }
    sent.push(...knownOf(ids, byId, `the group ${label}`, "sheet"));
  }
  if (digestOf(sent, crop, groups, paper) !== digest) {
    throw new TypeError(
      "marks.submission.digest: the sheet's strokes of its IDs give another with its numbers: " +
        "the submission is not this sheet's, or it was changed",
    );
  }
  const tables = new Map(groups.map(({ label, ids }) => [label, ids]));
  const verdicts = verdictsOf(marks.marks, crop, groups, byId);
  return marks.marks.map((mark, n) => {
    const { at } = mark;
    if (mark.kind === "verdict") return verdicts.get(n) ?? null;
    if (mark.kind === "line_marker") {
      const ids = lineOf(snapOf(mark.at.box, crop, sent, rule), sent);
      const box =
        ids.length === 0
          ? onSheetOf(mark.at.box, crop)
          : boxOf(ids.flatMap((id) => byId.get(id)?.points ?? []));
      return { ids, box, line: true };
    }
    let ids: number[] = [];
    if ("group" in at) ids = [...(tables.get(at.group) ?? [])].sort(byNumber);
    else if ("box" in at) ids = snapOf(at.box, crop, sent, rule);
    if (ids.length === 0) return null;
    return { ids, box: boxOf(ids.flatMap((id) => byId.get(id)?.points ?? [])) };
  });
}

/**
 * The rectangle a mark shows now: around the points of those of its strokes the sheet shows,
 * in units, or null while it shows none of them. A mark of a box that was empty shows the box
 * itself, always, a verdict its box, and a line marker of no strokes its box.
 * `shown` gives the box of a stroke's points by its ID while the stroke is
 * on the screen — not erased, nor under the eraser under way. New strokes are none of a
 * mark's.
 */
export function shownOf(placed: Placed, shown: (id: number) => Box | undefined): Box | null {
  if (placed.correct !== undefined || (placed.line && placed.ids.length === 0)) return placed.box;
  // A mark of a box that was empty stands round the box alone, whatever is written in it since.
  if (placed.cell !== undefined && placed.ids.length === 0) return placed.cell;
  const boxes = placed.ids.flatMap((id) => shown(id) ?? []);
  if (boxes.length === 0) return null;
  // A cell's frame stands round its box and its ink together, by the author's answer.
  return around(placed.cell === undefined ? boxes : [...boxes, placed.cell]);
}

/** What a context of the other kind of canvas is, and what this one is. */
function otherKind(context: string, here: string): string {
  return `${context} context, and this is ${here}: the task comes before the marks`;
}

/**
 * The strokes of a context's IDs, all of which the sheet or the page, `here`, must know: else it
 * is not its submission.
 */
function knownOf(
  ids: readonly number[],
  byId: ReadonlyMap<number, Stroke>,
  of: string,
  here: "sheet" | "page",
): Stroke[] {
  return ids.map((id) => {
    const stroke = byId.get(id);
    if (stroke === undefined) {
      throw new TypeError(
        `marks.submission: the ${here} has no stroke ${id}, of ${of}: the submission is not ` +
          `this ${here}'s`,
      );
    }
    return stroke;
  });
}

/** Whether a field of a context is not there: left out, or null as some stores write it. */
function absent(value: unknown): boolean {
  return value === undefined || value === null;
}

/**
 * Where each mark of a workbook's submission is: a cell's, on the strokes of its row of the
 * table and its box of the page; one of a cell not in the table, on none.
 */
function cellsPlacesOf(
  marks: readonly Mark[],
  { boxes, digest }: WorkbookSubmission,
  byId: ReadonlyMap<number, Stroke>,
  cells: readonly Cell[],
): (Placed | null)[] {
  const sent = boxes.flatMap(({ item, slot, ids }) =>
    knownOf(ids, byId, `the box ${item}.${slot}`, "page"),
  );
  if (workbookDigestOf(sent, boxes, cells) !== digest) {
    throw new TypeError(
      "marks.submission.digest: the page's strokes of its IDs and its boxes give another: the " +
        "submission is not this page's, or it was changed",
    );
  }
  return marks.map(({ at }) => {
    const place = "cell" in at ? at.cell : undefined;
    const same = ({ item, slot }: CellPlace) => item === place?.item && slot === place.slot;
    const row = boxes.find(same);
    const cell = cells.find(same);
    if (cell === undefined) return null;
    const { left, top, width, height } = cell.box;
    const frame = { minX: left, minY: top, maxX: left + width, maxY: top + height };
    // A box the submission found empty is framed alone.
    if (row === undefined) return { ids: [], box: frame, cell: frame };
    return {
      ids: [...row.ids].sort(byNumber),
      box: boxOf(row.ids.flatMap((id) => byId.get(id)?.points ?? [])),
      cell: frame,
    };
  });
}

/**
 * The digest of a submission: what it was made of, in 16 hex digits — the CRC-32 and then the
 * Adler-32 of PNG and zlib (png.ts) of a text that holds its strokes, by ID ascending, each with
 * its points in tenths of a unit and whole milliseconds, as the rules see them, and its whole
 * numbers: D′, the crop's size and margins, the box and the median it comes from, the groups and
 * their frames. `sheet_box` is not in it: it comes from those numbers, and is checked against them
 * within its slack. The same strokes and numbers give the same digest in every engine, through any
 * store that keeps them as JSON does. The digest tells an accidental difference, not a forged one:
 * CRC-32 tells every change within 32 bits running, and any other change keeps both sums with a
 * chance of about one in 2^32 at most. A task from paper's, `paper`, holds a last line: where the
 * tracing paper lies, in tenths, and the IDs of the strokes written on it, ascending.
 */
export function digestOf(
  strokes: readonly Stroke[],
  crop: Pick<CropNumbers, "drawn" | "width" | "height" | "margins" | "frames" | "exact">,
  groups: readonly Group[],
  paper?: Paper,
): string {
  const lines = strokeLines(strokes);
  const {
    drawn,
    width,
    height,
    margins: [top, left],
    exact: { box, median },
  } = crop;
  lines.push(
    `crop ${drawn} ${width} ${height} ${top} ${left} ${box.minX} ${box.minY} ${box.maxX} ${box.maxY} ${median}`,
  );
  for (const { label, ids } of groups) lines.push(`group ${label} ${ids.join(",")}`);
  for (const { label, box: frame } of crop.frames) lines.push(`frame ${label} ${frame.join(",")}`);
  if (paper !== undefined) {
    const traced = strokes
      .map(({ id }) => id)
      .filter((id) => paper.onTracing(id))
      .sort(byNumber);
    // A scale of 1 adds nothing, so a digest made before scales came stays the same.
    const scale = paper.scale === 1 ? "" : ` ${paper.scale}`;
    lines.push(`tracing ${tenths(paper.at[0])} ${tenths(paper.at[1])} ${traced.join(",")}${scale}`);
  }
  return sumOf(lines);
}

/**
 * The digest of a workbook's submission, as `digestOf` makes a sheet's: of a text that holds
 * the strokes of its table, by ID ascending, as a sheet's digest has them, then every box of the
 * page, `cells` in the task's order, with its item, its slot and its rectangle in whole page units,
 * and then the table's rows. A context of another layout gives another digest even where its
 * filled boxes stand where they stood.
 */
export function workbookDigestOf(
  strokes: readonly Stroke[],
  boxes: readonly Filling[],
  cells: readonly Cell[],
): string {
  const lines = strokeLines(strokes);
  for (const { item, slot, box } of cells) {
    lines.push(`cell ${item} ${slot} ${box.left} ${box.top} ${box.width} ${box.height}`);
  }
  for (const { item, slot, ids } of boxes) lines.push(`box ${item} ${slot} ${ids.join(",")}`);
  return sumOf(lines);
}

/** The lines of a digest's text that hold strokes, by ID ascending, their points as rules see them. */
function strokeLines(strokes: readonly Stroke[]): string[] {
  return [...strokes]
    .sort((a, b) => a.id - b.id)
    .map(
      ({ id, points }) =>
        `${id}${points.map(({ x, y, t }) => `;${tenths(x)},${tenths(y)},${Math.round(t)}`).join("")}`,
    );
}

/** A digest of a text's lines: the CRC-32 and then the Adler-32 of its bytes, 16 hex digits. */
function sumOf(lines: readonly string[]): string {
  const bytes = utf8(lines.join("\n"));
  return hex(crc32(bytes)) + hex(adler32(bytes));
}

/**
 * Where each verdict of the marks stands, by its index: by a group of the submission's strokes, one
 * group a verdict, or by its box alone. A model's box of where it read an answer may be off by half
 * a line, and the learner's strokes are where the answer is: the pairs of a verdict and a group
 * whose boxes on the sheet are nearest take each other first, the gap between the boxes before the
 * distance of their centres, and a group farther than the taller of the two boxes is none of the
 * verdict's.
 */
function verdictsOf(
  marks: readonly Mark[],
  crop: CropNumbers,
  groups: readonly Group[],
  byId: ReadonlyMap<number, Stroke>,
): Map<number, Placed> {
  const boxes = new Map<number, Box>();
  for (const [n, mark] of marks.entries()) {
    if (mark.kind === "verdict") boxes.set(n, onSheetOf(mark.at.box, crop));
  }
  const inked = groups.map(({ ids }) => {
    const own = [...ids].sort(byNumber);
    return { ids: own, box: boxOf(own.flatMap((id) => byId.get(id)?.points ?? [])) };
  });
  const pairs: { n: number; g: number; box: Box; gap: number; apart: number }[] = [];
  for (const [n, box] of boxes) {
    for (const [g, group] of inked.entries()) {
      const gap = Math.hypot(
        Math.max(0, box.minX - group.box.maxX, group.box.minX - box.maxX),
        Math.max(0, box.minY - group.box.maxY, group.box.minY - box.maxY),
      );
      const reach = Math.max(box.maxY - box.minY, group.box.maxY - group.box.minY);
      if (gap > reach) continue;
      const apart = Math.hypot(
        (box.minX + box.maxX - group.box.minX - group.box.maxX) / 2,
        (box.minY + box.maxY - group.box.minY - group.box.maxY) / 2,
      );
      pairs.push({ n, g, box: group.box, gap, apart });
    }
  }
  pairs.sort((a, b) => a.gap - b.gap || a.apart - b.apart);
  const placed = new Map<number, Placed>();
  const taken = new Set<number>();
  for (const { n, g, box } of pairs) {
    if (placed.has(n) || taken.has(g)) continue;
    taken.add(g);
    placed.set(n, { ids: [], box, correct: verdictOf(marks[n]) });
  }
  for (const [n, box] of boxes) {
    if (!placed.has(n)) placed.set(n, { ids: [], box, correct: verdictOf(marks[n]) });
  }
  return placed;
}

/** Whether a verdict says right. */
function verdictOf(mark: Mark | undefined): boolean {
  return mark?.kind === "verdict" && mark.correct;
}

/**
 * A box on the crop, in thousandths of its height and width, laid on the sheet by the crop's
 * `sheetBox`, in units: where the model saw it.
 */
function onSheetOf(box: readonly [number, number, number, number], crop: CropNumbers): Box {
  const [top, left, bottom, right] = crop.sheetBox;
  const [ymin, xmin, ymax, xmax] = box;
  const x = (n: number) => left + ((right - left) * n) / 1000;
  const y = (n: number) => top + ((bottom - top) * n) / 1000;
  return { minX: x(xmin), minY: y(ymin), maxX: x(xmax), maxY: y(ymax) };
}

/**
 * Whether a point lies in a box of the crop widened by `margin` thousandths of D′, its edges too:
 * in whole numbers, a place on the crop times 1000 × H. For a stroke of the submission every
 * number stays below 2^31; the place X of a point is ((x − B.minX) × D′ + mx × H) / H px, in
 * tenths.
 */
function withinOf(
  box: readonly [number, number, number, number],
  crop: CropNumbers,
  margin: number,
): (point: Point) => boolean {
  const {
    drawn,
    width,
    height,
    margins: [top, left],
    exact: { box: points, median: unit },
  } = crop;
  const [ymin, xmin, ymax, xmax] = box;
  const reach = margin * drawn;
  const west = (xmin * width - reach) * unit;
  const east = (xmax * width + reach) * unit;
  const north = (ymin * height - reach) * unit;
  const south = (ymax * height + reach) * unit;
  return ({ x, y }) => {
    const across = 1000 * ((tenths(x) - points.minX) * drawn + left * unit);
    const down = 1000 * ((tenths(y) - points.minY) * drawn + top * unit);
    return across >= west && across <= east && down >= north && down <= south;
  };
}

function checkRule({ margin, share }: SnapRule): void {
  if (!Number.isInteger(margin) || margin < 0 || margin > 1000) {
    throw new RangeError(`the snapping rule's margin: whole thousandths, 0 to 1000, not ${margin}`);
  }
  const [above, below] = share;
  if (
    !Number.isInteger(above) ||
    !Number.isInteger(below) ||
    above < 0 ||
    below < 1 ||
    below > 1000 ||
    above > below
  ) {
    throw new RangeError(
      `the snapping rule's share: a fraction of whole numbers no more than 1, below from 1 to 1000, not ${shown(share)}`,
    );
  }
}

/** A submission's context, a sheet's, a workbook's or a task from paper's by its keys. */
function submissionOf(value: unknown, path: string): Submission {
  const fields = record(value, path);
  let parts:
    | Omit<SheetSubmission, "digest">
    | Omit<WorkbookSubmission, "digest">
    | Omit<PaperSubmission, "digest">;
  if (absent(fields.boxes)) {
    const groups = groupTableOf(fields.groups, `${path}.groups`);
    const crop = numbersOf(fields.crop, `${path}.crop`, groups);
    parts = absent(fields.tracing)
      ? { crop, groups }
      : { crop, groups, tracing: tracingFieldsOf(fields.tracing, `${path}.tracing`) };
  } else if (absent(fields.crop) && absent(fields.groups)) {
    parts = { boxes: rowsOf(fields.boxes, `${path}.boxes`) };
  } else {
    throw new TypeError(
      `${path}: a sheet's context, its crop and groups, or a workbook's, its boxes, not both`,
    );
  }
  const { digest } = fields;
  if (typeof digest !== "string" || !DIGEST.test(digest)) {
    throw new TypeError(
      `${path}.digest: what the submission was made of, 16 hex digits, not ${shown(digest)}`,
    );
  }
  return { ...parts, digest };
}

/** The groups of a submission: each label once, each stroke in one group. */
function groupTableOf(value: unknown, path: string): Group[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new TypeError(`${path}: the groups of the strokes sent, not ${shown(value)}`);
  }
  const labels = new Set<string>();
  const strokes = new Set<number>();
  return value.map((group: unknown, n) => {
    const fields = record(group, `${path}[${n}]`);
    const { label } = fields;
    if (typeof label !== "string" || label === "" || labels.has(label)) {
      throw new TypeError(`${path}[${n}].label: a label of its own, not ${shown(label)}`);
    }
    labels.add(label);
    return { label, ids: idsOf(fields.ids, `${path}[${n}].ids`, strokes, "group") };
  });
}

/** The rows of a workbook's table: each box once, by its place, each stroke in one box. */
function rowsOf(value: unknown, path: string): Filling[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new TypeError(`${path}: the filled boxes and their strokes, not ${shown(value)}`);
  }
  const places = new Set<string>();
  const strokes = new Set<number>();
  return value.map((row: unknown, n) => {
    const fields = record(row, `${path}[${n}]`);
    const { item, slot } = placeOf(fields, `${path}[${n}]`);
    if (places.has(`${item}.${slot}`)) {
      throw new TypeError(`${path}[${n}]: a box of its own, not ${item}.${slot} again`);
    }
    places.add(`${item}.${slot}`);
    return { item, slot, ids: idsOf(fields.ids, `${path}[${n}].ids`, strokes, "box") };
  });
}

/** The IDs of a group's or a box's strokes: whole, from 1, each in one of them alone. */
function idsOf(value: unknown, path: string, taken: Set<number>, of: string): number[] {
  if (!Array.isArray(value) || value.length === 0) {
    throw new TypeError(`${path}: the IDs of its strokes, not ${shown(value)}`);
  }
  for (const id of value) {
    if (!Number.isInteger(id) || id < 1 || taken.has(id)) {
      throw new TypeError(`${path}: a stroke's ID in one ${of} alone, not ${shown(id)}`);
    }
    taken.add(id);
  }
  return [...(value as number[])];
}

/** An answer cell's place: its item, and its place among the item's cells, from 1. */
function placeOf(fields: Record<string, unknown>, path: string): CellPlace {
  return {
    item: whole(fields.item, `${path}.item`, 1),
    slot: whole(fields.slot, `${path}.slot`, 1),
  };
}

/** The crop's numbers that place the marks, checked against each other and against the groups. */
function numbersOf(value: unknown, path: string, groups: readonly Group[]): CropNumbers {
  const crop = record(value, path);
  const drawn = whole(crop.drawn, `${path}.drawn`, 1, CROP.tallest);
  const width = whole(crop.width, `${path}.width`, CROP.side, CROP.edge);
  const height = whole(crop.height, `${path}.height`, CROP.side, CROP.edge);
  const margins = crop.margins;
  if (!Array.isArray(margins) || margins.length !== 2) {
    throw new TypeError(`${path}.margins: [top, left] in px, not ${shown(margins)}`);
  }
  const top = whole(margins[0], `${path}.margins[0]`, CROP.margin, height - CROP.margin);
  const left = whole(margins[1], `${path}.margins[1]`, CROP.margin, width - CROP.margin);
  const exact = record(crop.exact, `${path}.exact`);
  const median = whole(exact.median, `${path}.exact.median`, CROP.flat * 10, CROP.ceiling * 10);
  const points = record(exact.box, `${path}.exact.box`);
  const minX = whole(points.minX, `${path}.exact.box.minX`, 0, REACH.width * 10);
  const minY = whole(points.minY, `${path}.exact.box.minY`, 0, REACH.height * 10);
  const maxX = whole(points.maxX, `${path}.exact.box.maxX`, minX, REACH.width * 10);
  const maxY = whole(points.maxY, `${path}.exact.box.maxY`, minY, REACH.height * 10);
  const numbers = {
    drawn,
    width,
    height,
    margins: [top, left] as const,
    exact: { box: { minX, minY, maxX, maxY }, median },
  };
  const sheetBox = sheetBoxOf(numbers);
  const given = crop.sheetBox;
  if (
    !Array.isArray(given) ||
    given.length !== 4 ||
    !given.every(
      (v, i) => typeof v === "number" && Math.abs(v - (sheetBox[i] ?? 0)) <= SHEET_BOX_SLACK,
    )
  ) {
    throw new TypeError(
      `${path}.sheetBox: ${shown(sheetBox)}, where the crop's numbers put it, not ${shown(given)}`,
    );
  }
  const frames = crop.frames;
  if (!Array.isArray(frames) || frames.length !== groups.length) {
    throw new TypeError(`${path}.frames: a frame for each group, not ${shown(frames)}`);
  }
  return {
    ...numbers,
    sheetBox,
    frames: frames.map((frame: unknown, n) => {
      const fields = record(frame, `${path}.frames[${n}]`);
      const group = groups[n];
      if (group === undefined || fields.label !== group.label) {
        throw new TypeError(
          `${path}.frames[${n}].label: ${shown(group?.label)}, the group's, not ${shown(fields.label)}`,
        );
      }
      return { label: group.label, box: fractionsOf(fields.box, `${path}.frames[${n}].box`) };
    }),
  };
}

/**
 * A mark checked: a frame; on a sheet and on a task from paper a line marker too, at a box alone;
 * and on a task from paper, `paper`, a verdict, at a box alone and with whether the answer is right.
 * A workbook, `labels` null, takes frames alone.
 */
function markOf(
  value: unknown,
  path: string,
  labels: ReadonlySet<string> | null,
  paper: boolean,
): Mark {
  const mark = record(value, path);
  const kinds = paper
    ? '"frame", "line_marker" and "verdict" marks'
    : labels === null
      ? '"frame" marks'
      : '"frame" and "line_marker" marks';
  const drawn =
    mark.kind === "frame" ||
    (mark.kind === "line_marker" && labels !== null) ||
    (mark.kind === "verdict" && paper);
  if (!drawn) {
    const where = labels === null ? "the workbook" : "the sheet";
    throw new TypeError(`${path}.kind: ${where} draws ${kinds}, not ${shown(mark.kind)}`);
  }
  if (typeof mark.name !== "string" || mark.name.trim() === "") {
    throw new TypeError(
      `${path}.name: what a screen reader names the mark, not ${shown(mark.name)}`,
    );
  }
  const at = anchorOf(mark.at, `${path}.at`, labels);
  if (mark.kind === "frame") return { kind: "frame", at, name: mark.name };
  if (!("box" in at)) {
    const which = mark.kind === "verdict" ? "a verdict stands" : "a line marker stands";
    throw new TypeError(`${path}.at: ${which} at a box alone, not ${shown(mark.at)}`);
  }
  if (mark.kind === "line_marker") return { kind: "line_marker", at, name: mark.name };
  if (typeof mark.correct !== "boolean") {
    throw new TypeError(
      `${path}.correct: whether the answer is right, true or false, not ${shown(mark.correct)}`,
    );
  }
  return { kind: "verdict", at, correct: mark.correct, name: mark.name };
}

/** Where a mark is: on a sheet, `labels` its groups'; on a workbook, null, a cell alone. */
function anchorOf(value: unknown, path: string, labels: ReadonlySet<string> | null): Anchor {
  const at = record(value, path);
  const given = (["group", "cell", "box"] as const).filter((key) => at[key] !== undefined);
  if (given.length !== 1) {
    throw new TypeError(`${path}: one of a group, a cell and a box, not ${shown(value)}`);
  }
  if (labels === null && at.cell === undefined) {
    throw new TypeError(
      `${path}: a mark of a workbook stands on a cell alone, not ${shown(value)}`,
    );
  }
  if (at.group !== undefined) {
    if (typeof at.group !== "string" || !labels?.has(at.group)) {
      throw new TypeError(
        `${path}.group: a label of the submission's groups, not ${shown(at.group)}`,
      );
    }
    return { group: at.group };
  }
  if (at.cell !== undefined)
    return { cell: placeOf(record(at.cell, `${path}.cell`), `${path}.cell`) };
  return { box: fractionsOf(at.box, `${path}.box`) };
}

/** A box on a crop, valid: whole thousandths from 0 to 1000, min < max. */
function fractionsOf(value: unknown, path: string): [number, number, number, number] {
  if (
    Array.isArray(value) &&
    value.length === 4 &&
    value.every((n) => Number.isInteger(n) && n >= 0 && n <= 1000) &&
    value[0] < value[2] &&
    value[1] < value[3]
  ) {
    return [value[0], value[1], value[2], value[3]];
  }
  throw new TypeError(
    `${path}: [ymin, xmin, ymax, xmax] in whole thousandths, 0 to 1000, min < max, not ${shown(value)}`,
  );
}

function byNumber(a: number, b: number): number {
  return a - b;
}

/**
 * A text's bytes in UTF-8, its code units one by one — a lone surrogate too, as three bytes: the
 * labels are the consumer's to give. The DOM-free part has no TextEncoder.
 */
function utf8(text: string): Uint8Array {
  const bytes: number[] = [];
  for (let i = 0; i < text.length; i++) {
    const unit = text.charCodeAt(i);
    if (unit < 0x80) bytes.push(unit);
    else if (unit < 0x800) bytes.push(0xc0 | (unit >> 6), 0x80 | (unit & 0x3f));
    else bytes.push(0xe0 | (unit >> 12), 0x80 | ((unit >> 6) & 0x3f), 0x80 | (unit & 0x3f));
  }
  return Uint8Array.from(bytes);
}

/** A 32-bit checksum in eight hex digits. */
function hex(sum: number): string {
  return sum.toString(16).padStart(8, "0");
}
