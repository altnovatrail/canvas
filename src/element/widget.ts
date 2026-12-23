// The widget host: a module's widget in one panel of the tracing paper, by the widget protocol. The
// iframe is sandboxed by allow-scripts alone, its src and sandbox set before it goes into the page;
// at the load of the widget's own document it gets one port, and every other load is the widget
// gone. Until ready its panel is a skeleton; a widget that fails, or does not answer init in time,
// shows its panel failed, and one closed at once a neutral phrase, never a blank. The session of
// src/core/widget.ts reads every message; this module owns the frame, the port and the clock.
//
// The panel lays out once, at the width in CSS pixels the paper has on the screen as the widget
// comes, and is scaled with the paper from then on: a zoom or a scale of the paper never lays the
// widget out anew, so that its parts stay under the strokes drawn over them.
// This module is no entry point of the package.

import type {
  Widget,
  WidgetCall,
  WidgetCallOutcome,
  WidgetResume,
  WidgetStateChange,
  WidgetStatus,
  WidgetView,
} from "@altnovatrail/spec/canvas";
import {
  type CallOutcome,
  callable,
  type Effect,
  fitsVersion,
  type InitParams,
  type PaperPart,
  panelHeight,
  partsOnPaper,
  READY_WITHIN,
  sendable,
  speaks,
  takesLearnerMoves,
  takesTextLanguage,
  viewable,
  type WidgetPart,
  WidgetSession,
  type WidgetSize,
} from "../core/widget.js";
import type { Labels } from "./labels.js";
import type { PanelPlace } from "./tracing.js";

/** The proportions of the skeleton, till the widget asks for its own. */
const SKELETON: WidgetSize = Object.freeze({ ratio: 3 / 2 });

/** What the host tells the element. */
export interface WidgetHooks {
  /** The widget's state changed, by the learner, a call or a view. */
  state(change: WidgetStateChange): void;
  /** The widget failed: its panel shows it, and it is sent nothing more. */
  fail(code: string): void;
  /** The panel's height on the paper changed: the paper grows or shrinks to hold it. */
  resized(): void;
  /** The parts changed, move or are gone: what the element laid over them goes or follows. */
  parts(): void;
}

/** The settings the widget runs with, which `init` carries and `mode` and `settings` change. */
export interface WidgetSettings {
  readonly mode: "child" | "grown_up";
  readonly language: string;
  /**
   * The text language, the manifest's explanation language, in which the widget lays its own words:
   * told a bundle of 1.5 or later alone, and none without a manifest.
   */
  readonly textLanguage: string | undefined;
  readonly reducedMotion: boolean;
  /** Whether the pointers over the panel are the widget's: told a bundle of 1.4 or later alone. */
  readonly learnerMoves: boolean;
}

const LANGUAGE_TAG = /^[a-z]{2,3}(-[A-Z][a-z]{3})?(-([A-Z]{2}|[0-9]{3}))?$/;

/**
 * The language of the element's `lang` as the protocol writes a tag — its language in lower case,
 * a script in title case, a region in upper case —; its language alone where the tag has more than
 * the protocol takes, as a variant; English where even that is none.
 */
export function protocolLanguage(tag: string | null): string {
  if (tag === null) return "en";
  const parts = tag.split("-");
  const written = parts
    .map((part, i) =>
      i === 0
        ? part.toLowerCase()
        : part.length === 4
          ? `${part.slice(0, 1).toUpperCase()}${part.slice(1).toLowerCase()}`
          : part.toUpperCase(),
    )
    .join("-");
  if (LANGUAGE_TAG.test(written)) return written;
  const language = written.split("-")[0] ?? "";
  return LANGUAGE_TAG.test(language) ? language : "en";
}

/** What `init` carries for a widget, its state to go on from and the settings now. */
function initOf(
  widget: Widget,
  resume: WidgetResume | undefined,
  settings: WidgetSettings,
): InitParams {
  return {
    ...(widget.segment === undefined ? { scene: widget.scene } : { segment: widget.segment }),
    mode: settings.mode,
    seed: widget.seed,
    language: settings.language,
    ...(settings.textLanguage !== undefined && takesTextLanguage(widget.bundle.protocol)
      ? { text_language: settings.textLanguage }
      : {}),
    theme: "light",
    reduced_motion: settings.reducedMotion,
    ...(takesLearnerMoves(widget.bundle.protocol) ? { learner_moves: settings.learnerMoves } : {}),
    ...(resume === undefined ? {} : { resume }),
  };
}

