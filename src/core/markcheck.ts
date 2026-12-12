// The check `marks` of a lesson's step, judged on the device by spec's module format: the words
// the reading marked and the marks the program holds on the parts against those the step expects,
// the words for the first wrong place that an entry of `wrong` matches, and where the rings go.

import type { ExpectedMarks } from "@altnovatrail/spec/formatv0/open";

/** A mark on a place, by the module format's names. */
export type MarkName = "loop" | "cross_out" | "mark" | "tick" | "cross";

/** A mark the program holds on a part: one a tap put, or one laid. */
export interface PlaceMark {
  readonly place: string;
  readonly mark: MarkName;
}

/**
 * What a step's marks came to: right; or not yet, with the step's words, whether they are its
 * trap's, and the places to ring, each once.
 */
export type Judgement =
  | { readonly right: true }
  | {
      readonly right: false;
      readonly text: string;
      readonly trap: boolean;
      readonly rings: readonly string[];
    };

/** A wrong place: the place, and the mark on it, or "none" for one missing. */
interface Wrong {
  readonly at: string;
  readonly mark: MarkName | "none";
}

/**
 * Judges a step's marks: the words `marked`, each of which holds `mark`, and the marks the program
 * holds on the parts, `program`, put by taps or laid. A place named is wrong when it lacks its mark
 * or holds another; unless others are ignored, a place not named is wrong when it holds a mark. The
 * first entry of `wrong` that matches a wrong place — its place, and its mark or any — gives the
 * words, else `otherwise`. A ring goes round each place that holds a wrong mark, and none round one
 * that only lacks its mark: the ring would show the answer.
 */
export function judgeMarks(
  check: ExpectedMarks,
  marked: readonly string[],
  program: readonly PlaceMark[] = [],
): Judgement {
  const got: PlaceMark[] = [
    ...marked.map((place) => ({ place, mark: "mark" as const })),
    ...program,
  ];
  const held = new Map<string, MarkName[]>();
  for (const { place, mark } of got) held.set(place, [...(held.get(place) ?? []), mark]);
  const named = new Set<string>();
  const wrong: Wrong[] = [];
  for (const entry of check.places) {
    named.add(entry.place);
    const marks = held.get(entry.place) ?? [];
    if (!marks.includes(entry.mark)) wrong.push({ at: entry.place, mark: "none" });
    for (const mark of marks) if (mark !== entry.mark) wrong.push({ at: entry.place, mark });
  }
  if (check.others !== "ignored") {
    for (const { place, mark } of got) if (!named.has(place)) wrong.push({ at: place, mark });
  }
  if (wrong.length === 0) return Object.freeze({ right: true });
  const entry = (check.wrong ?? []).find((words) =>
    wrong.some(
      (place) =>
        place.at === words.place && (words.mark === undefined || words.mark === place.mark),
    ),
  );
  const rings = new Set(wrong.filter(({ mark }) => mark !== "none").map(({ at }) => at));
  return Object.freeze({
    right: false,
    text: entry?.text ?? check.otherwise,
    trap: entry?.trap === true,
    rings: Object.freeze([...rings]),
  });
}

const MARKS: readonly unknown[] = ["loop", "cross_out", "mark", "tick", "cross"];
/**
 * The taps of the format — a cross, a ring, or ✓ that a second tap turns to ✗ — and the marks the
 * program lays once a step is right.
 */
const TAPPED: readonly unknown[] = ["cross_out", "loop", "tick"];
const LAID: readonly unknown[] = ["loop"];
export const PLACE_ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/;
const isPlace = (value: unknown): value is string =>
  typeof value === "string" && PLACE_ID.test(value);
const isText = (value: unknown): value is string => typeof value === "string" && value !== "";

/**
 * A step's check marks that a consumer gives, checked by the module format's schema as far as the
 * judging reads it: places, each a place with a mark; `others`; `wrong`, each a place, a mark or
 * "none", words and whether a trap; `tap`, the mark a tap puts; `lays`, with a tap of a cross or ✓
 * alone — a ring laid would be one mark with a ring tapped —, one or more parts each once with the
 * mark the program lays on it; and `otherwise`. Anything else is a TypeError.
 */
export function marksCheckOf(value: unknown): ExpectedMarks {
  const fail = (what: string): never => {
    throw new TypeError(`checkMarks: a step's check marks, ${what}`);
  };
  if (typeof value !== "object" || value === null || Array.isArray(value)) fail("an object");
  const check = value as Record<string, unknown>;
  const { places, others, wrong, tap, lays, otherwise } = check;
  if (!Array.isArray(places) || places.length === 0) fail("its places a list of one or more");
  for (const entry of places as unknown[]) {
    const { place, mark } = (entry ?? {}) as Record<string, unknown>;
    if (!isPlace(place) || !MARKS.includes(mark)) fail("each place a place with a mark");
  }
  if (others !== undefined && others !== "wrong" && others !== "ignored") {
    fail('its others "wrong" or "ignored"');
  }
  if (wrong !== undefined) {
    if (!Array.isArray(wrong)) fail("its wrong a list");
    for (const entry of wrong as unknown[]) {
      const { place, mark, text, trap } = (entry ?? {}) as Record<string, unknown>;
      if (
        !isPlace(place) ||
        !(mark === undefined || mark === "none" || MARKS.includes(mark)) ||
        !isText(text) ||
        !(trap === undefined || typeof trap === "boolean")
      ) {
        fail("each wrong a place, a mark or none, its words and whether a trap");
      }
    }
  }
  if (tap !== undefined && !TAPPED.includes(tap)) fail('its tap "cross_out", "loop" or "tick"');
  if (lays !== undefined) {
    if (tap === undefined || tap === "loop" || !Array.isArray(lays) || lays.length === 0) {
      fail("its lays a list of one or more, with a tap of cross_out or tick");
    }
    const laid = new Set<unknown>();
    for (const entry of lays as unknown[]) {
      const { place, mark } = (entry ?? {}) as Record<string, unknown>;
      if (!isPlace(place) || laid.has(place) || !LAID.includes(mark)) {
        fail("each laid mark a part, once, with a loop");
      }
      laid.add(place);
    }
  }
  if (!isText(otherwise)) fail("its otherwise words");
  return check as unknown as ExpectedMarks;
}
