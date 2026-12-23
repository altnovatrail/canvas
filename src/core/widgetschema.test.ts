import common from "@altnovatrail/spec/widget-protocol/schemas/common.schema.json" with {
  type: "json",
};
import envelope from "@altnovatrail/spec/widget-protocol/schemas/envelope.schema.json" with {
  type: "json",
};
import toHost from "@altnovatrail/spec/widget-protocol/schemas/to-host.schema.json" with {
  type: "json",
};
import { Ajv2020 } from "ajv/dist/2020.js";
import { describe, expect, test } from "vitest";
import { EVERY_VECTOR } from "./budget.fixture.js";
import { isJson, Schemas } from "./widgetschema.js";

const ajv = new Ajv2020({ strict: false, allErrors: false });
for (const schema of [envelope, common, toHost]) ajv.addSchema(schema);
const TO_HOST = toHost.$id;
const ENVELOPE = envelope.$id;
const reader = new Schemas([envelope, common, toHost]);

const part = {
  id: "B3",
  label: "Cell B3",
  box: { x: 40, y: 80, width: 40, height: 40 },
  changed: 1,
};
const outlined = {
  ...part,
  outline: [
    [
      { x: 40, y: 80 },
      { x: 80, y: 80 },
      { x: 60, y: 120 },
    ],
  ],
};

/** Messages a widget may send, each of every definition the host receives. */
const VALID: readonly unknown[] = [
  {
    jsonrpc: "2.0",
    id: 1,
    result: {
      protocol: "1.2",
      kind: "cards",
      kind_version: "1.0",
      version: 0,
      parts: [part],
      size: { ratio: 1.5 },
    },
  },
  { jsonrpc: "2.0", id: "a", result: { outcome: "done", version: 2, value: { any: [1, null] } } },
  { jsonrpc: "2.0", id: 3, result: { outcome: "done", version: 2 } },
  { jsonrpc: "2.0", id: 3, result: { outcome: "refused", version: 2, reason: "no-part" } },
  { jsonrpc: "2.0", id: 3, result: { outcome: "stale", version: 4 } },
  { jsonrpc: "2.0", id: 3, error: { code: -32602, message: "bad params" } },
  { jsonrpc: "2.0", id: null, error: { code: -32600, message: "unreadable" } },
  {
    jsonrpc: "2.0",
    method: "state",
    params: { version: 1, state: { a: 1 }, event: { by: "learner", move: { choose: "A" } } },
  },
  {
    jsonrpc: "2.0",
    method: "state",
    params: { version: 2, state: [], event: { by: "tutor", rewind: "undo" } },
  },
  {
    jsonrpc: "2.0",
    method: "state",
    params: { version: 3, state: null, event: { by: "walkthrough", step: 2, option: 1 } },
  },
  {
    jsonrpc: "2.0",
    method: "parts",
    params: { version: 1, parts: [part, { ...outlined, id: "C" }] },
  },
  { jsonrpc: "2.0", method: "parts", params: { version: 1, moving: true } },
  { jsonrpc: "2.0", method: "parts", params: { version: 1, parts: [] } },
  { jsonrpc: "2.0", method: "size", params: { version: 0, size: { width: 300, height: 200 } } },
  {
    jsonrpc: "2.0",
    method: "failed",
    params: { version: 0, code: "kind-error", message: "it threw" },
  },
];

/** Each valid message broken one way: a member missing, added, of another type or out of bounds. */
function broken(message: unknown): unknown[] {
  const out: unknown[] = [];
  const walk = (value: unknown, set: (v: unknown) => unknown): void => {
    if (Array.isArray(value)) {
      out.push(set([...value, 1]), set(value.slice(1)), set({}));
      value.forEach((item, i) => {
        walk(item, (v) => set(value.map((x, j) => (j === i ? v : x))));
      });
      return;
    }
    if (typeof value === "object" && value !== null) {
      out.push(set({ ...value, extra: 1 }), set([]));
      for (const key of Object.keys(value)) {
        const { [key]: _, ...rest } = value as Record<string, unknown>;
        out.push(set(rest));
        walk((value as Record<string, unknown>)[key], (v) => set({ ...value, [key]: v }));
      }
      return;
    }
    out.push(set(null), set("x"), set(-1), set(1.5), set(true), set(""), set(2 ** 60));
  };
  walk(message, (v) => v);
  return out;
}

