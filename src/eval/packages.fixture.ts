// A module's package for the tests: check-board 0.3.0, a copy from the release of modules whose
// index ci-licenses verifies by release-verify, eleven sheets of one answer slot anywhere; and the
// same package with its canonical view changed, its inventory naming the view anew, as module-kit
// build would write it — a workbook page among them, which no module of the release has.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { canonicalText } from "./tasks.js";

/** The release of modules the tree holds, its tag, the version of its package, as the justfile's
 * modules_tag and module_version name them, and the package of check-board. */
export const TAG = "v0.2.23";
export const VERSIONS = Object.freeze({ board: "0.3.0" });
export const RELEASE = new URL(`../../tasks/modules-${TAG}/`, import.meta.url);
export const PACKAGE = new URL(`novatrail-check-board-${VERSIONS.board}/`, RELEASE);
export const INVENTORY = readFileSync(new URL("inventory.json", PACKAGE), "utf8");
export const SERVER = readFileSync(new URL("server.json", PACKAGE), "utf8");

/** The SHA-256 of a text's UTF-8 bytes, in hexadecimal. */
export const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

/** A JSON object to change. */
export type Json = Record<string, unknown>;

/** A task of a canonical view, by its ID: album unless another is named. */
export const taskIn = (view: Json, id = "album") =>
  (view.tasks as Record<string, Json>)[id] as Json;

/** Make a task of a canonical view a workbook page: four lines of a sum and a box, keyed. */
export function asWorkbook(task: Json): void {
  task.canvas = { kind: "workbook" };
  task.items = [2, 3, 4, 5].map((n) => ({
    line: [
      { text: `${n} + ${n} =` },
      { binding: "box", check: { kind: "number", key: `${2 * n}` } },
    ],
  }));
}

/** The texts of inventory.json and server.json of the package with its canonical view changed, and
 * its module's ID too when one is given. */
export function repackaged(change: (view: Json) => void, module?: string): [string, string] {
  const view = JSON.parse(SERVER);
  change(view);
  const server = canonicalText(view);
  const inventory = JSON.parse(INVENTORY);
  inventory.server_part = { digest: `sha256:${sha256(server)}`, size: Buffer.byteLength(server) };
  if (module) inventory.id = module;
  return [canonicalText(inventory), server];
}

/** The texts of inventory.json and server.json of the package moved to module format 0.11, as
 * module-kit of 0.11 would build it: its inventory and manifest name 0.11, and its canonical view
 * gains a memo, a task on a widget beside the sheets, which the generator draws none of, and a
 * translation into Russian, which the samples pass over: they are drawn in the explanation
 * language. */
export function movedToEleven(): [string, string] {
  const [inventory, server] = repackaged((view) => {
    (view.manifest as Json).module_format_version = "0.11";
    ((view.manifest as Json).languages as Json).translations = ["ru"];
    view.memo = { parts: [{ text: "Count the posts, not the gaps." }] };
    view.translations = {
      ru: {
        manifest: { title: "Альбом" },
        memo: { parts: [{ text: "Считай столбы, а не промежутки." }] },
      },
    };
    (view.tasks as Json)["on-a-widget"] = {
      ...taskIn(view),
      id: "on-a-widget",
      widget: { kind: "cards", scene_schema: 1, scene: { cards: [{ id: "A" }, { id: "B" }] } },
      items: [
        {
          answer_slots: [
            {
              binding: "choice",
              options: ["A", "B"],
              check: {
                kind: "choice",
                key: "B",
                option_keys: [
                  { option: "A", key: ["A"] },
                  { option: "B", key: ["B"] },
                ],
              },
            },
          ],
        },
      ],
    };
  });
  return [canonicalText({ ...JSON.parse(inventory), module_format_version: "0.11" }), server];
}
