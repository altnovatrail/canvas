import { expect, test } from "vitest";
import { type PageWords, WORDS, wordsFor } from "./texts.js";

// The page's words: a table for each language, chosen by the device's languages, each table with
// the same places as English's.

const english = WORDS.get("en") as PageWords;

test("the device's first language a table has is the page's, looked up by truncating the tag", () => {
  expect(wordsFor(["ru-RU"]).lang).toBe("ru");
  expect(wordsFor(["RU"]).lang).toBe("ru");
  expect(wordsFor(["ru-x-school"]).lang).toBe("ru");
  expect(wordsFor(["de-DE", "ru"]).lang).toBe("ru");
  expect(wordsFor(["en-GB", "ru"]).lang).toBe("en");
});

test("a device with no language of the tables gets English", () => {
  expect(wordsFor([])).toBe(english);
  expect(wordsFor(["de", "fr-CA"])).toBe(english);
  expect(wordsFor(["constructor", "__proto__"])).toBe(english);
});

test("each table is in the language it is kept under", () => {
  expect([...WORDS.keys()]).toEqual(["en", "ru"]);
  for (const [lang, words] of WORDS) expect(words.lang).toBe(lang);
});

/** A word or a phrase with its places filled, by its path in the table. */
type Said = { readonly path: string; readonly text: string; readonly places: number };

/** Every word of a table, each phrase with places filled by marks it must show. */
function said(words: unknown, path = ""): Said[] {
  if (typeof words === "string") return [{ path, text: words, places: 0 }];
  if (typeof words === "function") {
    // A part names its groups as a list; every other place takes a mark of its own.
    const marks = Array.from({ length: words.length }, (_, i) => `<${i}>`);
    const values = path === "texts.part" ? [marks[0], [marks[1]]] : marks;
    return [{ path, text: String(words(...values)), places: words.length }];
  }
  return Object.entries(words as Record<string, unknown>).flatMap(([key, value]) =>
    said(value, path ? `${path}.${key}` : key),
  );
}

test("every table has English's places, each phrase showing every value it is given", () => {
  const shape = said(english).map(({ path, places }) => [path, places]);
  for (const [lang, words] of WORDS) {
    const all = said(words);
    expect(
      all.map(({ path, places }) => [path, places]),
      lang,
    ).toEqual(shape);
    for (const { path, text, places } of all) {
      expect(text.trim(), `${lang} ${path}`).not.toBe("");
      for (let i = 0; i < places; i++) expect(text, `${lang} ${path}`).toContain(`<${i}>`);
    }
  }
});
