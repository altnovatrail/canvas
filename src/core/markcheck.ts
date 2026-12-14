// The check `marks` of a lesson's step, judged on the device by spec's module format: the marks that
// earlier steps of its stage left and the step's own — the words the reading marked and the marks
// the program holds on the parts — against those the step expects, the words for the first wrong
// place that an entry of `wrong` matches, where the rings go, and the marks the program lays.

import type { ExpectedMarks } from "@altnovatrail/spec/formatv0/open";

/** A mark on a place, by the module format's names. */
export type MarkName = "loop" | "cross_out" | "mark" | "tick" | "cross" | "bar" | "hop";

/** A mark on a place: a word marked, a mark a tap put, or one laid. */
export interface PlaceMark {
  readonly place: string;
  readonly mark: MarkName;
}

/**
 * What a step's marks came to, as the format's vectors of checks give it: empty, with no mark of
 * the step's own; right, with the marks the program lays; or not yet, with the step's words,
 * whether they are its trap's, and the places to ring, each once.
 */
export type Judgement =
  | { readonly verdict: "empty" }
  | { readonly verdict: "right"; readonly laid: readonly PlaceMark[] }
  | {
      readonly verdict: "not_yet";
      readonly text: string;
      readonly trap: boolean;
      readonly rings: readonly string[];
    };

/**
 * Whether an entry of `wrong` matches a wrong place that holds `held`: an entry with no mark
 * matches any, "none" a mark expected and missing.
 */
function matches(entry: { readonly mark?: string }, held: MarkName | undefined): boolean {
  if (entry.mark === undefined) return true;
  if (entry.mark === "none") return held === undefined;
  return held === entry.mark;
}

/**
 * The places of a check that hold a wrong mark or lack their mark. A single choice takes a ring on
 * any part on which `places` expects a loop as right, and an option left unringed as no mistake;
 * a ring on another part of `tap_on` is wrong, whatever `others` says.
 */
function wrongPlacesOf(check: ExpectedMarks, held: ReadonlyMap<string, MarkName>): Set<string> {
  const expected = new Map(check.places.map(({ place, mark }) => [place, mark]));
  const tapOn = new Set(check.tap_on ?? []);
  const one = check.pick === "one";
  const options = new Set(
    one
      ? check.places
          .filter(({ place, mark }) => tapOn.has(place) && mark === "loop")
          .map(({ place }) => place)
      : [],
  );
  const wrong = new Set<string>();
  for (const [place, mark] of expected) {
    if (!options.has(place) && held.get(place) !== mark) wrong.add(place);
  }
  if (one) {
    for (const place of held.keys()) if (tapOn.has(place) && !options.has(place)) wrong.add(place);
    // No ring on an option: each lacks its mark, and none is ringed for it.
    if (![...options].some((place) => held.get(place) === "loop")) {
      for (const place of options) wrong.add(place);
    }
  }
  if (check.others !== "ignored") {
    for (const place of held.keys()) if (!expected.has(place)) wrong.add(place);
  }
  return wrong;
}

/**
 * Judges a step's marks: `stayed`, those earlier steps of its stage left on the places, and `own`,
 * the step's own — the words the strokes mark, each "mark", and the marks its tap put —, a place
 * once among the two. "empty" while it has no mark of its own, whatever stayed; else a place named
 * is wrong when it lacks its mark or holds another, and, unless others are ignored, a place not
 * named when it holds one; a single choice is right with its ring on any option. "right" gives the
 * marks of `lays` on parts that hold none; "not_yet" the words of the first entry of `wrong` that
 * matches a wrong place, else `otherwise`, and a ring round each wrong place that holds a mark —
 * none round one that only lacks its mark, as the ring would show the answer.
 */
export function judgeMarks(
  check: ExpectedMarks,
  stayed: readonly PlaceMark[],
  own: readonly PlaceMark[],
): Judgement {
  if (own.length === 0) return Object.freeze({ verdict: "empty" });
  const held = new Map<string, MarkName>(
    [...stayed, ...own].map(({ place, mark }) => [place, mark]),
  );
  const wrong = wrongPlacesOf(check, held);
  if (wrong.size === 0) {
    const laid = (check.lays ?? [])
      .filter(({ place }) => !held.has(place))
      .map(({ place, mark }) => Object.freeze({ place, mark: mark as MarkName }));
    return Object.freeze({ verdict: "right", laid: Object.freeze(laid) });
  }
  const entry = (check.wrong ?? []).find(
    (words) => wrong.has(words.place) && matches(words, held.get(words.place)),
  );
  return Object.freeze({
    verdict: "not_yet",
    text: entry?.text ?? check.otherwise,
    trap: entry?.trap === true,
    rings: Object.freeze([...wrong].filter((place) => held.has(place))),
  });
}

const MARKS: readonly unknown[] = ["loop", "cross_out", "mark", "tick", "cross", "bar", "hop"];
/**
 * The taps of the format — a cross, a ring, ✓ that a second tap turns to ✗, a bar or a hop in a
 * gap — and the marks the program lays once a step is right.
 */
const TAPPED: readonly unknown[] = ["cross_out", "loop", "tick", "bar", "hop"];
const LAID: readonly unknown[] = ["loop"];
export const PLACE_ID = /^[A-Za-z0-9][A-Za-z0-9_.:-]{0,63}$/;
const isPlace = (value: unknown): value is string =>
  typeof value === "string" && PLACE_ID.test(value);
const isText = (value: unknown): value is string => typeof value === "string" && value !== "";

/**
 * A step's check marks that a consumer gives, checked by the module format's schema as far as the
 * judging reads it: places, each a place with a mark; `others`; `wrong`, each a place, a mark or
 * "none", words and whether a trap; `tap`, the mark a tap puts; `tap_on`, with `tap` alone, the
 * parts it takes, each once; `pick`, "one", with a tap of a loop alone; `joined`, a boolean, true
 * with a tap of a loop and no `pick` alone; `lays`, with a tap of a cross or ✓ alone — a ring laid
 * would be one mark with a ring tapped —, one or more parts each once with the mark the program
 * lays on it; and `otherwise`. Anything else is a TypeError.
 */
export function marksCheckOf(value: unknown): ExpectedMarks {
  const fail = (what: string): never => {
    throw new TypeError(`checkMarks: a step's check marks, ${what}`);
  };
  if (typeof value !== "object" || value === null || Array.isArray(value)) fail("an object");
  const check = value as Record<string, unknown>;
  const { places, others, wrong, tap, tap_on, pick, joined, lays, otherwise } = check;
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
  if (tap !== undefined && !TAPPED.includes(tap)) {
    fail('its tap "cross_out", "loop", "tick", "bar" or "hop"');
  }
  if (tap_on !== undefined) {
    const parts = Array.isArray(tap_on) ? (tap_on as unknown[]) : [];
    if (
      tap === undefined ||
      parts.length === 0 ||
      !parts.every(isPlace) ||
      new Set(parts).size !== parts.length
    ) {
      fail("its tap_on a list of one part or more, each once, with a tap");
    }
  }
  if (pick !== undefined && (pick !== "one" || tap !== "loop" || tap_on === undefined)) {
    fail('its pick "one", with a tap of a loop on the parts of its tap_on');
  }
  if (
    joined !== undefined &&
    (typeof joined !== "boolean" || (joined && (tap !== "loop" || pick !== undefined)))
  ) {
    fail("its joined a boolean, true with a tap of a loop and no pick");
  }
  if (lays !== undefined) {
    if ((tap !== "cross_out" && tap !== "tick") || !Array.isArray(lays) || lays.length === 0) {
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
