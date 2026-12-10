// The reading of marks: a learner's strokes on the tracing paper of a lesson's step, read as marks
// on its places — the words of the step's statement and the widget's parts —, by the rules of
// spec's module format and its vectors, format/vectors/marks/. A widget reads no mark.
//
// Only + − × ÷ and comparisons, with no root and no trigonometry, so that every engine's IEEE 754
// doubles give the same marks: a distance is compared by its square.

/** A point in the paper's units: [x, y], from its left and top edges. */
export type PlacePoint = readonly [x: number, y: number];

/** A rectangle in the paper's units, from its top left corner. */
export interface PlaceBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/**
 * How a place is read: a word of the step's statement; a cell, a part the step expects ✓ or ✗ on;
 * a gap, a part it expects a bar in. Absent, a part read as any part.
 */
export type PlaceRole = "word" | "cell" | "gap";

/**
 * A place as the reading takes it: its ID, its role, its box and, of a part whose widget reports
 * one, its outline, polygons within the box that it is read against in place of the box.
 */
export interface Place {
  readonly id: string;
  readonly as?: PlaceRole;
  readonly box: PlaceBox;
  readonly outline?: readonly (readonly PlacePoint[])[];
}

/** A learner's mark, by the module format's names. */
export type MarkName = "loop" | "cross_out" | "mark" | "bar" | "tick" | "cross";

/** What a loop circles: one place, or a group of places, in the order of the places. */
export type Circled = { readonly place: string } | { readonly group: readonly string[] };

/** A mark the reading gives: on one place, or a loop round a group of places. */
export type ReadMark =
  | { readonly place: string; readonly mark: MarkName }
  | { readonly group: readonly string[]; readonly mark: "loop" };

/** What the reading gives: each mark once, and what the last loop drawn circles, if any. */
export interface Reading {
  readonly marks: readonly ReadMark[];
  readonly lastLoop: Circled | undefined;
}

/**
 * The thresholds of the reading, as the format gives them. The vectors stand clear of each by 1
 * percent either way, which the tests hold.
 */
export const THRESHOLDS = Object.freeze({
  /** How far round a place a point still lies on it, in the paper's units. */
  slack: 6,
  /** The least share of a stroke's points on a place that puts the stroke on it. */
  on: 0.5,
  /** A loop's span is above it. */
  loopSpan: 10,
  /** A loop's last point lies nearer than this share of its span to one of its first third. */
  loopEnds: 0.45,
  /** A loop's polygon encloses at least this share of its box. */
  loopFill: 0.3,
  /** A loop's box covers at least this share of the frame of a place it circles. */
  loopCover: 0.55,
  /** A loop's box is at most this many times the areas of the places it circles together. */
  loopArea: 5,
  /** A stroke on a word shares across with its frame at least this share of the narrower of the two. */
  wordCover: 0.35,
  /** A stroke on a word has its box's middle no higher than this share of the word's height over it. */
  above: 0.7,
  /** A stroke on a word has its box's middle no lower than this share of the word's height under it. */
  beneath: 0.9,
  /** Two strokes in a cell are ✓ when an end of one lies nearer than this share of the larger span to an end of the other. */
  joined: 0.25,
});

export type Thresholds = { readonly [name in keyof typeof THRESHOLDS]: number };

/**
 * A stroke on more words than this marks none of them: it sweeps the statement rather than marks a
 * word. A count, not a measure, so it stands outside the thresholds a vector is read near.
 */
export const MOST_WORDS = 3;

interface Frame {
  readonly left: number;
  readonly top: number;
  readonly right: number;
  readonly bottom: number;
  readonly width: number;
  readonly height: number;
}

interface ReadPlace {
  readonly id: string;
  readonly as: PlaceRole | undefined;
  readonly frame: Frame;
  readonly middle: PlacePoint;
  readonly area: number;
  readonly outlined: boolean;
  readonly holds: (point: PlacePoint) => boolean;
}

interface ReadStroke {
  readonly points: readonly PlacePoint[];
  readonly box: Frame;
  readonly span: number;
  readonly loop: boolean;
}

function frameOf(points: readonly PlacePoint[]): Frame {
  let left = Number.POSITIVE_INFINITY;
  let top = Number.POSITIVE_INFINITY;
  let right = Number.NEGATIVE_INFINITY;
  let bottom = Number.NEGATIVE_INFINITY;
  for (const [x, y] of points) {
    if (x < left) left = x;
    if (x > right) right = x;
    if (y < top) top = y;
    if (y > bottom) bottom = y;
  }
  return { left, top, right, bottom, width: right - left, height: bottom - top };
}

