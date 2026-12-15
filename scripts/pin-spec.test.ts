import { createHash } from "node:crypto";
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, test } from "vitest";
import { temporary } from "./folders.fixture.ts";
import { LEGAL_FILE } from "./legal.ts";
import { pinSpec } from "./pin-spec.ts";

const sha256 = (text: string) => createHash("sha256").update(text).digest("hex");

/** A root with this repository's legal.ts and justfile, an old copy of the legal part and a
 * folder of tutor's in tasks/, and a folder of a release's files. */
function fixture(files: Record<string, string>): { root: string; folder: string } {
  const root = temporary("canvas-pin-root");
  mkdirSync(join(root, "scripts"));
  writeFileSync(join(root, "scripts/legal.ts"), readFileSync("scripts/legal.ts", "utf8"));
  writeFileSync(join(root, "justfile"), readFileSync("justfile", "utf8"));
  const old = join(root, "tasks", `spec-${LEGAL_FILE.tag}`);
  mkdirSync(old, { recursive: true });
  writeFileSync(join(old, LEGAL_FILE.name), "old\n");
  writeFileSync(join(root, "tasks", "tutor_v0.1.0_open-tasks.json"), "tutor\n");
  const folder = temporary("canvas-pin-folder");
  for (const [name, text] of Object.entries(files)) writeFileSync(join(folder, name), text);
  return { root, folder };
}

const RELEASE = { "legal-4.tar.gz": "legal v9.8.7\n", "legal-4.tar.gz.sigstore.json": "{}\n" };

describe("the pin of a release of spec", () => {
  test("lays the legal archive and its bundle in tasks/spec-<tag>/ alone, and names it in LEGAL_FILE and the justfile", () => {
    const { root, folder } = fixture(RELEASE);
    expect(pinSpec(root, "v9.8.7", folder)).toBe(
      `pin-spec: tasks/spec-v9.8.7/legal-4.tar.gz, sha256 ${sha256(RELEASE["legal-4.tar.gz"])}`,
    );
    expect(readdirSync(join(root, "tasks")).sort()).toEqual([
      "spec-v9.8.7",
      "tutor_v0.1.0_open-tasks.json",
    ]);
    expect(readdirSync(join(root, "tasks", "spec-v9.8.7")).sort()).toEqual(
      Object.keys(RELEASE).sort(),
    );
    const legal = readFileSync(join(root, "scripts/legal.ts"), "utf8");
    expect(legal).toContain(
      `export const LEGAL_FILE = Object.freeze({\n  tag: "v9.8.7",\n  name: "legal-4.tar.gz",\n  sha256: "${sha256(RELEASE["legal-4.tar.gz"])}",\n});`,
    );
    expect(legal.replace(/tag: "[^"]*",\n {2}name: "[^"]*",\n {2}sha256: "[^"]*"/, "")).toBe(
      readFileSync("scripts/legal.ts", "utf8").replace(
        /tag: "[^"]*",\n {2}name: "[^"]*",\n {2}sha256: "[^"]*"/,
        "",
      ),
    );
    const justfile = readFileSync(join(root, "justfile"), "utf8");
    expect(justfile).toContain('\nlegal_file := "legal-4.tar.gz"\n');
    expect(justfile.replace('legal_file := "legal-4.tar.gz"', "")).toBe(
      readFileSync("justfile", "utf8").replace(`legal_file := "${LEGAL_FILE.name}"`, ""),
    );
    // The same tag and folder again write the same.
    const before = [legal, justfile];
    pinSpec(root, "v9.8.7", folder);
    expect([
      readFileSync(join(root, "scripts/legal.ts"), "utf8"),
      readFileSync(join(root, "justfile"), "utf8"),
    ]).toEqual(before);
  });

  test("writes nothing for a tag not vX.Y.Z, a folder of no archive, two or one with no bundle, or a file that names it twice", () => {
    const cases: [string, Record<string, string>, string, RegExp][] = [
      ["v9.8", RELEASE, "", /not a release's tag: v9\.8/],
      [
        "v9.8.7",
        { "deployment-2.tar.gz": "x\n" },
        "",
        /holds 0 archives legal-<n>\.tar\.gz, not one/,
      ],
      [
        "v9.8.7",
        { ...RELEASE, "legal-5.tar.gz": "x\n", "legal-5.tar.gz.sigstore.json": "{}\n" },
        "",
        /holds 2 archives/,
      ],
      ["v9.8.7", { "legal-4.tar.gz": "x\n" }, "", /holds no bundle of legal-4\.tar\.gz/],
      [
        "v9.8.7",
        RELEASE,
        '\nlegal_file := "legal-2.tar.gz"\n',
        /the justfile names the legal file 2 times, not once/,
      ],
    ];
    for (const [tag, files, more, why] of cases) {
      const { root, folder } = fixture(files);
      writeFileSync(join(root, "justfile"), readFileSync(join(root, "justfile"), "utf8") + more);
      const justfile = readFileSync(join(root, "justfile"), "utf8");
      expect(() => pinSpec(root, tag, folder)).toThrow(why);
      expect(readFileSync(join(root, "scripts/legal.ts"), "utf8")).toBe(
        readFileSync("scripts/legal.ts", "utf8"),
      );
      expect(readFileSync(join(root, "justfile"), "utf8")).toBe(justfile);
      expect(existsSync(join(root, "tasks", `spec-${LEGAL_FILE.tag}`, LEGAL_FILE.name))).toBe(true);
      expect(existsSync(join(root, "tasks", "spec-v9.8.7"))).toBe(false);
    }
  });

  // The archive of the part's version the build reads, by its name: a release of another version
  // of the part is a move of its own, not a pin.
  test("is the recipe the pins of the repository name for spec's release, of the archive LEGAL_FILE names, with the paths it writes", () => {
    const pins = JSON.parse(readFileSync(".github/pins.json", "utf8")) as Record<string, unknown>;
    expect(pins).toEqual({
      spec: {
        files: [LEGAL_FILE.name],
        recipe: "pin-spec",
        paths: ["scripts/legal.ts", "justfile", "tasks"],
      },
    });
    expect(readFileSync("justfile", "utf8")).toMatch(/\npin-spec tag folder:/);
  });
});
