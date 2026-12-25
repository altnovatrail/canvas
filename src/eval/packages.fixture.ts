// A module's package for the tests: check-board 4.0.0, a copy from the release of modules whose
// index ci-licenses verifies by release-verify, eleven sheets of one answer slot anywhere; and the
// same package with its canonical view changed, its inventory naming the view anew, as module-kit
// build would write it.

import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { FORMAT } from "../core/manifest.js";
import { canonicalText } from "./tasks.js";

/** The release of modules the tree holds, its tag, the version of its package, as the justfile's
 * modules_tag and module_version name them, and the package of check-board. */
export const TAG = "v0.6.1";
export const VERSIONS = Object.freeze({ board: "4.0.0" });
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

/** The texts of inventory.json and server.json of the package moved to the element's version of the
 * module format, as module-kit of it would build it: its inventory and manifest name it, and its
 * canonical view gains a memo, with its translation, which the samples pass over, and a task on a
 * widget beside the sheets, which the generator draws none of. */
export function movedToCurrent(): [string, string] {
  const [inventory, server] = repackaged((view) => {
    (view.manifest as Json).module_format_version = FORMAT;
    view.memo = { parts: [{ text: "Считай столбы, а не промежутки." }] };
    ((view.translations as Json).en as Json).memo = {
      parts: [{ text: "Count the posts, not the gaps." }],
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
  return [canonicalText({ ...JSON.parse(inventory), module_format_version: FORMAT }), server];
}