/** The signed area of a polygon, its last point joined to its first, by the shoelace formula. */
export function signedArea(points: readonly PlacePoint[]): number {
  let twice = 0;
  for (let i = 0; i < points.length; i++) {
    const [x1, y1] = points[i] as PlacePoint;
    const [x2, y2] = points[(i + 1) % points.length] as PlacePoint;
    twice += x1 * y2 - x2 * y1;
  }
  return twice / 2;
}

/**
 * Whether a point lies within a polygon: a ray from it to the right crosses its sides an odd number
 * of times, a side crossed when one end is above the point and the other is not, so that a ray
 * through a corner or along a side counts the same in every implementation.
 */
export function within([px, py]: PlacePoint, polygon: readonly PlacePoint[]): boolean {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const [xi, yi] = polygon[i] as PlacePoint;
    const [xj, yj] = polygon[j] as PlacePoint;
    if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** The square of the distance from a point to the segment from `a` to `b`. */
export function squaredToSegment(
  [px, py]: PlacePoint,
  [ax, ay]: PlacePoint,
  [bx, by]: PlacePoint,
): number {
  const dx = bx - ax;
  const dy = by - ay;
  const length = dx * dx + dy * dy;
  let t = length === 0 ? 0 : ((px - ax) * dx + (py - ay) * dy) / length;
  if (t < 0) t = 0;
  if (t > 1) t = 1;
  const x = ax + t * dx - px;
  const y = ay + t * dy - py;
  return x * x + y * y;
}

function squared([ax, ay]: PlacePoint, [bx, by]: PlacePoint): number {
  return (ax - bx) * (ax - bx) + (ay - by) * (ay - by);
}

/**
 * A place as the reader takes it. A part with an outline is read against its polygons: its frame
 * their box, its middle their centroid, each polygon's weighted by its area, and a point on it one
 * within a polygon or within the slack of one of its sides.
 */
function placeOf(place: Place, { slack }: Thresholds): ReadPlace {
  const { id, as, outline } = place;
  if (outline === undefined || outline.length === 0) {
    const { x, y, width, height } = place.box;
    return {
      id,
      as,
      frame: { left: x, top: y, right: x + width, bottom: y + height, width, height },
      middle: [x + width / 2, y + height / 2],
      area: width * height,
      outlined: false,
      holds: ([px, py]) =>
        px >= x - slack && px <= x + width + slack && py >= y - slack && py <= y + height + slack,
    };
  }
  let area = 0;
  let sx = 0;
  let sy = 0;
  for (const polygon of outline) {
    const signed = signedArea(polygon);
    let cx = 0;
    let cy = 0;
    for (let i = 0; i < polygon.length; i++) {
      const [x1, y1] = polygon[i] as PlacePoint;
      const [x2, y2] = polygon[(i + 1) % polygon.length] as PlacePoint;
      const cross = x1 * y2 - x2 * y1;
      cx += (x1 + x2) * cross;
      cy += (y1 + y2) * cross;
    }
    // A polygon's centroid is (cx, cy) ÷ (6 × its signed area); weighted by its area, the sign drops.
    // Its area is above 0: the host takes no part with a polygon of none.
    const weight = Math.abs(signed);
    area += weight;
    sx += (cx / (6 * signed)) * weight;
    sy += (cy / (6 * signed)) * weight;
  }
  const near = slack * slack;
  return {
    id,
    as,
    frame: frameOf(outline.flat()),
    middle: [sx / area, sy / area],
    area,
    outlined: true,
    holds: (point) =>
      outline.some(
        (polygon) =>
          within(point, polygon) ||
          polygon.some(
            (corner, i) =>
              squaredToSegment(point, corner, polygon[(i + 1) % polygon.length] as PlacePoint) <=
              near,
          ),
      ),
  };
}

/**
 * A stroke as the reader takes it: a loop when its span is above `loopSpan`, its last point nearer
 * than `loopEnds` of its span to one of its first ⌈n ÷ 3⌉ points, and its polygon enclosing at
 * least `loopFill` of its box — so a scribble down and back up, which ends near its start but
 * encloses almost nothing, is open.
 */
function strokeOf(points: readonly PlacePoint[], t: Thresholds): ReadStroke {
  const box = frameOf(points);
  const span = Math.max(box.width, box.height);
  const end = points[points.length - 1] as PlacePoint;
  const reach = t.loopEnds * span;
  const loop =
    span > t.loopSpan &&
    points.slice(0, Math.ceil(points.length / 3)).some((p) => squared(p, end) < reach * reach) &&
    Math.abs(signedArea(points)) >= t.loopFill * box.width * box.height;
  return { points, box, span, loop };
}

const isCell = (place: ReadPlace): boolean => place.as === "cell";
const isGap = (place: ReadPlace): boolean => place.as === "gap";
const isWord = (place: ReadPlace): boolean => place.as === "word";
const isPart = (place: ReadPlace): boolean => place.as === undefined;

function shareOn(stroke: ReadStroke, place: ReadPlace): number {
  let on = 0;
  for (const point of stroke.points) if (place.holds(point)) on++;
  return on / stroke.points.length;
}

/**
 * Whether place `inner` lies within place `outer`: neither is read against an outline, whose
 * polygons may lie apart though one's box holds the other's, and its frame has no side outside the
 * other's, the two frames not the same.
 */
function lies(inner: ReadPlace, outer: ReadPlace): boolean {
  if (inner.outlined || outer.outlined) return false;
  const a = inner.frame;
  const b = outer.frame;
  return (
    a.left >= b.left &&
    a.right <= b.right &&
    a.top >= b.top &&
    a.bottom <= b.bottom &&
    (a.left !== b.left || a.right !== b.right || a.top !== b.top || a.bottom !== b.bottom)
  );
}

/** The places that no other of them lies within: of nested places, the innermost. */
const innermost = (places: readonly ReadPlace[]): ReadPlace[] =>
  places.filter((outer) => !places.some((inner) => lies(inner, outer)));

/** The places that lie within no other of them: of nested places, the outermost. */
const outermost = (places: readonly ReadPlace[]): ReadPlace[] =>
  places.filter((inner) => !places.some((outer) => lies(inner, outer)));

/**
 * Of the places that pass and hold at least `on` of the stroke, the innermost, so that a stroke on
 * a card is the card's, not its group's, though it runs past the card's edge; of those, the one
 * that holds the largest share, and of those with the same share, the first in the places' order.
 */
function placeUnder(
  stroke: ReadStroke,
  places: readonly ReadPlace[],
  passes: (place: ReadPlace) => boolean,
  { on }: Thresholds,
): ReadPlace | undefined {
  const shares = new Map<ReadPlace, number>();
  for (const place of places) {
    if (!passes(place)) continue;
    const share = shareOn(stroke, place);
    if (share >= on) shares.set(place, share);
  }
  let best: ReadPlace | undefined;
  let most = 0;
  for (const place of innermost([...shares.keys()])) {
    const share = shares.get(place) ?? 0;
    if (share > most) {
      best = place;
      most = share;
    }
  }
  return best;
}

const across = (a: Frame, b: Frame): number =>
  Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
const down = (a: Frame, b: Frame): number =>
  Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));

