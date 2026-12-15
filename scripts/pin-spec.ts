// The pin of a release of spec: its legal part's archive and bundle, from a folder that spec's
// xrepo ship has filled by .github/pins.json and release-verify has accepted, laid into
// tasks/spec-<tag>/, every other tasks/spec-*/ removed, and the tag, the archive's name and its
// sha256 written into LEGAL_FILE of scripts/legal.ts and legal_file of the justfile. spec_tag, the
// submodule and the packages move with the rest of the pin, which runs this last. Everything is
// read and checked before anything is written, so a pin refused writes nothing, and the same tag
// and folder write the same files again.

import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { join } from "node:path";

const TAG = /^v(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;
const ARCHIVE = /^legal-(0|[1-9]\d*)\.tar\.gz$/;
const BUNDLE = ".sigstore.json";
const LEGAL_FILE =
  /(export const LEGAL_FILE = Object\.freeze\(\{\n {2}tag: ")[^"\n]*(",\n {2}name: ")[^"\n]*(",\n {2}sha256: ")[^"\n]*(",\n\}\);)/g;
const LEGAL_NAME = /^(legal_file := ")[^"\n]*(")$/gm;

/** A text with the one match of a pattern replaced; refused when it matches none or more than one. */
function once(text: string, pattern: RegExp, by: string, where: string): string {
  const found = [...text.matchAll(pattern)].length;
  if (found !== 1) throw new Error(`${where} names the legal file ${found} times, not once`);
  return text.replace(pattern, by);
}

/** The archive of the legal part in a folder of spec's release: the one, with its bundle beside it. */
export function archiveIn(folder: string): string {
  const names = readdirSync(folder);
  const archives = names.filter((name) => ARCHIVE.test(name));
  if (archives.length !== 1) {
    throw new Error(`${folder} holds ${archives.length} archives legal-<n>.tar.gz, not one`);
  }
  const [archive] = archives as [string];
  if (!names.includes(`${archive}${BUNDLE}`))
    throw new Error(`${folder} holds no bundle of ${archive}`);
  return archive;
}

/** What the pin writes, by path from the root, with the archive it lays and its sha256. */
export function pinOf(
  root: string,
  tag: string,
  folder: string,
): { files: Record<string, string>; archive: string; sha256: string } {
  if (!TAG.test(tag)) throw new Error(`not a release's tag: ${tag}`);
  const archive = archiveIn(folder);
  const sha256 = createHash("sha256")
    .update(readFileSync(join(folder, archive)))
    .digest("hex");
  const legal = once(
    readFileSync(join(root, "scripts/legal.ts"), "utf8"),
    LEGAL_FILE,
    `$1${tag}$2${archive}$3${sha256}$4`,
    "scripts/legal.ts",
  );
  const justfile = once(
    readFileSync(join(root, "justfile"), "utf8"),
    LEGAL_NAME,
    `$1${archive}$2`,
    "the justfile",
  );
  return { files: { "scripts/legal.ts": legal, justfile }, archive, sha256 };
}

/** The pin written into a root: the archive and its bundle in tasks/spec-<tag>/, alone of spec's. */
export function pinSpec(root: string, tag: string, folder: string): string {
  const { files, archive, sha256 } = pinOf(root, tag, folder);
  const tasks = join(root, "tasks");
  for (const name of existsSync(tasks) ? readdirSync(tasks) : []) {
    if (name.startsWith("spec-")) rmSync(join(tasks, name), { recursive: true, force: true });
  }
  const into = join(tasks, `spec-${tag}`);
  mkdirSync(into, { recursive: true });
  for (const name of [archive, `${archive}${BUNDLE}`])
    copyFileSync(join(folder, name), join(into, name));
  for (const [path, text] of Object.entries(files)) writeFileSync(join(root, path), text);
  return `pin-spec: tasks/spec-${tag}/${archive}, sha256 ${sha256}`;
}

if (import.meta.main) {
  const [tag, folder] = process.argv.slice(2);
  try {
    if (tag === undefined || folder === undefined)
      throw new Error("usage: pin-spec.ts <tag> <folder>");
    console.log(pinSpec(".", tag, folder));
  } catch (error) {
    console.error(`pin-spec: ${error instanceof Error ? error.message : String(error)}`);
    process.exitCode = 1;
  }
}
