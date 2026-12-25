import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { budget } from "../core/budget.fixture.js";
import { FORMAT, settingsOf } from "../core/manifest.js";
import {
  INVENTORY,
  type Json,
  movedToCurrent,
  RELEASE,
  repackaged,
  SERVER,
  TAG,
  taskIn,
} from "./packages.fixture.js";
import {
  canonicalText,
  MEASURED_MODULE,
  MODULES_FILE,
  measuredTasksOf,
  moduleTasksOf,
  openViewsOf,
} from "./tasks.js";

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
/** A digest as the module format writes one: sha256 and 64 hexadecimal digits. */
const DIGEST = /^sha256:[0-9a-f]{64}$/;

/** The copy of the open views of modules the samples page carries. */
const views = readFileSync(
  new URL(`../../tasks/modules-${MODULES_FILE.tag}/open-views.json`, import.meta.url),
);

/** A place in JSON: the names and indexes that lead to it. */
type Place = readonly (string | number)[];

/** The text of the copy, its first task given each value at its place in it, and its digest the one
 * the task has then. */
function changed(...changes: readonly (readonly [Place, unknown])[]): string {
  const file = JSON.parse(views.toString("utf8"));
  const [entry] = file.modules[0].tasks;
  for (const [place, value] of changes) {
    const parent = place
      .slice(0, -1)
      .reduce((at: Record<string | number, unknown>, step) => at[step] as typeof at, entry.task);
    parent[place[place.length - 1] as string | number] = value;
  }
  entry.open_view_digest = `sha256:${sha256(canonicalText(entry.task))}`;
  return JSON.stringify(file);
}

/** The modules of a text of open views. */
const opened = (text: string) => () => openViewsOf(text, sha256);

// Closed fields of a task of the module format, and what is no field at all.
test.each<readonly [string, Place, unknown, string]>([
  ["solution", ["solution"], "5", "novatrail/check-board album: solution is no field"],
  ["traps", ["traps"], [], "album: traps is no field"],
  ["leading_question", ["leading_question"], "?", "leading_question is no field"],
  [
    "a key in an answer slot",
    ["items", 0, "answer_slots", 0, "check"],
    { kind: "number", key: 5 },
    "album: items[0] answer_slots[0] check is no field",
  ],
  [
    "a field in a zone",
    ["items", 0, "answer_slots"],
    [{ binding: "zone", zone: { left: 0, key: 1 } }],
    "answer_slots[0] zone key is no field",
  ],
  ["an object for a text", ["statement", 0, "text"], { key: 5 }, "no text, number or truth value"],
  ["an object for a list", ["items"], {}, "items is no list"],
  ["a text for a list of texts", ["givens"], "5", "givens is no list of texts"],
  ["a list for an object", ["canvas"], [], "canvas is no object"],
  ["a canvas of another kind", ["canvas"], { kind: "text" }, "album is not on a sheet"],
  ["a key in a widget", ["widget"], { kind: "dots", key: 1 }, "widget key is no field"],
  ["a name no object owns", ["constructor"], 1, "constructor is no field"],
])("a task with %s is refused", (_, place, value, message) => {
  expect(opened(changed([place, value]))).toThrow(message);
});

test("every open field the format has passes", () => {
  const file = changed(
    [["givens"], ["23"]],
    [["unknown"], "x"],
    [["statement", 1], { picture: "p.png", alt: "a", width: 10, height: 10 }],
    [["canvas", "grid_step"], 50],
    [["items", 0, "text"], "t"],
    [["items", 0, "answer_slots"], [{ binding: "choice", options: ["a"] }]],
    [["widget"], { kind: "dots", scene_schema: 1, scene: { cells: [[1, 2]], goal: null } }],
  );
  expect(opened(file)).not.toThrow();
});

test("the measurement's tasks are those of its module, in the copy's order, and open views without it are refused", () => {
  const modules = openViewsOf(views.toString("utf8"), sha256);
  const [board, ...others] = modules;
  expect(board?.module).toBe(MEASURED_MODULE);
  expect(measuredTasksOf([...others, ...modules.slice(0, 1)])).toEqual(
    board?.tasks.map(({ open }) => open),
  );
  expect(() => measuredTasksOf(others)).toThrow(`no ${MEASURED_MODULE}`);
});

test("the canonical text orders members by their names' code units, with no white space", () => {
  expect(canonicalText({ b: [1, "é"], a: { é: null, Z: true, z: false } })).toBe(
    '{"a":{"Z":true,"z":false,"é":null},"b":[1,"é"]}',
  );
  expect(canonicalText('"\\\n\u0007/<')).toBe('"\\"\\\\\\n\\u0007/<"');
  expect(() => canonicalText(0.5)).toThrow(RangeError);
});