const MAJOR_MINOR = /^(0|[1-9][0-9]*)\.(0|[1-9][0-9]*)$/;

/**
 * A widget the consumer gives, checked before anything is sent: an absolute http or https address,
 * a bundle this host speaks, one of a scene and a segment, nothing in it the bundle's version lacks,
 * and an `init` the protocol takes. A
 * mistake is a TypeError in the consumer's code, not a widget that fails on the learner's screen.
 */
export function checkWidget(value: unknown, settings: WidgetSettings): asserts value is Widget {
  if (typeof value !== "object" || value === null) {
    throw new TypeError(`widget: an object of a widget, not ${String(value)}`);
  }
  const widget = value as { readonly [member: string]: unknown };
  const src = widget.src;
  let url: URL | undefined;
  try {
    url = typeof src === "string" ? new URL(src) : undefined;
  } catch {
    url = undefined;
  }
  if (url === undefined || (url.protocol !== "https:" && url.protocol !== "http:")) {
    throw new TypeError(`widget.src: an absolute http or https URL, not ${String(src)}`);
  }
  const bundle = widget.bundle as { readonly [member: string]: unknown } | null | undefined;
  if (typeof bundle !== "object" || bundle === null) {
    throw new TypeError("widget.bundle: the bundle's file, an object");
  }
  if (!speaks(bundle.protocol)) {
    throw new TypeError(
      `widget.bundle.protocol: a protocol version from 1.0 to 1.6, not ${String(bundle.protocol)}`,
    );
  }
  if (typeof bundle.kind !== "string" || !/^[a-z][a-z0-9_]{0,63}$/.test(bundle.kind)) {
    throw new TypeError(`widget.bundle.kind: a kind's name, not ${String(bundle.kind)}`);
  }
  if (typeof bundle.kind_version !== "string" || !MAJOR_MINOR.test(bundle.kind_version)) {
    throw new TypeError(
      `widget.bundle.kind_version: MAJOR.MINOR, not ${String(bundle.kind_version)}`,
    );
  }
  if ((widget.scene === undefined) === (widget.segment === undefined)) {
    throw new TypeError("widget: a scene or a segment, one and not both");
  }
  if (typeof widget.seed !== "string") {
    throw new TypeError(`widget.seed: the decimal digits of a string, not ${typeof widget.seed}`);
  }
  const params = initOf(value as Widget, widget.resume as WidgetResume | undefined, settings);
  if (!fitsVersion(bundle.protocol as string, params)) {
    throw new TypeError(
      `widget.segment: a step that hides parts, hidden, for a bundle of 1.3 or later, not ${String(bundle.protocol)}`,
    );
  }
  const init = new WidgetSession(bundle as unknown as Widget["bundle"], params).init;
  if (!sendable(init)) {
    throw new TypeError(
      "widget: its scene or segment, seed or state to go on from is not what the protocol's init takes",
    );
  }
}

/** A batch of calls the consumer gives, checked before anything is sent. */
export function checkCalls(calls: unknown): asserts calls is readonly WidgetCall[] {
  if (!Array.isArray(calls)) throw new TypeError("callWidget: an array of calls");
  calls.forEach((call: unknown, i) => {
    const { handle, arguments: args } = (call ?? {}) as { handle?: unknown; arguments?: unknown };
    if (!callable(handle, args)) {
      throw new TypeError(
        `callWidget: call ${i}, a handle's name in snake_case and an object of its arguments`,
      );
    }
  });
}

/** A view the consumer gives, checked against the protocol's bounds. */
export function checkView(view: unknown): asserts view is WidgetView {
  if (!viewable(view)) {
    throw new TypeError("widgetView: a step from 0 to 999 and an option from 0 to 63, or none");
  }
}

/** Whether two views lay the same step, at the same option. */
export function sameView(a: WidgetView | undefined, b: WidgetView | undefined): boolean {
  return (
    a === b || (a !== undefined && b !== undefined && a.step === b.step && a.option === b.option)
  );
}

