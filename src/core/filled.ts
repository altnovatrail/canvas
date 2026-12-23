import type { Filled } from "@altnovatrail/spec/canvas";

/**
 * Which answer slots the learner's strokes fill, per item, per slot, in the task's order: a sheet's
 * one answer anywhere on it, whether the sheet holds a stroke. spec's type.
 */
export type { Filled };

/** A sheet's one answer slot, filled and not: the same frozen arrays for every sheet. */
const STROKED: Filled = Object.freeze([Object.freeze([true])]);
const BLANK: Filled = Object.freeze([Object.freeze([false])]);

/** What a sheet's one answer slot anywhere on it is filled with: a stroke on the sheet, or none. */
export function sheetFilledOf(stroked: boolean): Filled {
  return stroked ? STROKED : BLANK;
}
