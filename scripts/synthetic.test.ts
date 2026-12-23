import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { expect, test } from "vitest";
import { budget } from "../src/core/budget.fixture.ts";
import { MEASURED_MODULE, MODULES_FILE } from "../src/eval/tasks.js";
import { temporary } from "./folders.fixture.ts";
import { listOf, writeSet } from "./synthetic.ts";

test("the set is written one file to a sample, named by its ID, and a line printed for each", {
  timeout: budget(1_599),
}, () => {
  const folder = temporary("synthetic");
  // A file of an older set goes; anything else in the folder stays.
  writeFileSync(join(folder, "synthetic-1.json"), "{}");
  writeFileSync(join(folder, "notes.txt"), "kept");
  mkdirSync(join(folder, "synthetic-2.json.d"));
  const lines = writeSet(folder, ".");
  const ids = lines.map((line) => line.split("\t")[0]);
  expect(readdirSync(folder).sort()).toEqual(
    [...ids.map((id) => `${id}.json`), "notes.txt", "synthetic-2.json.d"].sort(),
  );
  expect(lines[0]).toBe(
    "synthetic-101\tMEASUREMENT\tADULT\ta solution of lines and its final answer, ringed, with no first error",
  );
  expect(listOf(lines.slice(0, 2)).split("\n")).toEqual([
    "id\tpurpose\twriter\tscenario",
    lines[0],
    lines[1],
    "",
  ]);
  const text = readFileSync(join(folder, `${ids[0]}.json`), "utf8");
  expect(JSON.parse(text)).toMatchObject({
    id: ids[0],
    protocol: "novatrail.eval.v1",
    task: { modules: { module: MEASURED_MODULE } },
  });
});

test("open views other than those ci-licenses holds to module-kit's are refused", () => {
  const root = temporary("synthetic");
  const file = join("tasks", `modules-${MODULES_FILE.tag}`, "open-views.json");
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), Buffer.concat([readFileSync(file), Buffer.from(" ")]));
  expect(() => writeSet(join(root, "set"), root)).toThrow(`not ${MODULES_FILE.sha256}`);
  expect(readdirSync(root)).toEqual(["tasks"]);
});
