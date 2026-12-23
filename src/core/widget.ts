// The host's side of the widget protocol with no DOM: what it sends a widget, how it reads each
// message the widget sends — JSON, the envelope, the schema of the messages the host receives, and
// the protocol's order and versions —, and what each comes to for the element: the widget ready, a
// state, its parts, its size, an answer to a call, or the widget failed. The element owns the iframe,
// the port and the clock, and lays what this gives.

import common from "@altnovatrail/spec/widget-protocol/schemas/common.schema.json" with {
  type: "json",
};
import envelope from "@altnovatrail/spec/widget-protocol/schemas/envelope.schema.json" with {
  type: "json",
};
import toHost from "@altnovatrail/spec/widget-protocol/schemas/to-host.schema.json" with {
  type: "json",
};
import toWidget from "@altnovatrail/spec/widget-protocol/schemas/to-widget.schema.json" with {
  type: "json",
};
import { Schemas } from "./widgetschema.js";

/** The protocol version this host speaks: it loads a bundle of 1.0 up to it, and no other. */
export const HOST_PROTOCOL = Object.freeze({ major: 1, minor: 6 });

/**
 * How long the host waits for `ready`, in ms from the moment the iframe goes into the page, though
 * the widget took the port: the protocol asks at least five seconds, and a phone that opens a
 * lesson while it loads other things can take more.
 */
export const READY_WITHIN = 10_000;

const BASE = "https://altnovatrail.github.io/spec/widget-protocol/";
const schemas = new Schemas([envelope, common, toHost, toWidget]);
const versionOf = (schema: { readonly $id: string }): string =>
  schema.$id.slice(BASE.length).split("/")[0] ?? "";
/** The ref of the messages the host receives, by the schemas' own version. */
const TO_HOST = `${BASE}${versionOf(toHost)}/to-host.schema.json`;
const ENVELOPE = `${BASE}${versionOf(envelope)}/envelope.schema.json`;
const TO_WIDGET = `${BASE}${versionOf(toWidget)}/to-widget.schema.json`;

/**
 * Whether a message is one the host may send by the protocol's schema: the element checks what the
 * consumer gives — a widget's `init`, a view, a call — before it sends anything, and a consumer's
 * mistake is a TypeError in its own code, not a widget that fails.
 */
export function sendable(message: unknown): boolean {
  return schemas.passes(TO_WIDGET, message);
}

/** A call's message as a check of what the consumer gave: its version and batch any the host may give. */
export function callable(handle: unknown, args: unknown): boolean {
  return sendable(request(0, "call", { handle, arguments: args, version: 0, batch: 0 }));
}

/** A view's message as a check of what the consumer gave. */
export function viewable(view: unknown): boolean {
  return sendable({ jsonrpc: "2.0", method: "view", params: view });
}

/** Whether the host loads a bundle that speaks `protocol`: of its major version, no later minor. */
export function speaks(protocol: unknown): boolean {
  if (typeof protocol !== "string") return false;
  const found = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/.exec(protocol);
  if (found === null) return false;
  return Number(found[1]) === HOST_PROTOCOL.major && Number(found[2]) <= HOST_PROTOCOL.minor;
}

/**
 * Whether a bundle of `protocol` is told whether the learner makes moves on it, `learner_moves`:
 * one of 1.4 or later alone. `protocol` is one the host speaks.
 */
export function takesLearnerMoves(protocol: string): boolean {
  return Number(protocol.split(".")[1]) >= 4;
}

/**
 * Whether a bundle of `protocol` is told the text language, `text_language`, in which it lays its
 * own words: one of 1.5 or later alone. `protocol` is one the host speaks.
 */
export function takesTextLanguage(protocol: string): boolean {
  return Number(protocol.split(".")[1]) >= 5;
}

/**
 * Whether `init` holds nothing that a bundle of `protocol` lacks: a step of a segment that hides
 * parts, `hidden`, goes to a bundle of 1.3 or later alone, `learner_moves` to one of 1.4 or
 * later and `text_language` to one of 1.5 or later, as the host speaks to a bundle in its own
 * version. `protocol` is one the host speaks.
 */