/** The digests of the open views of the package's tasks, as module-kit open v0.5.0 gave them. */
const MODULE_KIT: Record<string, string> = {
  album: "ba7c27a522fc72921c87924d8a4db497b8d6495a7552fc83d6e3404770ce74c1",
  backwards: "ec131684cb7991559b446d17bd6d3cc378fbd10b8ab13cb36861e5480d802959",
  "chain-1": "302b794a37b2024f4432ad08605c0e8ba7cd04c67832074b18b301c8c07d8164",
  "chain-2": "11bfcea64fdba8970fec24e546188961ad44397b6a3f7a5d01f5491cf3260cb1",
  "equation-1": "96d317ad771f0a9478406ae88992f4495c8e1d7665d088f6d54a4b86b3ede0b8",
  "equation-2": "f4d2ba3b1ebac7a42ee5640b5035e4881d839a05d706cfde1abb97265139b74e",
  grasshopper: "9ad8bebb3c1f8047f29d90b7c1baf2b46723af5777c2bc387282e64e236fdf49",
  houses: "2c328899ff45f4176289967953f7fa6f2a0e59267445e37680c680aa05f017b4",
  pages: "5dfb6b0f2a575560f9a0458f63fa11a69e55156032d9c038a7fc3022175fbcff",
  posts: "9e06cc2a6f8b6b958e86c427e4cfbf7cf3d8cd703a74d5f48d4fcc62eef6eb5e",
  stamps: "53ff9c4a9e915ab4a6e12d2c35db7fc75037bb6a2e86aa0cb0220eab1451b8fc",
};

test("a module's package gives each task the open view module-kit gives, by the chain from its release's index", () => {
  const index = JSON.parse(readFileSync(new URL("module-index.json", RELEASE), "utf8"));
  const entry = index.modules["novatrail/check-board"]["4.0.0"];
  expect(entry.package_digest).toBe(`sha256:${sha256(INVENTORY)}`);
  const module = moduleTasksOf(INVENTORY, SERVER, TAG, sha256);
  expect([module.module, module.version, module.packageDigest]).toEqual([
    "novatrail/check-board",
    "4.0.0",
    entry.package_digest,
  ]);
  const digests = Object.fromEntries(
    [...module.tasks].map(([id, task]) => [
      id,
      "reference" in task ? task.reference.openViewDigest?.replace("sha256:", "") : task.refused,
    ]),
  );
  expect(digests).toEqual(MODULE_KIT);
  const task = module.tasks.get("album");
  expect(task && "reference" in task && task.reference.source).toEqual({
    case: "modules",
    value: {
      tag: TAG,
      module: "novatrail/check-board",
      version: "4.0.0",
      packageDigest: entry.package_digest,
    },
  });
});

// What the generator draws no sample of: each kept, with why, and with the digest of its
// open view, which a person's sample of it names, but a template, which has none.
test.each([
  ["a template", (task: Json) => (task.template = { parameters: {} }), "a template"],
  [
    "a choice",
    (task: Json) => {
      task.canvas = { kind: "handwriting_sheet" };
      task.items = [{ answer_slots: [{ binding: "choice", options: ["1", "2"] }] }];
    },
    "a choice",
  ],
  [
    "two answer slots",
    (task: Json) => {
      task.canvas = { kind: "handwriting_sheet" };
      task.items = [
        { answer_slots: [{ binding: "anywhere" }] },
        { answer_slots: [{ binding: "anywhere" }] },
      ];
    },
    "not one answer slot anywhere on the sheet",
  ],
  [
    "a slot anywhere on a canvas of another kind",
    (task: Json) => {
      task.canvas = { kind: "number_line" };
      task.items = [{ answer_slots: [{ binding: "anywhere" }] }];
    },
    "a canvas of the kind number_line",
  ],
])("a package's task that is %s is kept with why the generator draws none", (_, change, why) => {
  const [inventory, server] = repackaged((view) => change(taskIn(view)));
  const task = moduleTasksOf(inventory, server, TAG, sha256).tasks.get("album");
  expect(task).toEqual(
    why === "a template"
      ? { refused: expect.stringContaining(why) }
      : { refused: expect.stringContaining(why), openViewDigest: expect.stringMatching(DIGEST) },
  );
});

