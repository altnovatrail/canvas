import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { expect, test } from "vitest";
import { FORMAT, settingsOf } from "../core/manifest.js";
import {
  asWorkbook,
  ESSAYS,
  INVENTORY,
  type Json,
  movedToSeven,
  RELEASE,
  repackaged,
  SERVER,
  TAG,
  taskIn,
} from "./packages.fixture.js";
import {
  canonicalText,
  MODULES_FILE,
  moduleTasksOf,
  type OpenTasks,
  openTasksOf,
  openViewsOf,
  TUTOR_FILE,
} from "./tasks.js";

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");
/** A digest as the module format writes one: sha256 and 64 hexadecimal digits. */
const DIGEST = /^sha256:[0-9a-f]{64}$/;
const bytes = readFileSync(new URL(`../../tasks/${TUTOR_FILE.name}`, import.meta.url));

/** The tasks of the file the tree holds, as the synthetic samples take them. */
function tasks(): OpenTasks {
  return openTasksOf(JSON.parse(bytes.toString("utf8")), TUTOR_FILE.tag, TUTOR_FILE.sha256, sha256);
}

test("the file the tree holds is the one release-verify accepted", () => {
  expect(createHash("sha256").update(bytes).digest("hex")).toBe(TUTOR_FILE.sha256);
});

test("a task's reference names the release, the file, the bank and the digest of its open view", () => {
  const all = tasks();
  expect([...all.keys()]).toEqual([
    "eval/bank.json",
    "eval/free-bank.json",
    "eval/workbook.json",
    "eval/essays.json",
  ]);
  const [equation] = all.get("eval/bank.json") ?? [];
  expect(equation?.reference).toEqual({
    source: {
      case: "tutor",
      value: {
        tag: "v0.1.71",
        fileDigest: `sha256:${TUTOR_FILE.sha256}`,
        bank: "eval/bank.json",
        bankDigest: "sha256:c6f25b486faa79aa344eeb1dee6bd2aae8c069fd670a0d20c3fe929aeb9fdf13",
      },
    },
    task: "equation-1",
    // The digest spec's example sheet-measurement.json names for the same task of tutor v0.1.1.
    openViewDigest: "sha256:96d317ad771f0a9478406ae88992f4495c8e1d7665d088f6d54a4b86b3ede0b8",
  });
  expect(equation?.canvas).toEqual({ sheet: true });
  const [workbook] = all.get("eval/workbook.json") ?? [];
  // And the one its example workbook-child.json names.
  expect(workbook?.reference.openViewDigest).toBe(
    "sha256:62c09c1e098e33c8eb8f2598ec187b19b72facebb61c2a6064b4d2a89e1e43da",
  );
  expect(workbook?.canvas).toMatchObject({ workbook: { length: 10 } });
});

test("a file of another format, a bank or a task short of what it needs, is refused", () => {
  const open = (file: unknown) => () => openTasksOf(file, "v0.0.1", "0".repeat(64), sha256);
  const bank = (tasks: unknown) => ({
    format: "tutor-open-tasks",
    version: 0,
    module_format_version: FORMAT,
    banks: [{ bank: "b.json", digest: "sha256:0", tasks }],
  });
  expect(open({ format: "tutor-open-tasks", version: 1, banks: [] })).toThrow(TypeError);
  // Of a version of the module format the samples read, and no other.
  for (const other of ["0.5", "0.8", undefined, 0.7, ["0.7"]]) {
    expect(open({ ...bank([]), module_format_version: other })).toThrow(
      "module format 0.6 or 0.7, the versions the samples read",
    );
  }
  for (const read of ["0.6", "0.7"]) {
    expect(open({ ...bank([]), module_format_version: read })()).toEqual(new Map([["b.json", []]]));
  }
  expect(open({ ...bank([]), banks: [{ bank: "b.json" }] })).toThrow(TypeError);
  const twice = { bank: "b.json", digest: "sha256:0", tasks: [] };
  expect(open({ ...bank([]), banks: [twice, twice] })).toThrow("b.json is in the file twice");
  expect(open(bank([{ canvas: { kind: "handwriting_sheet" } }]))).toThrow("no ID");
  expect(open(bank([{ id: "t", canvas: { kind: "text" } }]))).toThrow("neither");
  expect(open(bank([{ id: "t", canvas: { kind: "workbook" } }]))).toThrow("neither");
  expect(open(bank([]))()).toEqual(new Map([["b.json", []]]));
});

