import { expect, test } from "vitest";
import { budget } from "./budget.fixture.js";
import { CROP, cropOf } from "./crop.js";
import { groupsOf } from "./groups.js";
import { digestOf, marksOf, placesOf } from "./marks.js";
import { pictureOf } from "./raster.js";
import { SHEETS, staircase } from "./sheets.fixture.js";
import { workForCheck } from "./submission.js";

// The work for checking that exportWork() gives, on the synthetic sheets: the
// crop's PNG and the context of the submission, as the rules of the groups, the crop and the
// marks make them.

/** Whether a value is frozen through, as the context of a submission is. */
function frozen(value: unknown): boolean {
  return (
    typeof value !== "object" ||
    value === null ||
    (Object.isFrozen(value) && Object.values(value).every(frozen))
  );
}

/** The value as a store that keeps JSON gives it back. */
function stored<T>(value: T): T {
  return JSON.parse(JSON.stringify(value));
}

test("is the crop's PNG and the context of its submission, as the rules make them", {
  timeout: budget(1_450),
}, () => {
  for (const make of SHEETS) {
    const { name, work } = make();
    const strokes = work.strokes;
    for (const digit of CROP.heights) {
      const checked = workForCheck(strokes, digit);
      if (checked === null) throw new Error(`${name} has no crop`);
      const groups = groupsOf(strokes);
      const crop = cropOf(strokes, groups, digit);
      if (crop === null) throw new Error(`${name} has no crop`);
      expect(checked.png, name).toEqual(pictureOf(strokes, crop));
      const { submission } = checked;
      expect(submission.groups, name).toEqual(groups);
      // Of the crop, only the numbers the marks are placed by: its heights and line are not.
      expect(Object.keys(submission.crop).sort(), name).toEqual(
        ["drawn", "exact", "frames", "height", "margins", "sheetBox", "width"].sort(),
      );
      const { drawn, width, height, margins, sheetBox, frames, exact } = crop;
      expect(submission.crop, name).toEqual({
        drawn,
        width,
        height,
        margins,
        sheetBox,
        frames,
        exact,
      });
      expect(submission.digest, name).toBe(digestOf(strokes, crop, groups));
    }
  }
});

test("is an RGB PNG where a stroke has a style, the crop's numbers by its width", () => {
  const marker = { pen: "marker", color: "#ffcc00", width: 28, opacity: 40 } as const;
  const strokes = staircase().work.strokes.map((each, k) =>
    k === 0 ? { ...each, style: marker } : each,
  );
  const checked = workForCheck(strokes, 24);
  const crop = cropOf(strokes, groupsOf(strokes), 24);
  if (checked === null || crop === null) throw new Error("no crop");
  expect(checked.png).toEqual(pictureOf(strokes, crop));
  expect(checked.png[8 + 8 + 9]).toBe(2);
  // The marker's line is 28 units at the crop's scale.
  expect(crop.line).toBe(Math.max((280 * crop.drawn) / crop.exact.median, crop.drawn / 12, 1));
});

test("is frozen through, and comes back to the sheet through JSON", () => {
  const { work } = staircase();
  const checked = workForCheck(work.strokes, CROP.digit);
  if (checked === null) throw new Error("no crop");
  expect(Object.isFrozen(checked)).toBe(true);
  expect(frozen(checked.submission)).toBe(true);
  const marks = marksOf(
    stored({
      submission: checked.submission,
      marks: [{ kind: "frame", at: { group: "A" }, name: "here" }],
    }),
  );
  const [placed] = placesOf(marks, work.strokes);
  expect(placed?.ids).toEqual(checked.submission.groups[0]?.ids);
});

test("is null on an empty sheet: it goes to no check", () => {
  expect(workForCheck([], CROP.digit)).toBeNull();
});
