// spec's vectors of the reading of marks, format/vectors/marks/, which the npm package
// @altnovatrail/spec carries as JSON, held against the reader: the node tests read them from the
// package's folder, the element's tests in each engine by Vite's glob.

import { expect } from "vitest";
import {
  type Circled,
  type Place,
  type PlacePoint,
  type ReadMark,
  readMarks,
  THRESHOLDS,
  type Thresholds,
} from "./places.js";

/** A vector as the package gives it. */
export interface MarkVector {
  readonly places: readonly Place[];
  readonly strokes: readonly (readonly PlacePoint[])[];
  readonly marks: readonly ReadMark[];
  readonly last_loop?: Circled;
}

/** A mark or a circled place as one string, a group's places in any order. */
function keyOf(entry: ReadMark | Circled): string {
  const where = "group" in entry ? `{${[...entry.group].sort().join(",")}}` : entry.place;
  return "mark" in entry ? `${entry.mark} ${where}` : where;
}

/** Holds the reading of a vector, with the thresholds given, to its marks and its last loop. */
export function holdsVector(vector: MarkVector, thresholds: Thresholds = THRESHOLDS): void {
  const read = readMarks(vector.places, vector.strokes, thresholds);
  expect(read.marks.map(keyOf).sort()).toEqual(vector.marks.map(keyOf).sort());
  expect(read.lastLoop === undefined ? undefined : keyOf(read.lastLoop)).toEqual(
    vector.last_loop === undefined ? undefined : keyOf(vector.last_loop),
  );
}

/** Each threshold 1 percent higher and lower, one at a time: the vectors stand clear of each. */
export function* nearThresholds(): Generator<readonly [string, Thresholds]> {
  for (const name of Object.keys(THRESHOLDS) as (keyof typeof THRESHOLDS)[]) {
    for (const by of [1.01, 0.99]) {
      yield [`${name} × ${by}`, { ...THRESHOLDS, [name]: THRESHOLDS[name] * by }];
    }
  }
}