/** A place in JSON: the names and indexes that lead to it. */
type Place = readonly (string | number)[];

/** The file the tree holds, its first workbook task given each value at its place in it. */
function changed(...changes: readonly (readonly [Place, unknown])[]): unknown {
  const file = JSON.parse(bytes.toString("utf8"));
  for (const [place, value] of changes) {
    const parent = place
      .slice(0, -1)
      .reduce(
        (at: Record<string | number, unknown>, step) => at[step] as typeof at,
        file.banks[2].tasks[0],
      );
    parent[place[place.length - 1] as string | number] = value;
  }
  return file;
}

/** The tasks of a file, of the tree's release and sum. */
const opened = (file: unknown) => () =>
  openTasksOf(file, TUTOR_FILE.tag, TUTOR_FILE.sha256, sha256);

// Closed fields of a task of the module format, and what is no field at all.
test.each<readonly [string, Place, unknown, string]>([
  ["solution", ["solution"], "5", "workbook-01: solution is no field"],
  ["traps", ["traps"], [], "workbook-01: traps is no field"],
  ["leading_question", ["leading_question"], "?", "leading_question is no field"],
  [
    "a key in an answer slot",
    ["items", 0, "line", 1, "check"],
    { kind: "number", key: 5 },
    "workbook-01: items[0] line[1] check is no field",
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
  const entry = index.modules["novatrail/check-board"]["0.3.0"];
  expect(entry.package_digest).toBe(`sha256:${sha256(INVENTORY)}`);
  const module = moduleTasksOf(INVENTORY, SERVER, TAG, sha256);
  expect([module.module, module.version, module.packageDigest]).toEqual([
    "novatrail/check-board",
    "0.3.0",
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
      version: "0.3.0",
      packageDigest: entry.package_digest,
    },
  });
  expect(task && "canvas" in task && task.canvas).toEqual({ sheet: true });
  // No module of the release has a workbook page: the package's own, made one, is drawn as one.
  const [inventory, server] = repackaged((view) => asWorkbook(taskIn(view)));
  const page = moduleTasksOf(inventory, server, TAG, sha256).tasks.get("album");
  expect(page && "canvas" in page && page.canvas).toMatchObject({ workbook: { length: 4 } });
});

/** The digests of the open views of english-essays 0.4.0's tasks — five essays and three choices of
 * a first sentence, none of which the generator draws —, as module-kit open v0.5.0 gave them. */
const MODULE_KIT_ESSAYS: Record<string, string> = {
  "a-day-you-remember-1": "dc0a30faa03d13ad1c75d888037c5f9d5e2c8263d73c1a68219538722b54cc0a",
  "best-first-sentence-1": "cc5418e741d51c3120837474b1393b8018752e68acc08e4c91a02fc650d89553",
  "best-first-sentence-2": "08a1e90c6c5edf8be1aa8040fc5ebb5265f0d1b8d71d5e02a70dc592ff90d491",
  "best-first-sentence-3": "090d28f5242e44a63951117b181ae0d05d02b00f3fe38c23c448bcd5096dd543",
  "dragon-draft-1": "4a4e4c0a588dec8526dab00bc116c7a84da8a2b1ff53f5c3f3689427d697809b",
  "talking-umbrella-1": "7b1deda9e232081c3bb887b738247791c8849919012080d78451c8ca8bb9b7a0",
  "undiscovered-island-1": "543b8254c28d06f872ac6c6f223a8330740ed8b04310c2dbd959c3997a2e9454",
  "weather-shop-1": "627510b403956275a3e1e9315d153e6a69d7117a9d290d9a664a78fdb470e6d4",
};

