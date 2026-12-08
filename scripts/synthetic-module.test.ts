// The synthetic samples of a module's eval set: what writeModuleSamples writes and
// refuses, as the generator's file runs it, and the digests of the tasks' open views that
// moduleDigests prints.

import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "vitest";
import { budget } from "../src/core/budget.fixture.ts";
import {
  asWorkbook,
  ESSAYS,
  type Json,
  PACKAGE as MODULE_PACKAGE,
  movedToSeven,
  repackaged,
  TAG,
  taskIn,
} from "../src/eval/packages.fixture.ts";
import { readSample } from "../src/eval/sample.ts";
import { temporary } from "./folders.fixture.ts";
import { moduleDigests, writeModuleSamples } from "./synthetic-module.ts";

// The samples of a module's eval set, on check-board 0.3.0 from the release of modules the tree
// holds, which ci-licenses verifies.
const PACKAGE = fileURLToPath(MODULE_PACKAGE);

/** A package written into a folder of its own: check-board with its view changed, named anew. */
function packageWith(change: (view: Json) => void, module?: string): string {
  return packageOf(repackaged(change, module));
}

/** A package's inventory.json and server.json, written into a folder of their own. */
function packageOf([inventory, server]: [string, string]): string {
  const folder = temporary("package");
  writeFileSync(join(folder, "inventory.json"), inventory);
  writeFileSync(join(folder, "server.json"), server);
  return folder;
}

test("a module's samples are written one file to a seed, and a seed of the same task again", {
  timeout: budget(1_516),
}, () => {
  const folder = temporary("eval");
  const lines = writeModuleSamples(PACKAGE, TAG, folder, ["album:201", "backwards:202"]);
  expect(lines.map((line) => line.split("\t").slice(0, 2))).toEqual([
    ["synthetic-201", "album"],
    ["synthetic-202", "backwards"],
  ]);
  const first = readFileSync(join(folder, "synthetic-201.json"), "utf8");
  expect(JSON.parse(first)).toMatchObject({ purpose: "PURPOSE_EVAL_SET", license: "Apache-2.0" });
  writeFileSync(join(folder, "synthetic-201.json"), "{}");
  // A file of the seed that is no sample of the task is no sample to write over.
  expect(() => writeModuleSamples(PACKAGE, TAG, folder, ["album:201"])).toThrow(
    "synthetic-201.json is no sample file",
  );
  writeFileSync(join(folder, "synthetic-201.json"), first);
  writeModuleSamples(PACKAGE, TAG, folder, ["album:201"]);
  expect(readFileSync(join(folder, "synthetic-201.json"), "utf8")).toBe(first);
});

test("a call that names another task's seed, a task the generator draws none of, or none, writes nothing", {
  timeout: budget(661),
}, () => {
  const folder = temporary("eval");
  writeModuleSamples(PACKAGE, TAG, folder, ["album:201"]);
  const before = readFileSync(join(folder, "synthetic-201.json"), "utf8");
  const choice = packageWith((view) => {
    const task = taskIn(view, "chain-1");
    task.canvas = { kind: "handwriting_sheet" };
    task.items = [{ answer_slots: [{ binding: "choice", options: ["1", "2"] }] }];
  });
  const calls = ["chain-2:201", "chain-1:203", "fractions:204", "x", "album:205", "album:205"];
  expect(() => writeModuleSamples(choice, TAG, folder, calls)).toThrow(
    [
      "chain-2:201: synthetic-201.json is a sample of album of novatrail/check-board",
      "chain-1:203: chain-1 is a choice",
      "fractions:204: novatrail/check-board has no task fractions",
      "x: no <task>:<seed>, a seed below 2^32",
      "album:205: the seed 205 is named twice",
    ].join("\n"),
  );
  expect(() => writeModuleSamples(PACKAGE, TAG, folder, [])).toThrow("no <task>:<seed> is named");
  // A seed of 33 bits, and a page that does not lay out: named too, and still nothing is written.
  const crowded = packageWith((view) => {
    const task = taskIn(view);
    asWorkbook(task);
    task.items = Array.from({ length: 30 }, () => ({
      line: [{ text: "1 + 1 =" }, { binding: "box" }],
    }));
  });
  expect(() =>
    writeModuleSamples(crowded, TAG, folder, ["album:206", "chain-1:4294967296"]),
  ).toThrow(/album:206: .+\nchain-1:4294967296: no <task>:<seed>, a seed below 2\^32/);
  expect(readdirSync(folder)).toEqual(["synthetic-201.json"]);
  expect(readFileSync(join(folder, "synthetic-201.json"), "utf8")).toBe(before);
});

test("a person's sample of the same task is never written over", { timeout: budget(675) }, () => {
  const folder = temporary("eval");
  writeModuleSamples(PACKAGE, TAG, folder, ["album:207"]);
  const path = join(folder, "synthetic-207.json");
  const person = JSON.parse(readFileSync(path, "utf8"));
  delete person.synthetic;
  person.person = {};
  writeFileSync(path, JSON.stringify(person));
  expect(() => writeModuleSamples(PACKAGE, TAG, folder, ["album:207"])).toThrow(
    "synthetic-207.json is a person's sample",
  );
});