test("a sheet of one answer slot anywhere drops its closed fields, and a package out of shape is refused", () => {
  const [inventory, server] = repackaged((view) => {
    const task = taskIn(view);
    task.canvas = { kind: "handwriting_sheet" };
    task.items = [{ answer_slots: [{ binding: "anywhere", check: { kind: "number", key: 7 } }] }];
  });
  const sheet = moduleTasksOf(inventory, server, TAG, sha256).tasks.get("album");
  expect(sheet && "reference" in sheet).toBe(true);
  const of =
    (texts: [string, string], tag = TAG) =>
    () =>
      moduleTasksOf(texts[0], texts[1], tag, sha256);
  expect(of([INVENTORY, SERVER], "0.2.0")).toThrow("no tag of a release");
  expect(of([INVENTORY, `${SERVER} `])).toThrow("not the server part its inventory names");
  const moved = (change: Record<string, unknown>) =>
    of([canonicalText({ ...JSON.parse(INVENTORY), ...change }), SERVER]);
  for (const other of ["0.5", "0.9", "0.11", "0.13"]) {
    expect(moved({ module_format_version: other })).toThrow("module format 0.10 or 0.12");
  }
  // A module moved to the element's version keeps the open views of its tasks, and so their
  // digests, beside the members its canonical view gains: a memo, and a task on a widget, a choice
  // the generator draws none of.
  const current = new Map(moduleTasksOf(...movedToCurrent(), TAG, sha256).tasks);
  expect(current.get("on-a-widget")).toEqual({
    refused: "a task on a widget",
    openViewDigest: expect.stringMatching(DIGEST),
  });
  current.delete("on-a-widget");
  const kept = [...current].map(([id, task]) => [
    id,
    "reference" in task ? task.reference.openViewDigest?.replace("sha256:", "") : task.refused,
  ]);
  expect(Object.fromEntries(kept)).toEqual(MODULE_KIT);
  // module-kit builds a package of one version: an inventory of another than its manifest's is
  // refused, either way.
  expect(moved({ module_format_version: FORMAT })).toThrow("not of its inventory's module format");
  const [currentInventory, currentServer] = movedToCurrent();
  expect(
    of([
      canonicalText({ ...JSON.parse(currentInventory), module_format_version: "0.10" }),
      currentServer,
    ]),
  ).toThrow("not of its inventory's module format");
  expect(of(repackaged((view) => delete view.manifest))).toThrow(
    "the package's manifest is not of its inventory's module format",
  );
  expect(moved({ id: "check-board" })).toThrow("<publisher>/<name>");
  expect(moved({ version: "0.2" })).toThrow("MAJOR.MINOR.PATCH");
  expect(of(repackaged((view) => ((view.tasks as Json).other = taskIn(view))))).toThrow(
    "is not under its own ID",
  );
  expect(of(repackaged((view) => delete view.tasks))).toThrow("has no tasks");
  expect(of(repackaged((view) => ((view.tasks as Json).other = null)))).toThrow(
    "the task other of novatrail/check-board is no object",
  );
});

test("the copy of the open views is the one module-kit wrote: its sum, its modules, and every task's digest its open view's", () => {
  expect(createHash("sha256").update(views).digest("hex")).toBe(MODULES_FILE.sha256);
  const modules = openViewsOf(views.toString("utf8"), sha256);
  expect(modules.map(({ module, version, tasks }) => [module, version, tasks.length])).toEqual([
    ["novatrail/check-board", "4.0.0", 11],
    ["novatrail/olympiad-tasks-1", "7.1.0", 729],
    ["novatrail/olympiad-tasks-2", "7.0.0", 750],
    ...[3, 4, 5, 6].map((grade) => [`novatrail/olympiad-tasks-${grade}`, "6.0.0", 1]),
  ]);
  // The module the measurement takes: eleven sheets, each with its one place anywhere, without a
  // picture, published by the release before the one the page takes.
  const board = modules[0];
  expect(
    board?.tasks.map(({ view }) => [
      view.canvas,
      (view.items as { answer_slots: unknown }[]).map(({ answer_slots }) => answer_slots),
    ]),
  ).toEqual(Array(11).fill([{ kind: "handwriting_sheet" }, [[{ binding: "anywhere" }]]]));
  expect(board?.tasks[0]?.open.reference).toEqual({
    source: {
      case: "modules",
      value: {
        tag: "v0.6.0",
        module: "novatrail/check-board",
        version: "4.0.0",
        packageDigest: "sha256:c0caead15b7df7cc25847c64dae3ddf961f69e84f3ca1f338511afbe00970029",
      },
    },
    task: "album",
    openViewDigest: "sha256:ba7c27a522fc72921c87924d8a4db497b8d6495a7552fc83d6e3404770ce74c1",
  });
  expect(
    board?.tasks.flatMap(({ view }) =>
      (view.statement as { picture?: string }[]).filter(({ picture }) => picture !== undefined),
    ),
  ).toEqual([]);
  // The copy is of 0.10, and the element reads 0.12 alone: the page gives it each manifest as moved,
  // which the element takes.
  expect(parsed(views).module_format_version).toBe("0.10");
  for (const { manifest } of modules) {
    expect(manifest.module_format_version).toBe(FORMAT);
    expect(() => settingsOf(manifest)).not.toThrow();
  }
});