/**
 * The parts a loop circles: each whose middle lies within its polygon and whose frame its
 * box covers at least `loopCover` of, but one that lies within another it holds, so that a loop
 * round a group of cards circles the group; when its box is at most `loopArea` times their areas
 * together.
 */
function circled(stroke: ReadStroke, places: readonly ReadPlace[], t: Thresholds): ReadPlace[] {
  const all = places.filter(
    (place) =>
      isPart(place) &&
      within(place.middle, stroke.points) &&
      across(stroke.box, place.frame) * down(stroke.box, place.frame) >=
        t.loopCover * place.frame.width * place.frame.height,
  );
  const held = outermost(all);
  const areas = held.reduce((sum, place) => sum + place.area, 0);
  return held.length > 0 && stroke.box.width * stroke.box.height <= t.loopArea * areas ? held : [];
}

/**
 * The words a stroke of any shape, open or a loop, lies on — under a word, over it, round it or
 * across it: each whose frame its box shares some width across with, and at least `wordCover` of
 * the narrower of the two, its box's middle from `above` of the word's height over the word to
 * `beneath` of it under the word. None for a speck, a stroke whose span is not above `loopSpan`.
 * Of a statement on two lines, the line nearest the stroke alone — the word whose middle is nearest
 * its box's, and each whose height takes that word's middle in —: lines touch, and a line under a
 * word lies over the word beneath it too.
 */
function onWords(stroke: ReadStroke, places: readonly ReadPlace[], t: Thresholds): ReadPlace[] {
  if (!(stroke.span > t.loopSpan)) return [];
  const middle = (stroke.box.top + stroke.box.bottom) / 2;
  const on = places.filter((place) => {
    if (!isWord(place)) return false;
    const shared = across(stroke.box, place.frame);
    return (
      shared > 0 &&
      shared >= t.wordCover * Math.min(stroke.box.width, place.frame.width) &&
      middle >= place.frame.top - t.above * place.frame.height &&
      middle <= place.frame.bottom + t.beneath * place.frame.height
    );
  });
  const half = (place: ReadPlace): number => (place.frame.top + place.frame.bottom) / 2;
  const nearest = on.reduce<ReadPlace | undefined>(
    (best, place) =>
      best === undefined || Math.abs(half(place) - middle) < Math.abs(half(best) - middle)
        ? place
        : best,
    undefined,
  );
  if (nearest === undefined) return on;
  const line = half(nearest);
  return on.filter((place) => place.frame.top <= line && line <= place.frame.bottom);
}