export function fitsVersion(protocol: string, params: InitParams): boolean {
  if (params.learner_moves !== undefined && !takesLearnerMoves(protocol)) return false;
  if (params.text_language !== undefined && !takesTextLanguage(protocol)) return false;
  const minor = Number(protocol.split(".")[1]);
  if (minor >= 3) return true;
  const steps = (params.segment as { readonly steps?: unknown } | undefined)?.steps;
  return !(
    Array.isArray(steps) &&
    steps.some((step: unknown) => typeof step === "object" && step !== null && "hidden" in step)
  );
}

/** A rectangle in a frame's units: its left and top edges, its width and height. */
export interface WidgetBox {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
}

/** A point of an outline, in a frame's units. */
export interface WidgetPoint {
  readonly x: number;
  readonly y: number;
}

/** A part of the widget as the protocol has it: its ID, label, box, outline and last change. */
export interface WidgetPart {
  readonly id: string;
  readonly label: string;
  readonly box: WidgetBox;
  readonly outline?: readonly (readonly WidgetPoint[])[];
  readonly changed: number;
}

/** The size the widget asks for: its proportions, width over height, or its height at a width. */
export type WidgetSize =
  { readonly ratio: number } | { readonly width: number; readonly height: number };

/** What `init` carries, but the protocol version, which is the bundle's. */
export interface InitParams {
  readonly scene?: unknown;
  readonly segment?: unknown;
  readonly mode: "child" | "grown_up";
  readonly seed: string;
  readonly language: string;
  readonly text_language?: string;
  readonly theme: "light" | "dark";
  readonly reduced_motion: boolean;
  readonly learner_moves?: boolean;
  readonly resume?: unknown;
}

/** What a message of the widget came to, for the element to lay. */
export type Effect =
  | { readonly kind: "ready"; readonly parts: readonly WidgetPart[]; readonly size: WidgetSize }
  | {
      readonly kind: "state";
      readonly version: number;
      readonly state: unknown;
      readonly event: { readonly [member: string]: unknown };
    }
  | { readonly kind: "parts"; readonly parts: readonly WidgetPart[] }
  | { readonly kind: "moving" }
  | { readonly kind: "size"; readonly size: WidgetSize }
  | { readonly kind: "answer"; readonly id: number; readonly outcome: CallOutcome }
  | { readonly kind: "fail"; readonly code: string };

/** What a call came to: as the widget answered it, or "unsent". */
export type CallOutcome =
  | { readonly outcome: "done"; readonly version: number; readonly value?: unknown }
  | { readonly outcome: "refused"; readonly version: number; readonly reason: string }
  | { readonly outcome: "stale"; readonly version: number }
  | { readonly outcome: "unsent" };

/** Where the session stands, as the element's `widgetStatus` tells it. */
export type SessionStatus = "loading" | "ready" | "failed" | "closed";

type Message = { readonly [member: string]: unknown };

/**
 * One widget's session, from `init` to its end: the messages to send, and what each message the
 * widget sends comes to. It sends nothing once the widget failed or was closed, and takes nothing.
 */
export class WidgetSession {
  #status: SessionStatus = "loading";
  #version: number;
  #nextId = 1;
  #nextBatch = 0;
  /** The requests sent and not yet answered: their IDs, `init`'s among them. */
  readonly #pending = new Set<number>();
  readonly #initId: number;
  readonly #protocol: string;
  readonly #kind: string;
  readonly #kindVersion: string;
  readonly #init: Message;

  constructor(
    bundle: { readonly protocol: string; readonly kind: string; readonly kind_version: string },
    params: InitParams,
  ) {
    if (!speaks(bundle.protocol)) throw new Error(`a bundle of protocol ${bundle.protocol}`);
    if (!fitsVersion(bundle.protocol, params)) {
      throw new Error(`an init with what a bundle of protocol ${bundle.protocol} lacks`);
    }
    this.#protocol = bundle.protocol;
    this.#kind = bundle.kind;
    this.#kindVersion = bundle.kind_version;
    const resumed = params.resume as { readonly version?: unknown } | undefined;
    this.#version = typeof resumed?.version === "number" ? resumed.version : 0;
    this.#initId = this.#id();
    this.#init = request(this.#initId, "init", { protocol: bundle.protocol, ...params });
  }

  get status(): SessionStatus {
    return this.#status;
  }

  /** The state's version now: 0, or the one `init` brought back, till the widget changes it. */
  get version(): number {
    return this.#version;
  }