test("the essays and choices of english-essays 0.4.0 are refused with the digests module-kit gives their open views", () => {
  const index = JSON.parse(readFileSync(new URL("module-index.json", RELEASE), "utf8"));
  const inventory = readFileSync(new URL("inventory.json", ESSAYS), "utf8");
  const server = readFileSync(new URL("server.json", ESSAYS), "utf8");
  expect(`sha256:${sha256(inventory)}`).toBe(
    index.modules["novatrail/english-essays"]["0.4.0"].package_digest,
  );
  const module = moduleTasksOf(inventory, server, TAG, sha256);
  const digests = Object.fromEntries(
    [...module.tasks].map(([id, task]) => {
      const why = id.startsWith("best-first-sentence-") ? "a choice" : "an essay";
      expect(task).toEqual({ refused: why, openViewDigest: expect.any(String) });
      return [id, "openViewDigest" in task ? task.openViewDigest?.replace("sha256:", "") : ""];
    }),
  );
  expect(digests).toEqual(MODULE_KIT_ESSAYS);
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
    "an essay",
    (task: Json) => {
      task.canvas = { kind: "handwriting_sheet", grid: "lines" };
      task.items = [{ answer_slots: [{ binding: "sheet" }] }];
    },
    "an essay",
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
  [
    "a workbook of an answer slot outside its boxes",
    (task: Json) => {
      asWorkbook(task);
      task.items = [...(task.items as Json[]), { answer_slots: [{ binding: "anywhere" }] }];
    },
    "a workbook with an answer slot outside its boxes",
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
  expect(sheet && "canvas" in sheet && sheet.canvas).toEqual({ sheet: true });
  const of =
    (texts: [string, string], tag = TAG) =>
    () =>
      moduleTasksOf(texts[0], texts[1], tag, sha256);
  expect(of([INVENTORY, SERVER], "0.2.0")).toThrow("no tag of a release");
  expect(of([INVENTORY, `${SERVER} `])).toThrow("not the server part its inventory names");
  const moved = (change: Record<string, unknown>) =>
    of([canonicalText({ ...JSON.parse(INVENTORY), ...change }), SERVER]);
  for (const other of ["0.5", "0.8"]) {
    expect(moved({ module_format_version: other })).toThrow("module format 0.6 or 0.7");
  }
  // A module moved to 0.7 keeps the open views of its tasks, and so their digests, beside the
  // members its canonical view gains: a memo, and a task on a widget, a choice the generator draws
  // none of.
  const seven = new Map(moduleTasksOf(...movedToSeven(), TAG, sha256).tasks);
  expect(seven.get("on-a-widget")).toEqual({
    refused: "a task on a widget",
    openViewDigest: expect.stringMatching(DIGEST),
  });
  seven.delete("on-a-widget");
  const kept = [...seven].map(([id, task]) => [
    id,
    "reference" in task ? task.reference.openViewDigest?.replace("sha256:", "") : task.refused,
  ]);
  expect(Object.fromEntries(kept)).toEqual(MODULE_KIT);
  // module-kit builds a package of one version: an inventory of another than its manifest's is
  // refused, either way.
  expect(moved({ module_format_version: "0.7" })).toThrow("not of its inventory's module format");
  const [sevenInventory, sevenServer] = movedToSeven();
  expect(
    of([
      canonicalText({ ...JSON.parse(sevenInventory), module_format_version: "0.6" }),
      sevenServer,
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

/** The copy of the open views of modules the samples page carries. */
const views = readFileSync(
  new URL(`../../tasks/modules-${MODULES_FILE.tag}/open-views.json`, import.meta.url),
);

test("the copy of the open views is the one module-kit wrote: its sum, its modules, and every task's digest its open view's", () => {
  expect(createHash("sha256").update(views).digest("hex")).toBe(MODULES_FILE.sha256);
  const modules = openViewsOf(views.toString("utf8"), sha256);
  expect(modules.map(({ module, version, tasks }) => [module, version, tasks.length])).toEqual([
    ["novatrail/check-board", "0.3.0", 11],
    ["novatrail/english-essays", "0.4.0", 8],
    ["novatrail/olympiad-math", "0.6.0", 863],
    ["novatrail/olympiad-tasks-1", "3.0.0", 420],
    ...[2, 3, 4, 5, 6].map((grade) => [`novatrail/olympiad-tasks-${grade}`, "2.0.0", 1]),
  ]);
  // The board module of tutor's check board: eleven sheets, each with its one place anywhere,
  // published by the release the page takes.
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
        tag: MODULES_FILE.tag,
        module: "novatrail/check-board",
        version: "0.3.0",
        packageDigest: "sha256:56d67f512dfbfb31e6fe38d9418456146cd424324d1717e6c60dcd9aed06ed7b",
      },
    },
    task: "album",
    openViewDigest: "sha256:ba7c27a522fc72921c87924d8a4db497b8d6495a7552fc83d6e3404770ce74c1",
  });
  const olympiad = modules[2];
  const instances = olympiad?.tasks.filter(({ open }) => open.reference.seed !== undefined) ?? [];
  // 22 templates, an instance of each of the five seeds.
  expect(instances).toHaveLength(22 * MODULES_FILE.seeds.length);
  expect(new Set(instances.map(({ open }) => open.reference.seed))).toEqual(
    new Set(MODULES_FILE.seeds),
  );
  const [first] = instances;
  expect(first?.open.reference).toEqual({
    source: {
      case: "modules",
      value: {
        tag: MODULES_FILE.tag,
        module: "novatrail/olympiad-math",
        version: "0.6.0",
        packageDigest: "sha256:832bf9f1299b90fc52e77383945839adce31ecd2826ce373259f45c96a846094",
      },
    },
    task: "ages",
    seed: "1",
    openViewDigest: "sha256:5e8b8e08ed7ffc780db304fd062bed09c7805e9ef1b421a370c82def7d269080",
  });
  // The copy is of 0.6, and the element reads 0.7 alone: the page gives it each manifest as moved,
  // which the element takes.
  expect(parsed(views).module_format_version).toBe("0.6");
  for (const { manifest } of modules) {
    expect(manifest.module_format_version).toBe(FORMAT);
    expect(() => settingsOf(manifest)).not.toThrow();
  }
});

/** The parsed JSON of a file of open views. */
const parsed = (text: Buffer) => JSON.parse(text.toString("utf8")) as Json;

test("open views of another format, a closed field, another digest or a seed out of shape are refused", () => {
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
  for (const other of ["0.5", "0.8"]) {
    expect(refused((copy) => Object.assign(copy, { module_format_version: other }))).toThrow(
      "of the module format 0.6 or 0.7",
    );
  }
  // module-kit writes one version of the format: a module of another than the file's, or a
  // manifest of another than its module's, is refused.
  expect(module({ module_format_version: "0.7" })).toThrow("is not of the file's module format");
  expect(
    refused((copy) =>
      Object.assign((copy.modules[0] as unknown as { manifest: Json }).manifest, {
        module_format_version: "0.5",
      }),
    ),
  ).toThrow("its manifest is not of its module format");
  // A module moved to 0.7 keeps its open views and their digests.
  const moved = refused((copy) => {
    copy.module_format_version = "0.7";
    for (const each of copy.modules) {
      Object.assign(each, { module_format_version: "0.7" });
      Object.assign((each as unknown as { manifest: Json }).manifest, {
        module_format_version: "0.7",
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
  const instance = (copy: typeof file) =>
    copy.modules.find(({ id }) => id === "novatrail/olympiad-math")?.tasks.find(({ seed }) => seed);
  expect(refused((copy) => Object.assign(instance(copy) ?? {}, { seed: "01" }))).toThrow(
    "a seed is an unsigned integer in decimal digits",
  );
});
