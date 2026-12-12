// spec's vectors of the reading of marks, format/vectors/marks/, which the npm package
// @altnovatrail/spec carries as JSON, held against the reader: the node tests read them from the
// package's folder, the element's tests in each engine by Vite's glob.

import { expect } from "vitest";
import { type PlacePoint, readMarks, THRESHOLDS, type Thresholds, type Word } from "./places.js";

/** A vector as the package gives it. */
export interface MarkVector {
  readonly words: readonly Word[];
  readonly strokes: readonly (readonly PlacePoint[])[];
  readonly marked: readonly string[];
}

/** Holds the reading of a vector, with the thresholds given, to the words it marks, in any order. */
export function holdsVector(vector: MarkVector, thresholds: Thresholds = THRESHOLDS): void {
  const read = readMarks(vector.words, vector.strokes, thresholds);
  const byCodeUnits = (a: string, b: string): number => (a < b ? -1 : Number(a > b));
  expect([...read].sort(byCodeUnits)).toEqual([...vector.marked].sort(byCodeUnits));
}

/** Each threshold 1 percent higher and lower, one at a time: the vectors stand clear of each. */
export function* nearThresholds(): Generator<readonly [string, Thresholds]> {
  for (const name of Object.keys(THRESHOLDS) as (keyof typeof THRESHOLDS)[]) {
    for (const by of [1.01, 0.99]) {
      yield [`${name} × ${by}`, { ...THRESHOLDS, [name]: THRESHOLDS[name] * by }];
    }
  }
}
