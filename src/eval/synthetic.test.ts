import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { PartKind, SampleSchema } from "@altnovatrail/contracts/novatrail/eval/v1/sample_pb.js";
import { Unreadable } from "@altnovatrail/contracts/novatrail/observation/v1/observation_pb.js";
import { equals } from "@bufbuild/protobuf";
import { beforeAll, describe, expect, test } from "vitest";
import { budget } from "../core/budget.fixture.js";
import { INVENTORY, SERVER, TAG } from "./packages.fixture.js";
import { Purpose, readSample, type Sample, sampleText, Writer } from "./sample.js";
import {
  type Entry,
  moduleSample,
  SCENARIOS,
  SET,
  type Synthetic,
  syntheticSample,
  syntheticSet,
} from "./synthetic.js";
import { MODULES_FILE, measuredTasksOf, moduleTasksOf, openViewsOf } from "./tasks.js";

// Every stroke of these samples the code draws from a seed: no hand wrote any. Whether
// a file keeps the protocol's rules is spec's sample-check's to say, which ci-licenses runs on the
// whole set: these tests hold the generator to what it says it draws.

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
const file = new URL(`../../tasks/modules-${MODULES_FILE.tag}/open-views.json`, import.meta.url);
const tasks = measuredTasksOf(openViewsOf(readFileSync(file, "utf8"), sha256));

let set: Synthetic[];
beforeAll(() => {
  set = syntheticSet(tasks);
}, budget(2_300));

/** The sample of a scenario, the first of the set's. */
const of = (scenario: string): Sample => {
  const found = set.find((each) => each.scenario === scenario);
  if (found === undefined) throw new Error(`no sample shows ${scenario}`);
  return found.sample;
};

/** What the history of a sample holds: the cases of its events. */
const events = (sample: Sample) =>
  sample.ink.case === "history" ? sample.ink.value.events.map((event) => event.event.case) : [];

/** The sheet's one answer slot's truth: its value, or why there is none. */
const truth = (sample: Sample) => sample.markup?.truth?.answerSlots[0]?.read.value;

/** The parts of a sheet's markup. */
const parts = (sample: Sample) =>
  sample.markup?.writing.case === "parts" ? sample.markup.writing.value : undefined;

test("a seed gives its sample byte for byte, and its ID", { timeout: budget(3_523) }, () => {
  const again = syntheticSet(tasks);
  expect(again.map(({ sample }) => sampleText(sample))).toEqual(
    set.map(({ sample }) => sampleText(sample)),
  );
  expect(set.map(({ id }) => id)).toEqual(SET.map(({ seed }) => `synthetic-${seed}`));
  expect(new Set(SET.map(({ seed }) => seed)).size).toBe(SET.length);
  for (const { sample } of set) {
    expect(sample.origin).toEqual({
      case: "synthetic",
      value: expect.objectContaining({ seed: sample.id.slice(10) }),
    });
    expect(sample.canvasVersion).toBe("0.0.0");
    expect(sample.textSetVersion).toBe("none");
    expect(equals(SampleSchema, readSample(sampleText(sample)), sample)).toBe(true);
  }
});

test("the set holds every composition, all on a sheet, and every writer", () => {
  const composition = ({ sample }: Synthetic) =>
    `${sample.surface.case} ${Purpose[sample.purpose]} ${sample.writer === Writer.CHILD ? "child" : "adult"} ${sample.ink.case}`;
  const shown = new Set(set.map(composition));
  expect(shown).toEqual(
    new Set([
      "sheet EVAL_SET adult geometry",
      "sheet MEASUREMENT adult history",
      "sheet MEASUREMENT child geometry",
    ]),
  );
  expect(new Set(set.map(({ sample }) => sample.writer))).toEqual(
    new Set([Writer.ADULT, Writer.ADULT_AS_CHILD, Writer.CHILD]),
  );
  expect(new Set(set.flatMap(({ sample }) => events(sample)))).toEqual(
    new Set(["write", "erase", "clear", "undo"]),
  );
  expect(new Set(set.map(({ scenario }) => scenario))).toEqual(new Set(Object.keys(SCENARIOS)));
});

test("each sample answers a task of the module the measurement takes, by its reference", () => {
  for (const { sample } of set) {
    const found = tasks.find(({ reference }) => reference.task === sample.task?.task);
    expect(found).toBeDefined();
    expect(sample.task?.source).toMatchObject(found?.reference.source ?? {});
    expect(sample.task?.source.case).toBe("modules");
    expect(sample.task?.openViewDigest).toBe(found?.reference.openViewDigest);
  }
  // The seeds spread over the tasks.
  expect(new Set(set.map(({ sample }) => sample.task?.task)).size).toBeGreaterThan(4);
});