/**
 * Whether the rule of a word takes a stroke among these places — it lies on a word, on however
 * many —, as `readMarks` reads it where the stroke is in no cell. It judges nothing: the element
 * asks it of the words alone, to take the strokes on a statement off as a step moves on.
 */
export function onStatement(
  places: readonly Place[],
  points: readonly PlacePoint[],
  thresholds: Thresholds = THRESHOLDS,
): boolean {
  if (points.length === 0) return false;
  const read = places.map((place) => placeOf(place, thresholds));
  return onWords(strokeOf(points, thresholds), read, thresholds).length > 0;
}

/**
 * The mark of a cell's strokes: one is ✓; two whose ends meet, as a child draws ✓ in two, are ✓;
 * any other two, or more, are ✗.
 */
function cellMark(strokes: readonly ReadStroke[], { joined }: Thresholds): "tick" | "cross" {
  if (strokes.length === 1) return "tick";
  const [a, b] = strokes;
  if (strokes.length !== 2 || a === undefined || b === undefined) return "cross";
  const reach = joined * Math.max(a.span, b.span);
  const ends = (s: ReadStroke): PlacePoint[] => [
    s.points[0] as PlacePoint,
    s.points[s.points.length - 1] as PlacePoint,
  ];
  return ends(a).some((end) => ends(b).some((other) => squared(end, other) < reach * reach))
    ? "tick"
    : "cross";
}

/**
 * The marks the strokes make on the places, stroke by stroke in the order drawn, the first rule
 * that applies reading each: in a cell, on a word, a loop, in a gap, crossing out. A stroke with
 * no points reads nothing. Each mark comes once, a group's places in the places' order.
 */
export function readMarks(
  places: readonly Place[],
  strokes: readonly (readonly PlacePoint[])[],
  thresholds: Thresholds = THRESHOLDS,
): Reading {
  const read = places.map((place) => placeOf(place, thresholds));
  const marks = new Map<string, ReadMark>();
  const mark = (entry: ReadMark): void => {
    const key =
      "group" in entry ? `g:${entry.group.join("\u0000")}` : `${entry.mark}:${entry.place}`;
    if (!marks.has(key)) marks.set(key, entry);
  };
  const inCells = new Map<string, ReadStroke[]>();
  let lastLoop: Circled | undefined;
  for (const points of strokes) {
    if (points.length === 0) continue;
    const stroke = strokeOf(points, thresholds);
    const cell = placeUnder(stroke, read, isCell, thresholds);
    if (cell !== undefined) {
      inCells.set(cell.id, [...(inCells.get(cell.id) ?? []), stroke]);
      continue;
    }
    // Any stroke on a word marks it, before the loop and crossing out, so that a ring round a word
    // or a wave over it is its mark; one on more than MOST_WORDS words marks none and reads nothing.
    const words = onWords(stroke, read, thresholds);
    if (words.length > 0) {
      if (words.length <= MOST_WORDS) {
        for (const word of words) mark(Object.freeze({ place: word.id, mark: "mark" }));
      }
      continue;
    }
    if (stroke.loop) {
      const ring = circled(stroke, read, thresholds);
      const [one] = ring;
      if (one !== undefined) {
        lastLoop =
          ring.length === 1
            ? Object.freeze({ place: one.id })
            : Object.freeze({ group: Object.freeze(ring.map((place) => place.id)) });
        mark(Object.freeze({ ...lastLoop, mark: "loop" }) as ReadMark);
      }
      continue;
    }
    const gap = placeUnder(stroke, read, isGap, thresholds);
    if (gap !== undefined) {
      mark(Object.freeze({ place: gap.id, mark: "bar" }));
      continue;
    }
    const crossed = placeUnder(stroke, read, isPart, thresholds);
    if (crossed !== undefined) mark(Object.freeze({ place: crossed.id, mark: "cross_out" }));
  }
  for (const [id, inCell] of inCells) {
    mark(Object.freeze({ place: id, mark: cellMark(inCell, thresholds) }));
  }
  return Object.freeze({ marks: Object.freeze([...marks.values()]), lastLoop });
}
