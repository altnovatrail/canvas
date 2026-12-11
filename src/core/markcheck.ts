// The check `marks` of a lesson's step, judged on the device by spec's module format: the marks
// the reading gave against those the step expects, the words for the first wrong place that an
// entry of `wrong` matches, and where the rings go.

import type { ExpectedMarks } from "@altnovatrail/spec/formatv0/open";
import type { MarkName, Reading, ReadMark } from "./places.js";

/**
 * What a step's marks came to: right; or not yet, with the step's words, whether they are its
 * trap's, and the places to ring — each a place or a group, its IDs in the reading's order.
 */
export type Judgement =
  | { readonly right: true }
  | {
      readonly right: false;
      readonly text: string;
      readonly trap: boolean;
      readonly rings: readonly (readonly string[])[];
    };

/** A wrong place: the place or group, and the mark drawn on it, or "none" for one missing. */
interface Wrong {
  readonly at: readonly string[];
  readonly mark: MarkName | "none";
}

/** A place or group's key, its order no matter: a loop round a group is a group whatever its order. */
function keyOf(ids: readonly string[]): string {
  return ids.length === 1 ? (ids[0] as string) : `\u0000${[...ids].sort().join("\u0000")}`;
}

function idsOf(entry: { readonly place?: string; readonly group?: readonly string[] }): string[] {
  return entry.group !== undefined
    ? [...entry.group]
    : entry.place !== undefined
      ? [entry.place]
      : [];
}

/**
 * Judges a step's marks. Where the step expects one loop, the last loop drawn is the answer and the
 * loops before it count for nothing. A place named is wrong when it lacks its mark or holds
 * another; unless others are ignored, a place not named is wrong when it holds a mark. The first
 * entry of `wrong` that matches a wrong place — its place, or any place of a group, and its mark or
 * any — gives the words, else `otherwise`. A ring goes round each place or group that holds a
 * wrong mark, and none round one that only lacks its mark: the ring would show the answer. The
 * marks the program put, `program`, stand beside those read whatever the last loop: the program's
 * loop is no loop drawn, and the last loop drawn drops none of them.
 */
export function judgeMarks(
  check: ExpectedMarks,
  reading: Reading,
  program: readonly ReadMark[] = [],
): Judgement {
  const oneLoop = check.places.filter((entry) => entry.mark === "loop").length === 1;
  let got: readonly ReadMark[] = reading.marks;
  if (oneLoop) {
    const last = reading.lastLoop;
    got = [
      ...got.filter((mark) => mark.mark !== "loop"),
      ...(last === undefined ? [] : [{ ...last, mark: "loop" } as ReadMark]),
    ];
  }
  got = [...got, ...program];
  const held = new Map<string, MarkName[]>();
  const placesOf = new Map<string, readonly string[]>();
  for (const mark of got) {
    const ids = idsOf(mark);
    const key = keyOf(ids);
    held.set(key, [...(held.get(key) ?? []), mark.mark]);
    placesOf.set(key, ids);
  }
  const named = new Set<string>();
  const wrong: Wrong[] = [];
  for (const entry of check.places) {
    const ids = idsOf(entry);
    const key = keyOf(ids);
    named.add(key);
    const marks = held.get(key) ?? [];
    if (!marks.includes(entry.mark)) wrong.push({ at: placesOf.get(key) ?? ids, mark: "none" });
    for (const mark of marks) {
      if (mark !== entry.mark) wrong.push({ at: placesOf.get(key) ?? ids, mark });
    }
  }
  if (check.others !== "ignored") {
    for (const mark of got) {
      const ids = idsOf(mark);
      if (!named.has(keyOf(ids))) wrong.push({ at: ids, mark: mark.mark });
    }
  }
  if (wrong.length === 0) return Object.freeze({ right: true });
  const entry = (check.wrong ?? []).find((words) =>
    wrong.some(
      (place) =>
        place.at.includes(words.place) && (words.mark === undefined || words.mark === place.mark),
    ),
  );
  const rings = new Map<string, readonly string[]>();
  for (const place of wrong) {
    if (place.mark !== "none") rings.set(keyOf(place.at), Object.freeze([...place.at]));
  }
  return Object.freeze({
    right: false,
    text: entry?.text ?? check.otherwise,
    trap: entry?.trap === true,
    rings: Object.freeze([...rings.values()]),
  });
}

const MARKS: readonly unknown[] = ["loop", "cross_out", "mark", "bar", "tick", "cross"];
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
 * judging reads it: places, each one place or a group of two or more, with a mark; `others`;
 * `wrong`, each a place, a mark or "none", words and whether a trap; `tap`, the mark a tap puts;
 * `lays`, with a tap of a cross or ✓ alone — a ring laid would be one mark with a ring tapped —, one
 * or more parts each once with the mark the program lays on it; and
 * `otherwise`. Anything else is a TypeError.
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
    const { place, group, mark } = (entry ?? {}) as Record<string, unknown>;
    const one = place !== undefined && group === undefined && isPlace(place);
    const many =
      place === undefined &&
      Array.isArray(group) &&
      group.length >= 2 &&
      group.every(isPlace) &&
      new Set(group).size === group.length;
    if (!(one || many) || !MARKS.includes(mark))
      fail("each place one place or a group, with a mark");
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