describe("a sheet's markup says what its scenario drew", () => {
  test("a right solution has no first error, a wrong one has it where the seed put it", () => {
    expect(parts(of("right"))?.firstError).toBeUndefined();
    const wrong = parts(of("wrong"));
    expect(wrong?.firstError).toBeGreaterThanOrEqual(1);
    expect(wrong?.firstError).toBeLessThan(wrong?.parts.length ?? 0);
    // Its final answer is a value, the last part's text.
    const last = wrong?.parts.at(-1);
    expect(last?.finalAnswer).toBe(true);
    expect(truth(of("wrong"))).toBe(last?.text);
  });

  test("an erased answer, an undone stroke and a cleared sheet leave the solution alone", () => {
    expect(events(of("erased"))).toContain("erase");
    expect(events(of("undone"))).toEqual(expect.arrayContaining(["clear", "undo"]));
    for (const scenario of ["erased", "undone"]) {
      expect(parts(of(scenario))?.parts.filter((part) => part.finalAnswer)).toHaveLength(1);
    }
  });

  test("an answer crossed out is a part crossed out, and the answer slot's note says so", () => {
    const sample = of("crossed");
    const [crossed, again] = parts(sample)?.parts.slice(-2) ?? [];
    expect(crossed).toMatchObject({ crossedOut: true, finalAnswer: false });
    // The final answer, written again below the one crossed out.
    expect(again).toMatchObject({ crossedOut: false, finalAnswer: true });
    expect(crossed?.text).not.toBe(again?.text);
    expect(truth(sample)).toBe(again?.text);
    expect(sample.markup?.notes).toMatchObject([{ crossedOut: true, mirrored: false }]);
  });

  test("a mirrored digit, a scribble, two answers and none have the reason of their truth", () => {
    expect(truth(of("mirrored"))).toBe(Unreadable.AMBIGUOUS);
    expect(of("mirrored").markup?.notes).toMatchObject([{ mirrored: true }]);
    expect(truth(of("illegible"))).toBe(Unreadable.ILLEGIBLE);
    expect(parts(of("illegible"))?.parts.at(-1)).toMatchObject({
      illegible: true,
      finalAnswer: true,
    });
    expect(truth(of("two-answers"))).toBe(Unreadable.SEVERAL_FINAL_ANSWERS);
    expect(parts(of("two-answers"))?.parts.filter((part) => part.finalAnswer)).toHaveLength(2);
    expect(truth(of("no-answer"))).toBe(Unreadable.NO_FINAL_ANSWER);
    expect(parts(of("no-answer"))?.parts.some((part) => part.finalAnswer)).toBe(false);
  });

  test("a blank sheet has no stroke, no part and a blank truth", () => {
    const sample = of("blank");
    expect(events(sample)).toEqual([]);
    expect(parts(sample)?.parts).toEqual([]);
    expect(truth(sample)).toBe(Unreadable.BLANK);
    expect(sample.surface.case === "sheet" && sample.surface.value.crops).toBeUndefined();
  });

  test("a number line is a drawing, then the line of its sum, then the answer", () => {
    for (const { sample, scenario } of set) {
      if (scenario !== "number-line") continue;
      const [drawing, sum, answer] = parts(sample)?.parts ?? [];
      expect(drawing?.kind).toBe(PartKind.DRAWING);
      expect(drawing?.text).toMatch(/^числовая прямая/);
      expect(sum?.text.split(" = ")[1]).toBe(answer?.text);
      expect(truth(sample)).toBe(answer?.text);
    }
  });
});

test("a sample with no task to answer is refused", () => {
  const entry: Entry = {
    seed: 1,
    scenario: "right",
    purpose: Purpose.MEASUREMENT,
    writer: Writer.ADULT,
  };
  expect(() => syntheticSample(entry, [])).toThrow(RangeError);
});

test("a module's sample is one of its eval set by an adult, of the task given, its scenario the seed's", {
  timeout: budget(4_190),
}, () => {
  const album = moduleTasksOf(INVENTORY, SERVER, TAG, sha256).tasks.get("album");
  if (!album || !("reference" in album)) throw new Error("no task to draw");
  const seeds = Array.from({ length: 12 }, (_, i) => 301 + i);
  const drawn = seeds.map((seed) => moduleSample(album, seed));
  for (const { sample } of drawn) {
    expect(sample.purpose).toBe(Purpose.EVAL_SET);
    expect([Writer.ADULT, Writer.ADULT_AS_CHILD]).toContain(sample.writer);
    expect(sample.writerCode).toBeUndefined();
    expect(sample.license).toBe("Apache-2.0");
    expect(sample.task?.source.case).toBe("modules");
  }
  expect(new Set(drawn.map(({ scenario }) => scenario)).size).toBeGreaterThan(1);
  expect(new Set(drawn.map(({ sample }) => sample.writer)).size).toBe(2);
  expect(sampleText(moduleSample(album, 301).sample)).toBe(
    sampleText(drawn[0]?.sample ?? readSample("{}")),
  );
  expect(() => moduleSample(album, -1)).toThrow("is no seed");
  // Its generator takes 32 bits of a seed: one above would draw another seed's sample.
  expect(() => moduleSample(album, 2 ** 32 + 301)).toThrow("from 0 to 4294967295");
});
