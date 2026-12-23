import { expect, test } from "vitest";
import { EVERY_VECTOR } from "./budget.fixture.js";
import { type Manifest, NO_MANIFEST, settingsOf } from "./manifest.js";
import { moduleManifest, pathOf, refusal, under } from "./tasks.fixture.js";

// Copies of the manifest examples of the module format at spec's line 0.37, its version 0.11
// (spec/format/examples/manifest/), and of its vectors of a manifest — the open view
// (spec/format/vectors/open-view/manifest/) and the rule manifest.format-version
// (spec/format/vectors/rules/manifest.format-version/): code and tests read nothing of spec/, so a
// move to a new tag compares them with `git -C spec diff <old> <new> -- format/`. Each is
// written as a change to what the examples or the vectors share, and a valid one is of spec's type.

/** The places of a manifest the element reads: of its languages, the explanation language alone. */
const READ = ["#/module_format_version", "#/languages/explanation", "#/canvas"];

/** What most examples share: the module of number puzzles. */
const PUZZLES = {
  module_format_version: "0.11",
  id: "example/number-puzzles",
  version: "0.1.0",
  title: "Number puzzles",
  subject: "mathematics",
  audience: { age_categories: ["under_13"] },
  languages: { explanation: "en" },
  authors: [{ name: "The NovaTrail authors" }],
  license: "Apache-2.0",
} satisfies Manifest;

/** The templates of the first two rungs of the hint ladder, which a module with verdicts has. */
const RUNG_TEMPLATES = [
  "Which step of your work gave you this answer?",
  "Read the task again slowly. Is there anything it says that your work does not use yet?",
];

/** The module of school mathematics for grade 3, and its one band. */
const GRADE_3 = {
  ...PUZZLES,
  id: "novatrail/school-math-grade-3",
  title: "School mathematics, grade 3",
  audience: { age_categories: ["under_13"], grades: [3] },
} satisfies Manifest;
const BAND_3 = { id: "grade-3", title: "Grade 3", grades: [3] };

/** A third party's module of physics for grade 8, in Russian. */
const OPTICS = {
  module_format_version: "0.11",
  id: "acme/optics-8",
  version: "1.2.0",
  title: "Оптика, 8 класс",
  subject: "physics",
  audience: { age_categories: ["from_13_to_consent", "from_consent_to_18"] },
  languages: { explanation: "ru" },
  authors: [{ name: "Acme Learning" }],
  license: "CC-BY-SA-4.0",
} satisfies Manifest;

/** What the vectors share: the module of a test vector. */
const VECTOR = {
  module_format_version: "0.11",
  id: "example/vector",
  version: "0.1.0",
  title: "A test vector",
  subject: "mathematics",
  audience: { age_categories: ["adult"] },
  languages: { explanation: "en" },
  authors: [{ name: "The NovaTrail authors" }],
  license: "Apache-2.0",
} satisfies Manifest;

/** The valid examples and the open-view vector, and the settings the element makes of each. */
const VALID: readonly (readonly [string, Manifest, { digit: number; lang: string }])[] = [
  [
    "number-puzzles",
    {
      ...PUZZLES,
      audience: { age_categories: ["under_13"], grades: [1, 2, 3, 4, 5, 6] },
      bands: [
        { id: "grades-1-2", title: "Grades 1–2", grades: [1, 2] },
        { id: "grades-3-4", title: "Grades 3–4", grades: [3, 4] },
        { id: "grades-5-6", title: "Grades 5–6", grades: [5, 6] },
      ],
      dependencies: ["core.division-with-remainder", "core.fractions-of-a-whole"],
      rung_templates: RUNG_TEMPLATES,
    },
    { digit: 24, lang: "en" },
  ],
  [
    "school-math-grade-3",
    { ...GRADE_3, bands: [BAND_3], rung_templates: RUNG_TEMPLATES },
    { digit: 24, lang: "en" },
  ],
  [
    "third-party",
    {
      ...OPTICS,
      audience: { ...OPTICS.audience, grades: [8] },
      bands: [{ id: "grade-8", title: "8 класс", grades: [8] }],
      dependencies: ["core.linear-equations"],
      canvas: { digit_height: 40 },
      authors: [{ name: "Acme Learning" }, { name: "A. Example" }],
    },
    { digit: 40, lang: "ru" },
  ],
  // The translations are module-kit's and api's: the element reads the explanation language alone,
  // as app gives it the text language there.
  [
    "with-translations",
    {
      ...GRADE_3,
      id: "example/with-translations",
      title: "A module with translations",
      bands: [BAND_3],
      languages: { explanation: "en", translations: ["ru", "pt-BR"] },
    },
    { digit: 24, lang: "en" },
  ],
  // Every field of a manifest is open, so its open view is the manifest whole.
  [
    "every-field-open",
    {
      ...VECTOR,
      tagline: "What the module teaches, in one line",
      description: ["What the module is, in a paragraph."],
      selection: "fixed",
      audience: { age_categories: ["under_13"], grades: [3, 4] },
      bands: [{ id: "grades-3-4", title: "Grades 3–4", grades: [3, 4] }],
      examples: ["first-task"],
      dependencies: ["core.division-with-remainder"],
      canvas: { digit_height: 40 },
      rung_templates: RUNG_TEMPLATES,
    },
    { digit: 40, lang: "en" },
  ],
];