test("examples/module-sheet-eval-set.json is a module's sheet, as the generator writes it", async () => {
  // A module of its own name, whose task is a sheet of one answer slot anywhere, keyed as any.
  const sheet = packageWith((view) => {
    const task = taskIn(view);
    task.canvas = { kind: "handwriting_sheet", grid: "squares" };
    task.statement = [{ text: "How many legs do 3 spiders have?" }];
    task.items = [{ answer_slots: [{ binding: "anywhere", check: { kind: "number", key: 24 } }] }];
  }, "example/sheets");
  const folder = temporary("eval");
  writeModuleSamples(sheet, TAG, folder, ["album:401"]);
  await expect(readFileSync(join(folder, "synthetic-401.json"), "utf8")).toMatchFileSnapshot(
    "../examples/module-sheet-eval-set.json",
  );
});

test("examples/module-workbook-eval-set.json is a module's page, as the generator writes it", async () => {
  // No module of the release has a workbook page: a module of its own name, whose task is one.
  const pages = packageWith((view) => {
    const task = taskIn(view);
    asWorkbook(task);
    task.statement = [{ text: "Add each number to itself." }];
  }, "example/pages");
  const folder = temporary("eval");
  writeModuleSamples(pages, TAG, folder, ["album:402"]);
  await expect(readFileSync(join(folder, "synthetic-402.json"), "utf8")).toMatchFileSnapshot(
    "../examples/module-workbook-eval-set.json",
  );
});

// The digests of the tasks' open views: a module's CI holds people's samples to them.
const TASKS = [
  "album",
  "backwards",
  "chain-1",
  "chain-2",
  "equation-1",
  "equation-2",
  "grasshopper",
  "houses",
  "pages",
  "posts",
  "stamps",
];

test("a task's digest is the one its sample names, a line to a task in the order named", {
  timeout: budget(2_775),
}, () => {
  const folder = temporary("eval");
  writeModuleSamples(
    PACKAGE,
    TAG,
    folder,
    TASKS.map((task, index) => `${task}:${501 + index}`),
  );
  const named = TASKS.map((task, index) => {
    const sample = readSample(readFileSync(join(folder, `synthetic-${501 + index}.json`), "utf8"));
    return `${task}\t${sample.task?.openViewDigest}`;
  });
  const order = [...TASKS].reverse();
  expect(moduleDigests(PACKAGE, order)).toEqual({ lines: [...named].reverse(), wrong: [] });
  expect(named.every((line) => /\tsha256:[0-9a-f]{64}$/.test(line))).toBe(true);
  // Eleven drawn: a time of its own, as the generator's tests have.
});

test("a module's workbook page is drawn as a page, and its digest is the one its sample names", {
  timeout: budget(661),
}, () => {
  // No module of the release has a workbook page: the package's own task, made one.
  const pages = packageWith((view) => asWorkbook(taskIn(view)));
  const folder = temporary("eval");
  writeModuleSamples(pages, TAG, folder, ["album:601"]);
  const sample = readSample(readFileSync(join(folder, "synthetic-601.json"), "utf8"));
  expect(sample.surface.case).toBe("workbook");
  expect(moduleDigests(pages, ["album"]).lines).toEqual([`album\t${sample.task?.openViewDigest}`]);
});

test("a package of module format 0.7 is drawn as before, its memo passed over and its task on a widget drawn none of", {
  timeout: budget(661),
}, () => {
  const seven = packageOf(movedToSeven());
  const folder = temporary("eval");
  writeModuleSamples(seven, TAG, folder, ["album:701"]);
  const sample = readSample(readFileSync(join(folder, "synthetic-701.json"), "utf8"));
  const [line] = moduleDigests(PACKAGE, ["album"]).lines;
  expect(`album\t${sample.task?.openViewDigest}`).toBe(line);
  expect(moduleDigests(seven, ["album"]).lines).toEqual([line]);
  expect(() => writeModuleSamples(seven, TAG, folder, ["on-a-widget:702"])).toThrow(
    "a task on a widget",
  );
});

test("a task the generator draws none of has a digest, but a template or a task not there is named", () => {
  const choice = packageWith((view) => {
    const task = taskIn(view);
    task.canvas = { kind: "handwriting_sheet" };
    task.items = [{ answer_slots: [{ binding: "choice", options: ["1", "2"] }] }];
  });
  const [line] = moduleDigests(choice, ["album"]).lines;
  expect(line).toMatch(/^album\tsha256:[0-9a-f]{64}$/);
  expect(line).not.toBe(moduleDigests(PACKAGE, ["album"]).lines[0]);
  // The others' lines come all the same, and each that has no digest is named.
  const template = packageWith((view) => {
    taskIn(view).template = { parameters: {} };
  });
  expect(moduleDigests(template, ["album", "chain-1", "no-such-task"])).toEqual({
    lines: moduleDigests(PACKAGE, ["chain-1"]).lines,
    wrong: [
      "album: no open view, being a template: its instance by a seed is module-kit's",
      "no-such-task: novatrail/check-board has no task no-such-task",
    ],
  });
});

test("an essay has its digest, which the generator draws no sample of", () => {
  const essays = fileURLToPath(ESSAYS);
  const { lines, wrong } = moduleDigests(essays, ["weather-shop-1", "a-day-you-remember-1"]);
  expect(wrong).toEqual([]);
  expect(lines).toEqual([
    "weather-shop-1\tsha256:627510b403956275a3e1e9315d153e6a69d7117a9d290d9a664a78fdb470e6d4",
    "a-day-you-remember-1\tsha256:dc0a30faa03d13ad1c75d888037c5f9d5e2c8263d73c1a68219538722b54cc0a",
  ]);
  expect(() => writeModuleSamples(essays, TAG, temporary("eval"), ["weather-shop-1:1"])).toThrow(
    "weather-shop-1:1: weather-shop-1 is an essay",
  );
});
