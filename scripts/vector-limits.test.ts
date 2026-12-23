// Every test that goes over all the examples or vectors of a format of spec in one body has a
// timeout of its own: its time grows with each one spec adds, and past the project's default it
// fails on a busy host in a test nobody touched. The check reads the tests' text, as Biome lays it
// out: a loop inside a test over a collection it knows by name. A test made for each vector, by
// test.each or by a loop around the test, needs none, since its time does not grow.

import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { expect, test } from "vitest";
import { EVERY_VECTOR } from "../src/core/budget.fixture.ts";

/** What gives every vector or example: the tests' names of their copies, a folder read whole, and
 * the reader of the protocol's vectors. */
const EVERY = /\b(VALID|INVALID|EVERY|VECTORS|vectorsOf|readdirSync)\b/;
/** The head of a loop over a collection, and what it goes over. */
const LOOP = /^( *)for \((?:const|let) .* of (.*)$/;
/** The head of a test, with its options if they are on its line. */
const TEST = /^( *)(?:test|it)(?:\.\w+)*\(/;

/** The lines of the tests of a file that loop over every vector with no timeout of their own. */
function unlimited(text: string): number[] {
  const lines = text.split("\n");
  const found = new Set<number>();
  for (const [at, line] of lines.entries()) {
    const [, indent = "", over = ""] = LOOP.exec(line) ?? [];
    if (!EVERY.test(over)) continue;
    // The test around the loop: the nearest head above it, less indented, with no other statement
    // of its level between them.
    for (let above = at - 1; above >= 0; above--) {
      const head = TEST.exec(lines[above] ?? "");
      if (head === null || (head[1] ?? "").length >= indent.length) continue;
      const closed = lines.slice(above + 1, at).some((each) => each.startsWith(`${head[1]}});`));
      const own = lines.slice(above, at).join("\n");
      if (!closed && !/\btimeout:/.test(own)) found.add(above + 1);
      break;
    }
  }
  return [...found];
}

test("a test that goes over every example or vector of a format of spec has a timeout of its own", () => {
  expect(EVERY_VECTOR).toBe(60_000);
  const files = ["src", "scripts", "page", "emulators"].flatMap((folder) =>
    readdirSync(folder, { recursive: true, encoding: "utf8" })
      .filter((name) => name.endsWith(".test.ts"))
      .map((name) => join(folder, name)),
  );
  expect(files.length).toBeGreaterThan(50);
  expect(
    files.flatMap((file) => unlimited(readFileSync(file, "utf8")).map((line) => `${file}:${line}`)),
  ).toEqual([]);
});

test("the check finds a loop in a test's body, and none in a test made for each vector", () => {
  const body = ["  for (const [name, task] of Object.entries(VALID)) {", "  }", "});"];
  expect(unlimited(['test("all", () => {', ...body].join("\n"))).toEqual([1]);
  expect(unlimited(['test("all", { timeout: EVERY_VECTOR }, () => {', ...body].join("\n"))).toEqual(
    [],
  );
  expect(
    unlimited(['test("all", {', "  timeout: budget(428),", "}, () => {", ...body].join("\n")),
  ).toEqual([]);
  // A test before the loop is not around it.
  const each = [
    'describe("the vectors", () => {',
    '  test("are there", () => {',
    "  });",
    "  for (const name of readdirSync(folder)) {",
    "    test(name, () => {});",
    "  }",
    "});",
  ];
  expect(unlimited(each.join("\n"))).toEqual([]);
  expect(unlimited('test("some", () => {\n  for (const n of [1, 2]) {}\n});')).toEqual([]);
});