/**
 * The vectors of the rule manifest.format-version: while the format is v0, a reader reads only
 * its current version, and refuses a module of the one before, of the one after and of one the
 * format never had.
 */
const VERSIONS: readonly (readonly [string, Manifest])[] = [
  ["next-minor", { ...VECTOR, module_format_version: "0.12" }],
  ["previous-minor", { ...VECTOR, module_format_version: "0.10" }],
  ["unknown-version", { ...VECTOR, module_format_version: "0.0" }],
];

/** The invalid examples: the name, the place their first line names, and the manifest. */
const INVALID: readonly (readonly [string, string, object])[] = [
  [
    "age-category-twice",
    "#/audience/age_categories",
    { ...PUZZLES, audience: { age_categories: ["under_13", "under_13"] } },
  ],
  ["author-without-name", "#/authors/0", { ...PUZZLES, authors: [{}] }],
  [
    "band-grade-thirteen",
    "#/bands/0/grades/1",
    { ...GRADE_3, bands: [{ ...BAND_3, grades: [3, 13] }] },
  ],
  ["band-without-title", "#/bands/0", { ...GRADE_3, bands: [{ id: "grade-3", grades: [3] }] }],
  [
    "dependency-twice",
    "#/dependencies",
    { ...PUZZLES, dependencies: ["core.fractions-of-a-whole", "core.fractions-of-a-whole"] },
  ],
  [
    "dependency-with-subject",
    "#/dependencies/0",
    { ...OPTICS, dependencies: ["core.math.linear-equations"] },
  ],
  ["device-name-in-id", "#/id", { ...PUZZLES, id: "novatrail/con" }],
  [
    "digit-height-zero",
    "#/canvas/digit_height",
    { ...GRADE_3, bands: [BAND_3], canvas: { digit_height: 0 } },
  ],
  ["empty-canvas", "#/canvas", { ...GRADE_3, canvas: {} }],
  [
    "empty-dependencies",
    "#/dependencies",
    { ...PUZZLES, id: GRADE_3.id, title: GRADE_3.title, dependencies: [] },
  ],
  [
    "format-version-as-number",
    "#/module_format_version",
    { ...PUZZLES, module_format_version: 0.3 },
  ],
  [
    "grade-zero",
    "#/audience/grades/0",
    { ...GRADE_3, audience: { age_categories: ["under_13"], grades: [0] } },
  ],
  ["id-without-publisher", "#/id", { ...PUZZLES, id: "number-puzzles" }],
  [
    "language-in-capitals",
    "#/languages/explanation",
    { ...PUZZLES, languages: { explanation: "EN" } },
  ],
  // No license: a field left out by undefined is no field, as the element reads it.
  ["missing-license", "#", { ...PUZZLES, license: undefined }],
  [
    "no-age-category",
    "#/audience/age_categories",
    { ...PUZZLES, audience: { age_categories: [] } },
  ],
  [
    "one-rung-template",
    "#/rung_templates",
    {
      ...PUZZLES,
      id: "example/one-rung-template",
      title: "One rung template",
      rung_templates: RUNG_TEMPLATES.slice(0, 1),
    },
  ],
  ["pre-release-version", "#/version", { ...PUZZLES, version: "1.0.0-beta.1" }],
  ["presentation-style", "#", { ...PUZZLES, presentation_style: "playful" }],
  [
    "rung-templates-alike",
    "#/rung_templates",
    {
      ...PUZZLES,
      id: "example/rung-templates-alike",
      title: "Rung templates alike",
      rung_templates: [RUNG_TEMPLATES[0], RUNG_TEMPLATES[0]],
    },
  ],
  [
    "translations-empty",
    "#/languages/translations",
    {
      ...GRADE_3,
      id: "example/no-translations",
      title: "A module with an empty list of translations",
      bands: [BAND_3],
      languages: { explanation: "en", translations: [] },
    },
  ],
  ["unknown-dependency", "#/dependencies/0", { ...PUZZLES, dependencies: ["core.long-division"] }],
  ["unknown-subject", "#/subject", { ...PUZZLES, subject: "chemistry" }],
];