/** A JSON value's text with every object's members in the order of their names. */
function canonical(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonical).join(",")}]`;
  if (typeof value === "object" && value !== null) {
    const names = Object.keys(value).sort((a, b) => (a < b ? -1 : Number(a > b)));
    const members = names.map(
      (name) => `${JSON.stringify(name)}:${canonical((value as Record<string, unknown>)[name])}`,
    );
    return `{${members.join(",")}}`;
  }
  return JSON.stringify(value) ?? "undefined";
}

/**
 * Whether a widget given is the one that stands, in a new object: the same bundle at the same
 * address, the same scene or segment and seed. Its state to go on from is read as it loads alone,
 * so a consumer that gives back the state it keeps keeps the widget running.
 */
export function sameWidget(given: unknown, standing: Widget): boolean {
  if (typeof given !== "object" || given === null) return false;
  const { src, bundle, scene, segment, seed } = given as Widget;
  try {
    return (
      canonical({ src, bundle, scene, segment, seed }) ===
      canonical({
        src: standing.src,
        bundle: standing.bundle,
        scene: standing.scene,
        segment: standing.segment,
        seed: standing.seed,
      })
    );
  } catch {
    // A value no JSON can write, as one that holds itself, is no widget that stands.
    return false;
  }
}

/** One widget at a time on the paper: opened, placed, told and closed by the element. */
export class WidgetHost {
  /** The panel, in the widget's layer, under the paper's own: the iframe, or what stands in for it. */
  readonly panel = document.createElement("div");
  readonly #phrase = document.createElement("div");
  readonly #hooks: WidgetHooks;
  #labels: Labels;
  #widget: Widget | undefined;
  #session: WidgetSession | undefined;
  #frame: HTMLIFrameElement | undefined;
  #port: MessagePort | undefined;
  #loads = 0;
  #timer: ReturnType<typeof setTimeout> | undefined;
  /** The widget's width in CSS pixels, fixed once the panel is first placed in sight. */
  #css: number | undefined;
  #size: WidgetSize = SKELETON;
  #parts: readonly WidgetPart[] = [];
  #moving = false;
  #place: PanelPlace | undefined;
  #settings: WidgetSettings;
  /** The settings `init`, or the last notification, sent: a change before ready goes after it. */
  #sent: WidgetSettings | undefined;
  #view: WidgetView | undefined;
  /**
   * The step a segment's widget stands on, as its last walkthrough event told it: the first while
   * none has, or the one its state to go on from names; none for a scene.
   */
  #laid: WidgetView | undefined;
  /** The state the widget last told, a copy of its own, to go on from as it loads again. */
  #last: WidgetResume | undefined;
  /** The view set since the widget came, which goes to it once it is ready. */
  #viewPending = false;
  readonly #answers = new Map<number, (outcome: CallOutcome) => void>();

  constructor(hooks: WidgetHooks, labels: Labels, settings: WidgetSettings) {
    this.#hooks = hooks;
    this.#labels = labels;
    this.#settings = settings;
    this.panel.className = "widget-panel";
    this.panel.hidden = true;
    this.#phrase.className = "widget-phrase";
    this.panel.append(this.#phrase);
  }

  get widget(): Widget | undefined {
    return this.#widget;
  }

  get status(): WidgetStatus | undefined {
    return this.#widget === undefined ? undefined : (this.#session?.status ?? "loading");
  }

  /** The step's view the consumer set last. */
  get view(): WidgetView | undefined {
    return this.#view;
  }

  /** Whether a widget stands on the paper, its panel placed, whatever its status. */
  get hosts(): boolean {
    return this.#widget !== undefined;
  }

  /** The panel's height on the paper, in its units, at the paper's width: its skeleton's till the widget asks. */
  height(paperWidth: number): number {
    return this.#widget === undefined ? 0 : panelHeight(this.#size, paperWidth);
  }

  /**
   * The widget's parts in the paper's frame, as it last reported them: none before ready, while
   * they move, once it failed or closed, or before the panel is placed.
   */
  get parts(): readonly PaperPart[] {
    const place = this.#place;
    if (this.status !== "ready" || this.#moving || place === undefined || this.#css === undefined) {
      return [];
    }
    return partsOnPaper(this.#parts, { left: 0, top: place.top0, unit: place.width / this.#css });
  }

  /**
   * A new widget in place of any, checked by `checkWidget`: the old one goes, sent nothing; the new
   * one loads once placed.
   */
  open(widget: Widget): void {
    this.remove();
    this.#widget = widget;
    this.#laid = widget.segment === undefined ? undefined : (widget.resume?.view ?? FIRST_STEP);
    this.#begin(widget.resume);
    this.#size = SKELETON;
    this.#hooks.resized();
  }

  /**
   * The element left the page, and its iframe with it, which a browser loads anew where it comes
   * back: the widget ends here, sent nothing, and loads again from the state it last told once the
   * element is placed again. A widget that failed or was closed stays as it is.
   */
  suspend(): void {
    const status = this.#session?.status;
    if (this.#widget === undefined || (status !== "loading" && status !== "ready")) return;
    const told = this.#sent?.textLanguage;
    this.#end();
    this.#begin(this.#last ?? this.#widget.resume, told);
    // The step it comes back on is the one its state stands on: a view laid again would undo the
    // learner's moves on it.
    this.#viewPending = this.#view !== undefined && !sameView(this.#view, this.#laid);
  }

  /** The widget that stands, given again in a new object: kept running, as `sameWidget` tells. */
  keep(widget: Widget): void {
    this.#widget = widget;
  }

  /** The widget loads, told the text language it was told before where the manifest has gone since. */
  #begin(resume: WidgetResume | undefined, told?: string): void {
    const widget = this.#widget as Widget;
    const settings =
      this.#settings.textLanguage === undefined && told !== undefined
        ? { ...this.#settings, textLanguage: told }
        : this.#settings;
    this.#session = new WidgetSession(widget.bundle, initOf(widget, resume, settings));
    this.#sent = settings;
    this.#css = undefined;
    this.#parts = [];
    this.#moving = false;
    this.#showPhrase("loading");
  }

  /** The widget taken away with its panel, sent nothing: no widget stands on the paper. */
  remove(): void {
    this.#end();
    this.#widget = undefined;
    this.#session = undefined;
    this.#css = undefined;
    this.#parts = [];
    this.#moving = false;
    this.#view = undefined;
    this.#viewPending = false;
    this.#laid = undefined;
    this.#last = undefined;
    this.panel.hidden = true;
    this.#showPhrase(undefined);
    this.#hooks.parts();
  }

  /**
   * Closes the widget at once, as a withdrawn bundle's: the port closed, the iframe out of the page,
   * nothing sent, and a neutral phrase in its panel.
   */
  close(): void {
    if (this.#session === undefined || this.#session.status === "failed") return;
    this.#session.close();
    this.#end();
    this.#showPhrase("closed");
  }

  /** The labels of the panel's frame and phrase, in the element's language. */
  label(labels: Labels): void {
    this.#labels = labels;
    this.#frame?.setAttribute("title", labels.widget);
    this.#showPhrase(this.#phraseShown);
  }

  /** New settings: told to a ready widget, and to one not yet ready once it is. */
  settle(settings: WidgetSettings): void {
    this.#settings = settings;
    this.#tell();
  }

  /** The step a segment lays, told once the widget is ready; the same step again tells nothing. */
  setView(view: WidgetView | undefined): void {
    if (sameView(view, this.#view)) return;
    this.#view = view;
    this.#viewPending = view !== undefined;
    this.#tell();
  }

  /** The panel where the paper puts it now, or out of sight. */
  place(place: PanelPlace | undefined): void {
    this.#place = place;
    if (this.#widget === undefined || place === undefined) {
      this.panel.hidden = true;
      return;
    }
    if (this.#css === undefined) {
      const css = Math.round(place.width * place.by);
      if (!(css > 0)) {
        this.panel.hidden = true;
        return;
      }
      this.#css = css;
      if (this.#session?.status === "loading" && this.#frame === undefined) this.#load();
    }
    const css = this.#css;
    const unit = place.width / css;
    this.panel.hidden = false;
    this.panel.style.width = `${css}px`;
    this.panel.style.height = `${panelHeight(this.#size, css)}px`;
    this.panel.style.transform = `translate(${place.left}px, ${place.top}px) scale(${place.by * unit})`;
  }

  /** The panel's box on the stage, CSS px, while it is in sight. */
  get box(): { left: number; top: number; right: number; bottom: number } | undefined {
    const place = this.#place;
    const css = this.#css;
    if (this.panel.hidden || place === undefined || css === undefined) return undefined;
    const by = (place.by * place.width) / css;
    return {
      left: place.left,
      top: place.top,
      right: place.left + place.by * place.width,
      bottom: place.top + panelHeight(this.#size, css) * by,
    };
  }

  /** A batch of calls, in order, each awaited, stopping at the first not done. */
  async call(calls: readonly WidgetCall[]): Promise<readonly WidgetCallOutcome[]> {
    const session = this.#session;
    const port = this.#port;
    const outcomes: WidgetCallOutcome[] = [];
    if (session === undefined || port === undefined || session.status !== "ready") {
      return Object.freeze(calls.map(() => UNSENT));
    }
    const batch = session.batch();
    const version = session.version;
    for (const call of calls) {
      const last = outcomes.at(-1);
      if (last !== undefined && last.outcome !== "done") {
        outcomes.push(UNSENT);
        continue;
      }
      const sent = session.call(call.handle, { ...call.arguments }, version, batch);
      if (sent === undefined || this.#port !== port) {
        outcomes.push(UNSENT);
        continue;
      }
      const answer = new Promise<CallOutcome>((resolve) => this.#answers.set(sent.id, resolve));
      port.postMessage(sent.message);
      outcomes.push(Object.freeze(await answer));
    }
    return Object.freeze(outcomes);
  }

  #phraseShown: "loading" | "failed" | "closed" | undefined;

  #showPhrase(shown: "loading" | "failed" | "closed" | undefined): void {
    this.#phraseShown = shown;
    this.#phrase.hidden = shown === undefined;
    this.#phrase.className = `widget-phrase${shown === undefined ? "" : ` ${shown}`}`;
    const words =
      shown === "loading"
        ? this.#labels.widgetLoading
        : shown === "failed"
          ? this.#labels.widgetFailed
          : shown === "closed"
            ? this.#labels.widgetClosed
            : "";
    // The skeleton says it loads to a screen reader alone; the other phrases are read in sight.
    if (shown === "loading") {
      this.#phrase.textContent = "";
      this.#phrase.setAttribute("role", "img");
      this.#phrase.setAttribute("aria-label", words);
      this.#phrase.setAttribute("aria-busy", "true");
    } else {
      this.#phrase.textContent = words;
      this.#phrase.removeAttribute("aria-label");
      this.#phrase.removeAttribute("aria-busy");
      if (shown === undefined) this.#phrase.removeAttribute("role");
      else this.#phrase.setAttribute("role", "status");
    }
  }

  /** The iframe into the page: its src and sandbox first, and the clock for ready from then. */
  #load(): void {
    const widget = this.#widget;
    if (widget === undefined) return;
    const frame = document.createElement("iframe");
    frame.setAttribute("sandbox", "allow-scripts");
    frame.setAttribute("title", this.#labels.widget);
    frame.className = "widget-frame";
    frame.src = widget.src;
    frame.addEventListener("load", () => this.#loaded(frame));
    this.#frame = frame;
    this.#loads = 0;
    this.panel.prepend(frame);
    this.#timer = setTimeout(() => {
      this.#timer = undefined;
      this.#apply(this.#session?.fail("silent"));
    }, READY_WITHIN);
  }

  #loaded(frame: HTMLIFrameElement): void {
    if (frame !== this.#frame) return;
    this.#loads += 1;
    if (this.#loads > 1) {
      // A document the widget navigated to never gets the port, and is posted nothing.
      this.#apply(this.#session?.fail("navigated"));
      return;
    }
    const session = this.#session;
    const target = frame.contentWindow;
    if (session === undefined || target === null) return;
    const channel = new MessageChannel();
    this.#port = channel.port1;
    channel.port1.onmessage = (event) => {
      if (this.#port !== channel.port1) return;
      for (const effect of session.receive(event.data)) this.#apply(effect);
    };
    // The frame's sandbox has no allow-same-origin, so its origin is opaque and "*" alone reaches
    // it; the port goes to the one window this host made.
    target.postMessage({ jsonrpc: "2.0", method: "connect" }, "*", [channel.port2]); // NOSONAR
    channel.port1.postMessage(session.init);
  }

  #apply(effect: Effect | undefined): void {
    if (effect === undefined) return;
    switch (effect.kind) {
      case "ready":
        this.#stopClock();
        this.#parts = effect.parts;
        this.#size = effect.size;
        this.#showPhrase(undefined);
        this.#hooks.resized();
        // Its first parts: what the element lays on them is laid now.
        this.#hooks.parts();
        this.#tell();
        return;
      case "state":
        if (effect.event.by === "walkthrough") {
          const { step, option } = effect.event as { step: number; option?: number };
          this.#laid = Object.freeze(option === undefined ? { step } : { step, option });
        }
        // A copy of its own: the consumer's listeners may change the event's state.
        this.#last = Object.freeze({
          state: structuredClone(effect.state),
          version: effect.version,
          ...(this.#laid === undefined ? {} : { view: this.#laid }),
        });
        this.#hooks.state(
          Object.freeze({ version: effect.version, state: effect.state, event: effect.event }),
        );
        return;
      case "parts":
        this.#parts = effect.parts;
        this.#moving = false;
        this.#hooks.parts();
        return;
      case "moving":
        this.#moving = true;
        this.#hooks.parts();
        return;
      case "size":
        this.#size = effect.size;
        this.#hooks.resized();
        return;
      case "answer":
        this.#answers.get(effect.id)?.(effect.outcome);
        this.#answers.delete(effect.id);
        return;
      default:
        this.#end();
        this.#showPhrase("failed");
        this.#hooks.fail(effect.code);
    }
  }

  /** What changed since the widget last heard: the settings, and a view set since it came. */
  #tell(): void {
    const session = this.#session;
    const port = this.#port;
    const sent = this.#sent;
    if (session === undefined || port === undefined || sent === undefined) return;
    if (session.status !== "ready") return;
    const now = this.#settings;
    if (now.mode !== sent.mode) {
      const message = session.notify("mode", { mode: now.mode });
      if (message !== undefined) port.postMessage(message);
    }
    const protocol = (this.#widget as Widget).bundle.protocol;
    const moves = now.learnerMoves !== sent.learnerMoves && takesLearnerMoves(protocol);
    // A widget keeps the text language it was last told where the manifest goes: the protocol has
    // no way to take it back, and its words stay those of the scene it shows.
    const text =
      now.textLanguage !== undefined &&
      now.textLanguage !== sent.textLanguage &&
      takesTextLanguage(protocol);
    const changed = {
      ...(now.language === sent.language ? {} : { language: now.language }),
      ...(text ? { text_language: now.textLanguage } : {}),
      ...(now.reducedMotion === sent.reducedMotion ? {} : { reduced_motion: now.reducedMotion }),
      ...(moves ? { learner_moves: now.learnerMoves } : {}),
    };
    if (Object.keys(changed).length > 0) {
      const message = session.notify("settings", changed);
      if (message !== undefined) port.postMessage(message);
    }
    this.#sent = now.textLanguage === undefined ? { ...now, textLanguage: sent.textLanguage } : now;
    if (this.#viewPending && this.#view !== undefined) {
      this.#viewPending = false;
      if (sameView(this.#view, this.#laid)) return;
      const message = session.notify("view", { ...this.#view });
      if (message !== undefined) port.postMessage(message);
    }
  }

  #stopClock(): void {
    if (this.#timer !== undefined) clearTimeout(this.#timer);
    this.#timer = undefined;
  }

  /** The port closed and the iframe out of the page; every call waiting is unsent. */
  #end(): void {
    this.#stopClock();
    if (this.#port !== undefined) {
      this.#port.onmessage = null;
      this.#port.close();
      this.#port = undefined;
    }
    this.#frame?.remove();
    this.#frame = undefined;
    for (const resolve of this.#answers.values()) resolve(UNSENT);
    this.#answers.clear();
    this.#hooks.parts();
  }
}

const UNSENT: WidgetCallOutcome = Object.freeze({ outcome: "unsent" });
const FIRST_STEP: WidgetView = Object.freeze({ step: 0 });
