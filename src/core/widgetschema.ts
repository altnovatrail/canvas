// The reader of the widget protocol's JSON Schemas on the device: the keywords of JSON Schema
// 2020-12 that the protocol's schemas use, and no other — a schema with a keyword it does not know
// fails as the reader is built, rather than passing every message. A validator that compiles a
// schema into a function at run time needs the page's CSP to allow eval, which app's does not. The
// tests hold it to Ajv on every example of the protocol.

/** A place in a schema: an object of keywords, or true or false. */
type Node = boolean | { readonly [keyword: string]: unknown };

// Keywords that only describe, and never fail a value.
const NOTES = new Set(["$schema", "$id", "$defs", "$comment", "title", "description"]);

// Keywords that check a value, each read by `#check`.
const CHECKS = new Set([
  "$ref",
  "type",
  "const",
  "enum",
  "oneOf",
  "not",
  "properties",
  "required",
  "additionalProperties",
  "propertyNames",
  "minProperties",
  "dependentRequired",
  "unevaluatedProperties",
  "minimum",
  "maximum",
  "exclusiveMinimum",
  "minLength",
  "maxLength",
  "pattern",
  "items",
  "minItems",
  "maxItems",
  "uniqueItems",
]);

// Keywords whose value is one schema.
const ONE_SCHEMA = [
  "not",
  "items",
  "additionalProperties",
  "propertyNames",
  "unevaluatedProperties",
];

/** How deep a message may nest: the protocol's 64 levels of JSON. */
const DEPTH = 64;

/**
 * Whether a value is JSON as the protocol takes it: arrays and objects 64 levels deep at most, the
 * root's the first, and numbers finite.
 */
export function isJson(value: unknown, depth = 0): boolean {
  if (value === null || typeof value === "string" || typeof value === "boolean") return true;
  if (typeof value === "number") return Number.isFinite(value);
  if (depth >= DEPTH) return false;
  if (Array.isArray(value)) {
    // A sparse array's holes are no JSON.
    return (
      Object.keys(value).length === value.length &&
      value.every((item: unknown) => isJson(item, depth + 1))
    );
  }
  return isObject(value) && Object.values(value).every((item) => isJson(item, depth + 1));
}