test("a valid example of the format gives the height of a digit, 24 unless given, and the explanation language", {
  timeout: EVERY_VECTOR,
}, () => {
  for (const [name, manifest, settings] of VALID) {
    expect(settingsOf(manifest), name).toEqual(settings);
  }
  expect(settingsOf(moduleManifest({ digit_height: 48, explanation: "ru" }))).toEqual({
    digit: 48,
    lang: "ru",
  });
});

test("an invalid example is a TypeError at its place when the element reads it, and passes when it does not", {
  timeout: EVERY_VECTOR,
}, () => {
  let refused = 0;
  for (const [name, place, manifest] of INVALID) {
    if (!READ.some((read) => place.startsWith(read))) {
      // What a manifest may hold is module-kit's to check: the element reads three fields.
      expect(() => settingsOf(manifest), name).not.toThrow();
      continue;
    }
    const message = refusal(() => settingsOf(manifest));
    expect(under(message, pathOf(place, "manifest")), `${name}: ${message}`).toBe(true);
    refused++;
  }
  expect(refused).toBe(4);
});

test("without a manifest the digits are 24 px, as without the field, and the statement is in the element's own language", () => {
  expect(settingsOf(undefined)).toBe(NO_MANIFEST);
  expect(NO_MANIFEST).toEqual({ digit: 24, lang: undefined });
});

test("a manifest of a format version the element does not read is a TypeError, as the format's window of versions has it", () => {
  // Each with the version as the reason names it: a string in quotes, so that the number 0.1 reads
  // apart from the version the element takes.
  const cases: readonly (readonly [string, unknown, string])[] = [
    ...VERSIONS.map(([name, manifest]): readonly [string, unknown, string] => [
      name,
      manifest,
      `"${manifest.module_format_version}"`,
    ]),
    ["1.0", { ...PUZZLES, module_format_version: "1.0" }, '"1.0"'],
    ["0.11.0", { ...PUZZLES, module_format_version: "0.11.0" }, '"0.11.0"'],
    ["the number 0.1", { ...PUZZLES, module_format_version: 0.1 }, "0.1"],
    ["no version", { ...PUZZLES, module_format_version: undefined }, "undefined"],
  ];
  for (const [name, manifest, said] of cases) {
    expect(
      refusal(() => settingsOf(manifest)),
      name,
    ).toBe(
      `manifest.module_format_version: "0.11", the version of the module format the element reads, not ${said}`,
    );
  }
});

test("a value the element reads that the schema refuses is a TypeError that names its field", () => {
  const wrong: [unknown, RegExp][] = [
    [null, /^manifest: an object, not null$/],
    [[], /^manifest: an object/],
    [{ ...PUZZLES, languages: undefined }, /^manifest\.languages: an object, not undefined$/],
    ...["en-us", "EN", "english", "e", "", "en_GB", "zh-hans", 7].map(
      (explanation): [unknown, RegExp] => [
        { ...PUZZLES, languages: { explanation } },
        /^manifest\.languages\.explanation: a language tag/,
      ],
    ),
    [{ ...PUZZLES, canvas: null }, /^manifest\.canvas: an object, not null$/],
    [
      { ...PUZZLES, canvas: {} },
      /^manifest\.canvas: the settings of the module's canvas, at least one, not \{\}$/,
    ],
    [{ ...PUZZLES, canvas: { digit_height: undefined } }, /^manifest\.canvas: the settings/],
    [
      { ...PUZZLES, canvas: { digitHeight: 48 } },
      /^manifest\.canvas\.digitHeight: no field of a module's canvas settings$/,
    ],
    ...[0, 257, 32.5, "32", null].map((digit_height): [unknown, RegExp] => [
      { ...PUZZLES, canvas: { digit_height } },
      /^manifest\.canvas\.digit_height: a whole number from 1 to 256, not /,
    ]),
  ];
  for (const [value, message] of wrong) {
    expect(() => settingsOf(value)).toThrow(TypeError);
    expect(() => settingsOf(value)).toThrow(message);
  }
  for (const explanation of ["en", "ru", "zh-Hans", "pt-BR", "es-419", "sr-Latn-RS", "fil"]) {
    expect(settingsOf({ ...PUZZLES, languages: { explanation } }).lang).toBe(explanation);
  }
  expect(settingsOf({ ...PUZZLES, canvas: { digit_height: 1 } }).digit).toBe(1);
  expect(settingsOf({ ...PUZZLES, canvas: { digit_height: 256 } }).digit).toBe(256);
});
