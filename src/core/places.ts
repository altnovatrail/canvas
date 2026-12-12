// The reading of marks: a learner's strokes on the tracing paper of a lesson's step, read against
// the words of the step's statement, by the rules of spec's module format and its vectors,
// format/vectors/marks/. No stroke on a part of a widget is read: a part takes its marks by taps.
//
// Only + − × ÷ and comparisons, so that every engine's IEEE 754 doubles mark the same words.

/** A point in the paper's units: [x, y], from its left and top edges. */
export type PlacePoint = readonly [x: number, y: number];

/** A rectangle in the paper's units, from its top left corner. */
export interface PlaceBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A word of the step's statement as the reading takes it: its ID and its box. */
export interface Word {
  readonly id: string;
  readonly box: PlaceBox;
}

/**
 * The thresholds of the reading, as the format gives them. The vectors stand clear of each by 1
 * percent either way, which the tests hold.
 */
export const THRESHOLDS = Object.freeze({
  /** A stroke whose span is not above it is a speck, and lies on no word. */
  speck: 10,
  /** A stroke on a word shares across with its frame at least this share of the narrower of the two. */
  wordCover: 0.35,
  /** A stroke on a word has its box's middle no higher than this share of the word's height over it. */
  above: 0.7,
  /** A stroke on a word has its box's middle no lower than this share of the word's height under it. */
  beneath: 0.9,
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

interface ReadWord {
  readonly id: string;
  readonly frame: Frame;
}

function boxOf(points: readonly PlacePoint[]): Frame {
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

const readOf = ({ id, box: { x, y, width, height } }: Word): ReadWord => ({
  id,
  frame: { left: x, top: y, right: x + width, bottom: y + height, width, height },
});

/**
 * The words a stroke of any shape lies on — under a word, over it, round it or across it —: each
 * whose frame its box shares some width across with, and at least `wordCover` of the narrower of
 * the two, its box's middle from `above` of the word's height over the word to `beneath` of it
 * under the word. None for a speck, or a stroke with no points. Of a statement on two lines, the
 * line nearest the stroke alone — the word whose middle is nearest its box's, and each whose height
 * takes that word's middle in —: lines touch, and a line under a word lies over the word beneath
 * it too.
 */
function onWords(
  points: readonly PlacePoint[],
  words: readonly ReadWord[],
  t: Thresholds,
): ReadWord[] {
  const box = boxOf(points);
  if (!(Math.max(box.width, box.height) > t.speck)) return [];
  const middle = (box.top + box.bottom) / 2;
  const on = words.filter(({ frame }) => {
    const across = Math.max(0, Math.min(box.right, frame.right) - Math.max(box.left, frame.left));
    return (
      across > 0 &&
      across >= t.wordCover * Math.min(box.width, frame.width) &&
      middle >= frame.top - t.above * frame.height &&
      middle <= frame.bottom + t.beneath * frame.height
    );
  });
  if (on.length < 2) return on;
  const half = ({ frame }: ReadWord): number => (frame.top + frame.bottom) / 2;
  const distances = on.map((word) => Math.abs(half(word) - middle));
  const nearest = on[distances.indexOf(Math.min(...distances))] as ReadWord;
  const line = half(nearest);
  return on.filter(({ frame }) => frame.top <= line && line <= frame.bottom);
}

/**
 * Whether a stroke lies on the statement — on a word, on however many —, as `readMarks` takes it.
 * It judges nothing: the element asks it to take the strokes on a statement off as a step moves on.
 */
export function onStatement(
  words: readonly Word[],
  points: readonly PlacePoint[],
  thresholds: Thresholds = THRESHOLDS,
): boolean {
  return onWords(points, words.map(readOf), thresholds).length > 0;
}

/**
 * The words that the strokes, each its points in the order drawn, mark: their IDs, each once, in
 * the order first marked. A stroke on more than `MOST_WORDS` words marks none.
 */
export function readMarks(
  words: readonly Word[],
  strokes: readonly (readonly PlacePoint[])[],
  thresholds: Thresholds = THRESHOLDS,
): readonly string[] {
  const read = words.map(readOf);
  const marked = new Set<string>();
  for (const points of strokes) {
    const on = onWords(points, read, thresholds);
    if (on.length <= MOST_WORDS) for (const { id } of on) marked.add(id);
  }
  return Object.freeze([...marked]);
}