function isObject(value: unknown): value is { readonly [member: string]: unknown } {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return false;
  const proto: unknown = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function equal(a: unknown, b: unknown): boolean {
  if (a === b) return true;
  if (Array.isArray(a) && Array.isArray(b)) {
    return a.length === b.length && a.every((item, i) => equal(item, b[i]));
  }
  if (isObject(a) && isObject(b)) {
    const keys = Object.keys(a);
    return (
      keys.length === Object.keys(b).length &&
      keys.every((key) => Object.hasOwn(b, key) && equal(a[key], b[key]))
    );
  }
  return false;
}

function typed(value: unknown, type: string): boolean {
  switch (type) {
    case "null":
      return value === null;
    case "boolean":
      return typeof value === "boolean";
    case "string":
      return typeof value === "string";
    case "number":
      return typeof value === "number";
    case "integer":
      return Number.isInteger(value);
    case "array":
      return Array.isArray(value);
    case "object":
      return isObject(value);
    default:
      throw new Error(`the reader of schemas knows no type ${type}`);
  }
}

/** The members of an object that a place evaluated, as unevaluatedProperties reads them; null where it failed. */
type Evaluated = Set<string> | null;

/** Schemas read by their `$id`, which tell whether a value passes a place a reference names. */
export class Schemas {
  readonly #byId = new Map<string, Node>();
  readonly #patterns = new Map<string, RegExp>();

  constructor(schemas: readonly object[]) {
    for (const schema of schemas) {
      const id = (schema as { $id?: unknown }).$id;
      if (typeof id !== "string") throw new Error("a schema read on the device names its $id");
      this.#byId.set(id, schema as Node);
    }
    for (const [id, schema] of this.#byId) this.#known(schema, id, "");
  }

  /**
   * Whether a value passes the place a reference names, an `$id` with a JSON Pointer. A value that
   * is no JSON passes nothing.
   */
  passes(ref: string, value: unknown): boolean {
    if (!isJson(value)) return false;
    const [node, base] = this.#resolve(ref, ref);
    return this.#check(node, base, value) !== null;
  }

  // Every keyword of every place is one this reader reads, every reference leads somewhere, and
  // every pattern compiles.
  #known(node: Node, base: string, at: string): void {
    if (typeof node === "boolean") return;
    for (const [keyword, inner] of Object.entries(node)) {
      const here = `${base}#${at}/${keyword}`;
      if (!NOTES.has(keyword) && !CHECKS.has(keyword)) {
        throw new Error(`the reader of schemas knows no keyword ${keyword}, at ${here}`);
      }
      if (keyword === "$ref") this.#resolve(String(inner), base);
      if (keyword === "pattern") this.#pattern(String(inner));
      if (keyword === "type") for (const type of [inner].flat()) typed(null, String(type));
      if (keyword === "$defs" || keyword === "properties") {
        for (const [name, sub] of Object.entries(inner as object)) {
          this.#known(sub as Node, base, `${at}/${keyword}/${name}`);
        }
      }
      if (keyword === "oneOf") {
        (inner as Node[]).forEach((sub, i) => {
          this.#known(sub, base, `${at}/oneOf/${i}`);
        });
      }
      if (ONE_SCHEMA.includes(keyword)) this.#known(inner as Node, base, `${at}/${keyword}`);
    }
  }

  #pattern(source: string): RegExp {
    let found = this.#patterns.get(source);
    if (found === undefined) {
      found = new RegExp(source, "u");
      this.#patterns.set(source, found);
    }
    return found;
  }

  // The place a reference names, resolved against the $id of the schema it stands in, and the $id
  // of the schema that holds the place. A reference is absolute, a file beside the schema or a
  // fragment of it, as the protocol's schemas write them: the DOM-free part has no URL to lean on.
  #resolve(ref: string, base: string): [Node, string] {
    const at = ref.indexOf("#");
    const address = at < 0 ? ref : ref.slice(0, at);
    const fragment = decodeURIComponent(at < 0 ? "" : ref.slice(at + 1));
    const from = base.split("#")[0] ?? "";
    const id =
      address === ""
        ? from
        : /^[a-z][a-z0-9+.-]*:/i.test(address)
          ? address
          : `${from.slice(0, from.lastIndexOf("/") + 1)}${address}`;
    let node: unknown = this.#byId.get(id);
    if (node === undefined) throw new Error(`no schema read has the $id ${id}`);
    if (fragment !== "") {
      for (const part of fragment.slice(1).split("/")) {
        const name = part.replaceAll("~1", "/").replaceAll("~0", "~");
        node = isObject(node) && Object.hasOwn(node, name) ? node[name] : undefined;
        if (node === undefined) throw new Error(`a reference leads nowhere: ${ref} from ${base}`);
      }
    }
    if (typeof node !== "boolean" && !isObject(node)) {
      throw new Error(`a reference leads to no schema: ${ref} from ${base}`);
    }
    return [node, id];
  }

  // Checks a value at a place: the members of an object it evaluated, or null where it fails.
  #check(node: Node, base: string, value: unknown): Evaluated {
    if (node === true) return new Set();
    if (node === false) return null;
    const evaluated = new Set<string>();
    const take = (inner: Evaluated): boolean => {
      if (inner === null) return false;
      for (const name of inner) evaluated.add(name);
      return true;
    };
    if (node.$ref !== undefined) {
      const [target, targetBase] = this.#resolve(String(node.$ref), base);
      if (!take(this.#check(target, targetBase, value))) return null;
    }
    if (node.type !== undefined && ![node.type].flat().some((t) => typed(value, String(t)))) {
      return null;
    }
    if (node.const !== undefined && !equal(value, node.const)) return null;
    if (node.enum !== undefined && !(node.enum as unknown[]).some((item) => equal(value, item))) {
      return null;
    }
    if (node.oneOf !== undefined) {
      const passed = (node.oneOf as Node[])
        .map((branch) => this.#check(branch, base, value))
        .filter((inner) => inner !== null);
      if (passed.length !== 1 || !take(passed[0] ?? null)) return null;
    }
    if (node.not !== undefined && this.#check(node.not as Node, base, value) !== null) return null;
    if (typeof value === "number" && !this.#number(node, value)) return null;
    if (typeof value === "string" && !this.#string(node, value)) return null;
    if (Array.isArray(value) && !this.#array(node, base, value)) return null;
    if (isObject(value) && !this.#object(node, base, value, evaluated)) return null;
    return evaluated;
  }

  #number(node: Exclude<Node, boolean>, value: number): boolean {
    if (typeof node.minimum === "number" && value < node.minimum) return false;
    if (typeof node.maximum === "number" && value > node.maximum) return false;
    return !(typeof node.exclusiveMinimum === "number" && value <= node.exclusiveMinimum);
  }

  #string(node: Exclude<Node, boolean>, value: string): boolean {
    // A length counts code points, as JSON Schema has it, not the units of UTF-16.
    const length = [...value].length;
    if (typeof node.minLength === "number" && length < node.minLength) return false;
    if (typeof node.maxLength === "number" && length > node.maxLength) return false;
    return !(typeof node.pattern === "string" && !this.#pattern(node.pattern).test(value));
  }

  #array(node: Exclude<Node, boolean>, base: string, value: readonly unknown[]): boolean {
    const items = node.items as Node | undefined;
    if (items !== undefined && value.some((item) => this.#check(items, base, item) === null)) {
      return false;
    }
    if (typeof node.minItems === "number" && value.length < node.minItems) return false;
    if (typeof node.maxItems === "number" && value.length > node.maxItems) return false;
    return !(
      node.uniqueItems === true &&
      value.some((item, i) => value.slice(0, i).some((other) => equal(item, other)))
    );
  }

  #object(
    node: Exclude<Node, boolean>,
    base: string,
    value: { readonly [member: string]: unknown },
    evaluated: Set<string>,
  ): boolean {
    const names = Object.keys(value);
    const properties = (node.properties ?? {}) as { readonly [name: string]: Node };
    for (const name of names) {
      if (Object.hasOwn(properties, name)) {
        if (this.#check(properties[name] as Node, base, value[name]) === null) return false;
        evaluated.add(name);
      } else if (node.additionalProperties !== undefined) {
        const rest = node.additionalProperties as Node;
        if (this.#check(rest, base, value[name]) === null) return false;
        evaluated.add(name);
      }
      if (
        node.propertyNames !== undefined &&
        this.#check(node.propertyNames as Node, base, name) === null
      ) {
        return false;
      }
    }
    for (const name of (node.required ?? []) as string[]) {
      if (!Object.hasOwn(value, name)) return false;
    }
    if (typeof node.minProperties === "number" && names.length < node.minProperties) return false;
    for (const [name, needs] of Object.entries(node.dependentRequired ?? {})) {
      if (
        Object.hasOwn(value, name) &&
        !(needs as string[]).every((n) => Object.hasOwn(value, n))
      ) {
        return false;
      }
    }
    if (node.unevaluatedProperties !== undefined) {
      const rest = node.unevaluatedProperties as Node;
      for (const name of names) {
        if (evaluated.has(name)) continue;
        if (this.#check(rest, base, value[name]) === null) return false;
        evaluated.add(name);
      }
    }
    return true;
  }
}