/** The parsed JSON of a file of open views. */
const parsed = (text: Buffer) => JSON.parse(text.toString("utf8")) as Json;

test("open views of another format, a closed field, another digest or a seed out of shape are refused", {
  timeout: budget(500),
}, () => {
  const file = JSON.parse(views.toString("utf8")) as {
    format: string;
    module_format_version: string;
    modules: {
      id: string;
      release: string;
      tasks: { task: Json; seed?: unknown; open_view_digest: string }[];
    }[];
  };
  const refused = (change: (copy: typeof file) => void) => {
    const copy = structuredClone(file);
    change(copy);
    return () => openViewsOf(JSON.stringify(copy), sha256);
  };
  const module = (fields: object) =>
    refused((copy) => Object.assign(copy.modules[0] ?? {}, fields));
  expect(refused((copy) => Object.assign(copy, { format: "tutor-open-tasks" }))).toThrow(
    "module-kit-open-views of the version 0",
  );
  for (const other of ["0.5", "0.9", "0.11", "0.13"]) {
    expect(refused((copy) => Object.assign(copy, { module_format_version: other }))).toThrow(
      "of the module format 0.10 or 0.12",
    );
  }
  // module-kit writes one version of the format: a module of another than the file's, or a
  // manifest of another than its module's, is refused.
  expect(module({ module_format_version: FORMAT })).toThrow("is not of the file's module format");
  expect(
    refused((copy) =>
      Object.assign((copy.modules[0] as unknown as { manifest: Json }).manifest, {
        module_format_version: "0.5",
      }),
    ),
  ).toThrow("its manifest is not of its module format");
  // A module moved to the element's version keeps its open views and their digests.
  const moved = refused((copy) => {
    copy.module_format_version = FORMAT;
    for (const each of copy.modules) {
      Object.assign(each, { module_format_version: FORMAT });
      Object.assign((each as unknown as { manifest: Json }).manifest, {
        module_format_version: FORMAT,
      });
    }
  })();
  expect(moved.map(({ module, tasks }) => [module, tasks.length])).toEqual(
    openViewsOf(views.toString("utf8"), sha256).map(({ module, tasks }) => [module, tasks.length]),
  );
  expect(refused((copy) => Object.assign(copy.modules[0] ?? {}, { release: "main" }))).toThrow(
    "has no release of modules",
  );
  expect(module({ id: "check-board" })).toThrow("a module of the open views has an ID");
  expect(module({ version: "0.2" })).toThrow("has no version MAJOR.MINOR.PATCH");
  expect(module({ package_digest: "sha256:0" })).toThrow("has no digest of its package");
  expect(module({ manifest: [] })).toThrow("has no manifest");
  expect(module({ tasks: {} })).toThrow("has no tasks");
  expect(
    refused((copy) => Object.assign(copy.modules[0]?.tasks[0]?.task ?? {}, { id: 7 })),
  ).toThrow("a task of novatrail/check-board has no ID");
  expect(
    refused((copy) => Object.assign(copy.modules[0]?.tasks[0]?.task ?? {}, { solution: "x" })),
  ).toThrow("solution is no field of the open view");
  expect(
    refused((copy) =>
      Object.assign(copy.modules[0]?.tasks[0] ?? {}, {
        open_view_digest: `sha256:${"0".repeat(64)}`,
      }),
    ),
  ).toThrow("its digest is not that of its open view");
  // A template's instance is a task with its seed, which the sample's reference names.
  const seeded = (seed: unknown) =>
    refused((copy) => Object.assign(copy.modules[0]?.tasks[0] ?? {}, { seed }));
  expect(seeded("7")()[0]?.tasks[0]?.open.reference).toMatchObject({ task: "album", seed: "7" });
  for (const seed of ["01", 7]) {
    expect(seeded(seed)).toThrow("a seed is an unsigned integer in decimal digits");
  }
});