  /** The `init` request, to send once the widget took the port. */
  get init(): Message {
    return this.#init;
  }

  /** A notification to the widget, while it is ready; none before, as a widget drops those. */
  notify(method: "mode" | "settings" | "view", params: Message): Message | undefined {
    if (this.#status !== "ready") return undefined;
    return { jsonrpc: "2.0", method, params };
  }

  /** A new batch's number: never twice for one widget. */
  batch(): number {
    return this.#nextBatch++;
  }

  /** A `call` of one handle, on the reply's version, in a batch, and its ID to wait on; none unless ready. */
  call(
    handle: string,
    args: Message,
    version: number,
    batch: number,
  ): { readonly id: number; readonly message: Message } | undefined {
    if (this.#status !== "ready") return undefined;
    const id = this.#id();
    const message = request(id, "call", { handle, arguments: args, version, batch });
    return { id, message };
  }

  /** The widget failed by the host's own word: its time for `ready` ran out, or its iframe loaded again. */
  fail(code: "silent" | "navigated"): Effect | undefined {
    if (this.#status === "failed" || this.#status === "closed") return undefined;
    if (code === "silent" && this.#status !== "loading") return undefined;
    return this.#failed(code);
  }

  /** The widget closed at once, as a withdrawn bundle's: nothing more is sent or taken. */
  close(): void {
    if (this.#status === "failed") return;
    this.#status = "closed";
    this.#pending.clear();
  }

  /** What one message the widget sent comes to: nothing where the session has ended. */
  receive(data: unknown): Effect[] {
    if (this.#status === "failed" || this.#status === "closed") return [];
    // JSON first, then the envelope, then the messages the host receives: the widget is code under
    // review, and a host that read past a broken message could take a state the check cannot read.
    if (!schemas.passes(ENVELOPE, data) || !schemas.passes(TO_HOST, data)) {
      return [this.#failed("refused")];
    }
    const message = data as Message;
    if ("id" in message) return this.#answer(message);
    const params = message.params as Message;
    // A widget that cannot go on says so in its own code, before ready too.
    if (message.method === "failed") return [this.#failed(String(params.code))];
    // Nothing else comes before ready.
    if (this.#status !== "ready") return [this.#failed("refused")];
    switch (message.method) {
      case "state":
        return this.#state(params);
      case "parts":
        return this.#parts(params);
      default:
        // size, the one notification left.
        if (params.version !== this.#version) return [this.#failed("refused")];
        return [{ kind: "size", size: params.size as WidgetSize }];
    }
  }

  #id(): number {
    const id = this.#nextId++;
    this.#pending.add(id);
    return id;
  }

  #failed(code: string): Effect {
    this.#status = "failed";
    this.#pending.clear();
    return { kind: "fail", code };
  }

  #answer(message: Message): Effect[] {
    const id = message.id;
    // An answer to no request the host sent, or to one answered already.
    if (typeof id !== "number" || !this.#pending.has(id)) return [this.#failed("refused")];
    this.#pending.delete(id);
    const result = message.result as Message | undefined;
    const error = message.error as { readonly code: number } | undefined;
    if (id === this.#initId) {
      if (error !== undefined) return [this.#failed(`rpc:${error.code}`)];
      if (result === undefined || !("parts" in result)) return [this.#failed("refused")];
      const parts = result.parts as readonly WidgetPart[];
      const fits =
        result.protocol === this.#protocol &&
        result.kind === this.#kind &&
        result.kind_version === this.#kindVersion &&
        result.version === this.#version &&
        partsFit(parts, this.#version);
      if (!fits) return [this.#failed("refused")];
      this.#status = "ready";
      return [{ kind: "ready", parts, size: result.size as WidgetSize }];
    }
    // Before ready only init is answered: no call was sent.
    if (error !== undefined) {
      const outcome = { outcome: "refused", version: this.#version, reason: `rpc:${error.code}` };
      return [{ kind: "answer", id, outcome } as Effect];
    }
    if (result === undefined || !("outcome" in result) || result.version !== this.#version) {
      return [this.#failed("refused")];
    }
    return [{ kind: "answer", id, outcome: result as CallOutcome }];
  }

  #state(params: Message): Effect[] {
    if (params.version !== this.#version + 1) return [this.#failed("refused")];
    this.#version = params.version;
    const event = params.event as { readonly [member: string]: unknown };
    return [{ kind: "state", version: this.#version, state: params.state, event }];
  }

  #parts(params: Message): Effect[] {
    if (params.version !== this.#version) return [this.#failed("refused")];
    if (params.moving === true) return [{ kind: "moving" }];
    const parts = params.parts as readonly WidgetPart[];
    if (!partsFit(parts, this.#version)) return [this.#failed("refused")];
    return [{ kind: "parts", parts }];
  }
}

function request(
  id: number,
  method: string,
  params: { readonly [member: string]: unknown },
): Message {
  return { jsonrpc: "2.0", id, method, params };
}

/**
 * Whether a widget's parts are what a host may read marks against: no part changed after the
 * message's version, each ID once, and every polygon of an outline within its part's box, of an
 * area above 0 and overlapping none of the others; polygons that share a side or a corner do not
 * overlap, as the faces of a cube in sight.
 */
function partsFit(parts: readonly WidgetPart[], version: number): boolean {
  const ids = new Set<string>();
  for (const part of parts) {
    if (part.changed > version || ids.has(part.id)) return false;
    ids.add(part.id);
    const { x, y, width, height } = part.box;
    for (const polygon of part.outline ?? []) {
      const inside = polygon.every(
        (p) => p.x >= x && p.x <= x + width && p.y >= y && p.y <= y + height,
      );
      if (!inside || areaOf(polygon) <= 0) return false;
    }
    const polygons = part.outline ?? [];
    for (let i = 0; i < polygons.length; i++) {
      for (let j = i + 1; j < polygons.length; j++) {
        if (overlap(polygons[i] as readonly WidgetPoint[], polygons[j] as readonly WidgetPoint[])) {
          return false;
        }
      }
    }
  }
  return true;
}

/** The sign of the turn from a to b to c: above 0 left, below 0 right, 0 on one line. */
function turn(a: WidgetPoint, b: WidgetPoint, c: WidgetPoint): number {
  return (b.x - a.x) * (c.y - a.y) - (b.y - a.y) * (c.x - a.x);
}

/** Whether a point lies on the segment from a to b, its ends too. */
function onSegment(p: WidgetPoint, a: WidgetPoint, b: WidgetPoint): boolean {
  return (
    turn(a, b, p) === 0 &&
    Math.min(a.x, b.x) <= p.x &&
    p.x <= Math.max(a.x, b.x) &&
    Math.min(a.y, b.y) <= p.y &&
    p.y <= Math.max(a.y, b.y)
  );
}

/** The sides of a polygon, each from a corner to the next. */
function sidesOf(polygon: readonly WidgetPoint[]): [WidgetPoint, WidgetPoint][] {
  return polygon.map((p, i) => [p, polygon[(i + 1) % polygon.length] as WidgetPoint]);
}

/** Whether a point lies within a polygon and not on its sides, by the even–odd rule. */
function strictlyIn(p: WidgetPoint, polygon: readonly WidgetPoint[]): boolean {
  let inside = false;
  for (const [a, b] of sidesOf(polygon)) {
    if (onSegment(p, a, b)) return false;
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/**
 * A point within a polygon, off its sides: the middle of an ear, a corner whose triangle with its
 * two neighbours turns as the polygon does and holds no other corner — every simple polygon has one.
 */
function interiorOf(polygon: readonly WidgetPoint[]): WidgetPoint | undefined {
  const n = polygon.length;
  let twice = 0;
  for (const [a, b] of sidesOf(polygon)) twice += a.x * b.y - b.x * a.y;
  for (let i = 0; i < n; i++) {
    const a = polygon[(i + n - 1) % n] as WidgetPoint;
    const b = polygon[i] as WidgetPoint;
    const c = polygon[(i + 1) % n] as WidgetPoint;
    if (turn(a, b, c) * twice <= 0) continue;
    const middle = { x: (a.x + b.x + c.x) / 3, y: (a.y + b.y + c.y) / 3 };
    if (strictlyIn(middle, polygon)) return middle;
  }
  return undefined;
}

/**
 * Whether two polygons overlap in more than their sides: two sides cross, a corner of one lies
 * within the other, or a point within one lies within the other, as of two polygons the same.
 */
function overlap(p: readonly WidgetPoint[], q: readonly WidgetPoint[]): boolean {
  for (const [a, b] of sidesOf(p)) {
    for (const [c, d] of sidesOf(q)) {
      const crosses = turn(a, b, c) * turn(a, b, d) < 0 && turn(c, d, a) * turn(c, d, b) < 0;
      if (crosses) return true;
    }
  }
  if (p.some((point) => strictlyIn(point, q)) || q.some((point) => strictlyIn(point, p))) {
    return true;
  }
  const inP = interiorOf(p);
  const inQ = interiorOf(q);
  return (inP !== undefined && strictlyIn(inP, q)) || (inQ !== undefined && strictlyIn(inQ, p));
}

/** A polygon's area by the shoelace formula, as its absolute value. */
function areaOf(polygon: readonly WidgetPoint[]): number {
  let twice = 0;
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i] as WidgetPoint;
    const b = polygon[(i + 1) % polygon.length] as WidgetPoint;
    twice += a.x * b.y - b.x * a.y;
  }
  return Math.abs(twice) / 2;
}

/** The panel's height for a width, both in the same units, by the size the widget asks for. */
export function panelHeight(size: WidgetSize, width: number): number {
  if ("ratio" in size) return width / size.ratio;
  return (size.height * width) / size.width;
}

/**
 * A part of the widget in the tracing paper's frame: its box and outline from the widget's CSS
 * pixels into the paper's units — `unit` of them to a pixel — from the panel's corner at `left`,
 * `top` on the paper.
 */
export interface PaperPart {
  readonly id: string;
  readonly label: string;
  readonly box: WidgetBox;
  readonly outline?: readonly (readonly WidgetPoint[])[];
  readonly changed: number;
}

/** The widget's parts in the paper's frame, its panel at `left`, `top`, `unit` paper units a pixel. */
export function partsOnPaper(
  parts: readonly WidgetPart[],
  panel: { readonly left: number; readonly top: number; readonly unit: number },
): readonly PaperPart[] {
  const { left, top, unit } = panel;
  const point = (p: WidgetPoint): WidgetPoint =>
    Object.freeze({ x: left + p.x * unit, y: top + p.y * unit });
  return Object.freeze(
    parts.map((part) =>
      Object.freeze({
        id: part.id,
        label: part.label,
        box: Object.freeze({
          x: left + part.box.x * unit,
          y: top + part.box.y * unit,
          width: part.box.width * unit,
          height: part.box.height * unit,
        }),
        ...(part.outline === undefined
          ? {}
          : { outline: Object.freeze(part.outline.map((p) => Object.freeze(p.map(point)))) }),
        changed: part.changed,
      }),
    ),
  );
}

/**
 * Whether a point lies within a polygon: a ray from it to the right crosses its sides an odd number
 * of times, a side crossed when one end is above the point and the other is not, so that a ray
 * through a corner or along a side counts the same in every engine.
 */
function within(p: WidgetPoint, polygon: readonly WidgetPoint[]): boolean {
  let inside = false;
  for (const [a, b] of sidesOf(polygon)) {
    if (a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x) {
      inside = !inside;
    }
  }
  return inside;
}

/** Whether a part holds a point on the paper: within a polygon of its outline, or else its box. */
function partHolds(part: PaperPart, point: WidgetPoint): boolean {
  if (part.outline !== undefined) {
    return part.outline.some((polygon) => within(point, polygon));
  }
  const { x, y } = point;
  const { box } = part;
  return x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;
}

/** The middle of a part's box. */
const middleOf = ({ box }: PaperPart): WidgetPoint => ({
  x: box.x + box.width / 2,
  y: box.y + box.height / 2,
});

/**
 * The part a tap at a point on the paper lands on: one that holds the point and holds the middle
 * of no part smaller than itself — a card, not the group round it, which takes no tap —, the least
 * of them by its box's area should parts overlap, the later in the widget's order of two alike, so
 * that two parts of one box still take a tap; or none.
 */
export function partTapped(parts: readonly PaperPart[], at: WidgetPoint): PaperPart | undefined {
  const areaOf = ({ box }: PaperPart): number => box.width * box.height;
  let found: PaperPart | undefined;
  for (const part of parts) {
    if (!partHolds(part, at)) continue;
    const area = areaOf(part);
    if (parts.some((other) => areaOf(other) < area && partHolds(part, middleOf(other)))) continue;
    if (found === undefined || area <= areaOf(found)) found = part;
  }
  return found;
}

/**
 * The least width and height of a part's target for a tap, in the paper's units and in CSS pixels
 * of the screen: a fingertip's.
 */
export const TAP_TARGET = 24;

/**
 * The least side of a part's target, in the paper's units, where a unit of the paper takes `scale`
 * CSS pixels on the screen: `TAP_TARGET` units or as many pixels, whichever is larger, so that on a
 * phone, whose paper is small, a target is a fingertip's still.
 */
export const tapTarget = (scale: number): number => Math.max(TAP_TARGET, TAP_TARGET / scale);

/** Twice the signed area of a polygon, and the sums its centroid divides. */
function moments(polygon: readonly WidgetPoint[]): { area: number; x: number; y: number } {
  let area = 0;
  let x = 0;
  let y = 0;
  for (const [i, a] of polygon.entries()) {
    const b = polygon[(i + 1) % polygon.length] as WidgetPoint;
    const cross = a.x * b.y - b.x * a.y;
    area += cross;
    x += (a.x + b.x) * cross;
    y += (a.y + b.y) * cross;
  }
  return { area, x, y };
}

/**
 * A part's middle, as the widget protocol gives it: the centroid of its outline's polygons, their
 * areas taken together, whichever way each runs, or the middle of its box.
 */
function centreOf(part: PaperPart): WidgetPoint {
  if (part.outline === undefined) return middleOf(part);
  let area = 0;
  let x = 0;
  let y = 0;
  for (const polygon of part.outline) {
    const m = moments(polygon);
    const sign = m.area < 0 ? -1 : 1;
    area += m.area * sign;
    x += m.x * sign;
    y += m.y * sign;
  }
  return { x: x / (3 * area), y: y / (3 * area) };
}

/** Where a part stands on the paper, as a mark is drawn on it: its box and, if it has one, its outline. */
export type PartShape = Pick<PaperPart, "box" | "outline">;

/** How far a point lies from the nearest side of the polygons. */
function clearOf(p: WidgetPoint, polygons: readonly (readonly WidgetPoint[])[]): number {
  let least = Number.POSITIVE_INFINITY;
  for (const polygon of polygons) {
    for (const [a, b] of sidesOf(polygon)) {
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const length = dx * dx + dy * dy;
      const t =
        length === 0 ? 0 : Math.min(1, Math.max(0, ((p.x - a.x) * dx + (p.y - a.y) * dy) / length));
      least = Math.min(least, Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy)));
    }
  }
  return least;
}

/** The grid each round of `innermost` tries, and its rounds, each in a window two cells wide. */
const INNERMOST = Object.freeze({ grid: 12, rounds: 4 });

/**
 * The point of a part farthest from the edges of its outline, within it, and how far that is: the
 * cross of a part crossed out stands there, as an outline's centroid or its box's middle may fall
 * outside it — a cube half hidden shows an L of two faces whose middle lies on its neighbour. A
 * grid over the box, then finer grids about the best point so far, from a point within an ear of
 * a polygon where the grid finds none within a sliver; a part with no outline, the middle of its
 * box and half its shorter side.
 */
export function innermost({ box, outline }: PartShape): WidgetPoint & { readonly clear: number } {
  const middle = { x: box.x + box.width / 2, y: box.y + box.height / 2 };
  if (outline === undefined) return { ...middle, clear: Math.min(box.width, box.height) / 2 };
  let best = { ...middle, clear: 0 };
  for (const polygon of outline) {
    const p = interiorOf(polygon);
    const clear = p === undefined ? 0 : clearOf(p, outline);
    if (p !== undefined && clear > best.clear) best = { ...p, clear };
  }
  let [x, y, width, height] = [box.x, box.y, box.width, box.height];
  const n = INNERMOST.grid;
  for (let round = 0; round < INNERMOST.rounds; round++) {
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < n; j++) {
        const p = { x: x + (width * (i + 0.5)) / n, y: y + (height * (j + 0.5)) / n };
        if (!outline.some((polygon) => within(p, polygon))) continue;
        const clear = clearOf(p, outline);
        if (clear > best.clear) best = { ...p, clear };
      }
    }
    [width, height] = [(2 * width) / n, (2 * height) / n];
    [x, y] = [best.x - width / 2, best.y - height / 2];
  }
  return best;
}

/**
 * A part crossed out along its outline: its cross at the point farthest from its edges, its half
 * this share of the box's shorter side or of that point's room to the edges, whichever is less,
 * and less again by `shrink` till its four ends lie within the outline — at the joint of an L the
 * room is the same every way but the corners of the cross reach past the inner corner.
 */
const CROSS_IN = Object.freeze({ side: 0.26, room: 0.75, shrink: 0.9, tries: 12 });

/** Where the cross of a part crossed out along its outline stands, and its half: a part with one. */
export function crossOn(shape: PartShape): WidgetPoint & { readonly half: number } {
  const { box, outline = [] } = shape;
  const { x, y, clear } = innermost(shape);
  let half = Math.min(CROSS_IN.side * Math.min(box.width, box.height), CROSS_IN.room * clear);
  const inside = (p: WidgetPoint) => outline.some((polygon) => onOrWithin(p, polygon));
  for (let n = 0; n < CROSS_IN.tries; n++) {
    const ends = [
      { x: x - half, y: y - half },
      { x: x + half, y: y - half },
      { x: x + half, y: y + half },
      { x: x - half, y: y + half },
    ];
    if (ends.every(inside)) break;
    half *= CROSS_IN.shrink;
  }
  return { x, y, half };
}

/** An arc of a circle from a point to another, its radius and the way it turns, as SVG draws one. */
export interface Arc {
  readonly from: WidgetPoint;
  readonly to: WidgetPoint;
  readonly radius: number;
  /** SVG's sweep flag: 1 where the arc turns clockwise on the screen, its y down. */
  readonly sweep: 0 | 1;
  /** SVG's large-arc flag: 1 where the arc is more than half its circle. */
  readonly large: 0 | 1;
}

/** How high a hop along a turned frame bows, a share of the frame's depth. */
const HOP_BOW = 1 / 8;

/**
 * A hop over a gap: on a gap whose outline is one polygon of four corners, a frame turned round a
 * dial or a wheel, from the middle of its last side to the middle of its second — the side at one
 * place to the side at the next, as the widgets' turned frame orders its corners —, bowed towards
 * its first side, the outer one, its top an eighth of the frame's depth beyond the line between
 * those two middles, so that it lies within the frame; on any other gap half a circle over its box,
 * from its left edge to its right.
 */
export function hopOver({ box, outline }: PartShape): Arc {
  const overBox: Arc = {
    from: { x: box.x, y: box.y },
    to: { x: box.x + box.width, y: box.y },
    radius: box.width / 2,
    sweep: 1,
    large: 0,
  };
  const [frame, ...others] = outline ?? [];
  if (frame?.length !== 4 || others.length > 0) return overBox;
  const [a, b, c, d] = frame as readonly [WidgetPoint, WidgetPoint, WidgetPoint, WidgetPoint];
  const half = (p: WidgetPoint, q: WidgetPoint) => ({ x: (p.x + q.x) / 2, y: (p.y + q.y) / 2 });
  const [from, to, outer, inner] = [half(d, a), half(b, c), half(a, b), half(c, d)];
  const chord = Math.hypot(to.x - from.x, to.y - from.y);
  const bow = Math.hypot(outer.x - inner.x, outer.y - inner.y) * HOP_BOW;
  const across = (to.x - from.x) * (outer.y - inner.y) - (to.y - from.y) * (outer.x - inner.x);
  if (chord === 0 || bow === 0 || across === 0) return overBox;
  return {
    from,
    to,
    // The circle through both ends and the top: its sagitta is the bow.
    radius: (chord * chord) / (8 * bow) + bow / 2,
    sweep: across < 0 ? 1 : 0,
    large: bow > chord / 2 ? 1 : 0,
  };
}

/** Whether a point lies within a polygon or on one of its sides. */
function onOrWithin(p: WidgetPoint, polygon: readonly WidgetPoint[]): boolean {
  for (const [a, b] of sidesOf(polygon)) {
    const cross = (b.x - a.x) * (p.y - a.y) - (b.y - a.y) * (p.x - a.x);
    if (
      cross === 0 &&
      p.x >= Math.min(a.x, b.x) &&
      p.x <= Math.max(a.x, b.x) &&
      p.y >= Math.min(a.y, b.y) &&
      p.y <= Math.max(a.y, b.y)
    ) {
      return true;
    }
  }
  return within(p, polygon);
}

const inBox = (box: WidgetBox, { x, y }: WidgetPoint): boolean =>
  x >= box.x && x <= box.x + box.width && y >= box.y && y <= box.y + box.height;

/**
 * Whether a part's target holds a point: the point lies on the part, by its outline or else its
 * box, or, where its box is narrower or lower than `target`, within the box widened or heightened
 * about its middle to `target`.
 */
function targetHolds(part: PaperPart, point: WidgetPoint, target: number): boolean {
  const on =
    part.outline === undefined
      ? inBox(part.box, point)
      : part.outline.some((polygon) => onOrWithin(point, polygon));
  if (on) return true;
  const { x, y, width, height } = part.box;
  if (width >= target && height >= target) return false;
  const w = Math.max(width, target);
  const h = Math.max(height, target);
  return inBox({ x: x + width / 2 - w / 2, y: y + height / 2 - h / 2, width: w, height: h }, point);
}

/**
 * The part of a step's `tap_on`, the IDs `on` in their order, that a tap at a point lands on, as
 * the module format lands a tap: of the parts whose target holds the point, the one whose middle
 * lies nearest, of those as near the one of the smallest box, so that a thing in the middle of its
 * basket takes the tap, and of those the first in `on`; or none. A part named that the widget does
 * not report takes none. `target` is the least side of a target, `tapTarget` of the paper's scale on
 * the screen. By + − × ÷ and comparisons alone, so every engine lands alike.
 */
export function landTap(
  parts: readonly PaperPart[],
  on: readonly string[],
  at: WidgetPoint,
  target: number,
): PaperPart | undefined {
  const byId = new Map(parts.map((part) => [part.id, part]));
  let best: PaperPart | undefined;
  let nearest = Number.POSITIVE_INFINITY;
  let least = Number.POSITIVE_INFINITY;
  for (const id of on) {
    const part = byId.get(id);
    if (part === undefined || !targetHolds(part, at, target)) continue;
    const middle = centreOf(part);
    const distance = (middle.x - at.x) * (middle.x - at.x) + (middle.y - at.y) * (middle.y - at.y);
    const area = part.box.width * part.box.height;
    if (distance < nearest || (distance === nearest && area < least)) {
      best = part;
      nearest = distance;
      least = area;
    }
  }
  return best;
}

/** Whether a point lies on any part of the widget, by its outline or else its box. */
export function onAnyPart(parts: readonly PaperPart[], at: WidgetPoint): boolean {
  return parts.some((part) => partHolds(part, at));
}

/**
 * The runs of rings that a step of `joined` draws as one: the parts `ringed` that stand next to
 * each other in `on`, the step's `tap_on`, two or more to a run, each part once, and only while
 * they lie on one line — a row, each box overlapping the one before it top to bottom, or a column,
 * left to right —, the same line through the run, so that where the parts turn a corner the corner
 * stays with the run before it. The last of one row and the first of the next stand next to each
 * other in `on` but on no line, as cupcakes after the guests over them do, and a ring round both
 * would take in the rows between. A part the widget does not report now lies on no line.
 */
export function joinedRuns(
  on: readonly string[],
  ringed: (id: string) => boolean,
  boxOf: (id: string) => WidgetBox | undefined,
): (readonly string[])[] {
  const runs: string[][] = [];
  let run: string[] = [];
  let row = true;
  let column = true;
  for (const id of [...new Set(on), undefined]) {
    const box = id === undefined || !ringed(id) ? undefined : boxOf(id);
    const last = run.at(-1);
    const before = last === undefined ? undefined : boxOf(last);
    if (id !== undefined && box !== undefined && before !== undefined) {
      const inRow: boolean = row && across(before.y, before.height, box.y, box.height);
      const inColumn: boolean = column && across(before.x, before.width, box.x, box.width);
      if (inRow || inColumn) {
        row = inRow;
        column = inColumn;
        run.push(id);
        continue;
      }
    }
    if (run.length > 1) runs.push(run);
    run = id !== undefined && box !== undefined ? [id] : [];
    row = true;
    column = true;
  }
  return runs;
}

/** Whether two spans along one axis overlap, by more than a touch. */
const across = (a: number, aSize: number, b: number, bSize: number): boolean =>
  a < b + bSize && b < a + aSize;