describe("the reader of the protocol's schemas", () => {
  test("takes every message a widget may send, as Ajv does", { timeout: EVERY_VECTOR }, () => {
    for (const message of VALID) {
      expect(ajv.validate(TO_HOST, message), JSON.stringify(message)).toBe(true);
      expect(reader.passes(TO_HOST, message), JSON.stringify(message)).toBe(true);
      expect(reader.passes(ENVELOPE, message)).toBe(true);
    }
  });

  test("agrees with Ajv on every message broken from them", { timeout: EVERY_VECTOR }, () => {
    let refused = 0;
    for (const message of VALID.flatMap(broken)) {
      const expected = ajv.validate(TO_HOST, message);
      expect(reader.passes(TO_HOST, message), JSON.stringify(message)).toBe(expected);
      expect(reader.passes(ENVELOPE, message), JSON.stringify(message)).toBe(
        ajv.validate(ENVELOPE, message),
      );
      if (!expected) refused++;
    }
    // Most of them break the message: the comparison is no comparison of messages that pass.
    expect(refused).toBeGreaterThan(500);
  });

  test("counts a string's length in code points, as JSON Schema does", () => {
    const failed = (message: string) => ({
      jsonrpc: "2.0",
      method: "failed",
      params: { version: 0, code: "kind-error", message },
    });
    // 500 code points, 1000 units of UTF-16.
    expect(reader.passes(TO_HOST, failed("😀".repeat(500)))).toBe(true);
    expect(reader.passes(TO_HOST, failed("😀".repeat(501)))).toBe(false);
  });

  test("takes nothing that is no JSON", () => {
    expect(isJson({ a: [1, "b", null, true] })).toBe(true);
    expect(isJson(Number.NaN)).toBe(false);
    expect(isJson(undefined)).toBe(false);
    expect(isJson(new Date())).toBe(false);
    // biome-ignore lint/suspicious/noSparseArray: a hole is what is checked
    expect(isJson([1, , 2])).toBe(false);
    expect(isJson(Object.create(null))).toBe(true);
    // 64 levels of arrays, and one more.
    let deep: unknown = 1;
    for (let i = 0; i < 64; i++) deep = [deep];
    expect(isJson(deep)).toBe(true);
    expect(isJson([deep])).toBe(false);
    expect(isJson({ a: deep })).toBe(false);
    expect(
      reader.passes(TO_HOST, {
        jsonrpc: "2.0",
        method: "size",
        params: { version: Number.POSITIVE_INFINITY },
      }),
    ).toBe(false);
  });

  test("refuses as it is built a schema with a keyword, a type or a reference it cannot read", () => {
    const id = "https://example.invalid/s.json";
    expect(() => new Schemas([{ $id: id, if: true }])).toThrow(/no keyword if/);
    expect(() => new Schemas([{ $id: id, type: "decimal" }])).toThrow(/no type decimal/);
    expect(() => new Schemas([{ $id: id, $ref: "#/$defs/none" }])).toThrow(/leads nowhere/);
    expect(() => new Schemas([{ $id: id, $ref: "other.json" }])).toThrow(/no schema read/);
    expect(() => new Schemas([{ $id: id, $defs: { a: 1 }, $ref: "#/$defs/a" }])).toThrow(
      /no schema/,
    );
    expect(() => new Schemas([{ title: "no id" }])).toThrow(/\$id/);
  });

  test("reads true and false, not, uniqueItems, minProperties and enum", () => {
    const id = "https://example.invalid/t.json";
    const schemas = new Schemas([
      {
        $id: id,
        $defs: {
          yes: true,
          no: false,
          notString: { not: { type: "string" } },
          unique: { type: "array", items: true, uniqueItems: true },
          some: { type: "object", minProperties: 1 },
          colour: { enum: ["red", { r: 1 }] },
          size: { type: "object", dependentRequired: { width: ["height"] } },
        },
      },
    ]);
    expect(schemas.passes(`${id}#/$defs/yes`, 1)).toBe(true);
    expect(schemas.passes(`${id}#/$defs/no`, 1)).toBe(false);
    expect(schemas.passes(`${id}#/$defs/notString`, 1)).toBe(true);
    expect(schemas.passes(`${id}#/$defs/notString`, "a")).toBe(false);
    expect(schemas.passes(`${id}#/$defs/unique`, [{ a: [1] }, { a: [2] }])).toBe(true);
    expect(schemas.passes(`${id}#/$defs/unique`, [{ a: [1] }, { a: [1] }])).toBe(false);
    expect(schemas.passes(`${id}#/$defs/some`, {})).toBe(false);
    expect(schemas.passes(`${id}#/$defs/colour`, { r: 1 })).toBe(true);
    expect(schemas.passes(`${id}#/$defs/colour`, { r: 1, g: 2 })).toBe(false);
    expect(schemas.passes(`${id}#/$defs/size`, { width: 1 })).toBe(false);
    expect(schemas.passes(`${id}#/$defs/size`, { width: 1, height: 2 })).toBe(true);
  });
});
